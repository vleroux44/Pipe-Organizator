// Adaptateur HTTP pour le Worker et les tests locaux. Aucun code d'accès côté client.
const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store',...headers}})
const fail=(message,status=400)=>json({message},status)
async function digest(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
const cookie=(token,age)=>`__Host-pipe=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`
const clean=(s,n)=>typeof s==='string'&&s.length<=n?s.trim():''
const validID=id=>/^V\d{2,6}$|^A[0-9a-f]{12}$/.test(id)
export async function api(req,env){
 const {pathname,origin}=new URL(req.url)
 const path=pathname.slice('/api/'.length)
 const write=req.method==='POST'
 if(!write&&req.method!=='GET')return fail('Méthode refusée',405)
 if(write&&(req.headers.get('origin')!==origin||req.headers.get('content-type')!=='application/json'))return fail('Origine refusée',403)
 if(!env.DB||!env.EDITOR_HASH||!env.ADMIN_HASH)return fail('Atelier indisponible',503)
 const stmt=(sql,...args)=>env.DB.prepare(sql).bind(...args)
 const token=(req.headers.get('cookie')||'').match(/(?:^|;\s*)__Host-pipe=([a-f0-9-]+)/)?.[1]||''
 const key=await digest(token),now=Date.now(),date=new Date(now).toISOString()
 let data={}
 if(write){
   if(+req.headers.get('content-length')>1600000)return fail('Requête trop grande',413)
   data=await req.json().catch(()=>null)
   if(!data||typeof data!=='object')return fail('Requête invalide')
 }
 if(path==='logout'&&write){
   await stmt('DELETE FROM sessions WHERE token=?',key).run()
   return json({},200,{'Set-Cookie':cookie('',0)})
 }
 if(path==='login'&&write){
   const fingerprint=await digest(clean(data.code,150))
   const role=fingerprint===env.ADMIN_HASH?'admin':fingerprint===env.EDITOR_HASH?'editor':null
   if(!role)return fail('Code incorrect',401)
   const raw=crypto.randomUUID()+crypto.randomUUID(),ttl=30*86400
   await env.DB.batch([stmt('DELETE FROM sessions WHERE expires<=? OR token=?',now,key),
     stmt('INSERT INTO sessions VALUES (?,?,?,?)',await digest(raw),role,fingerprint,now+ttl*1000)])
   return json({role},200,{'Set-Cookie':cookie(raw,ttl)})
 }
 const session=token&&await stmt('SELECT * FROM sessions WHERE token=? AND expires>?',key,now).first()
 const role=session&&session.fingerprint===(session.role==='admin'?env.ADMIN_HASH:env.EDITOR_HASH)?session.role:null
 if(path==='session'&&!write)return json({role})
 if(!role)return fail('Connexion requise',401)
 // Le rôle provient exclusivement de la session vérifiée ci-dessus.
 if(env.GRIST_WEBHOOK_TOKEN){
   if(write?!['save','note','delete-work','delete-note'].includes(path):path!=='works'&&!path.startsWith('journal/'))return fail('Route inconnue',404)
   if(path.startsWith('delete-')&&role!=='admin')return fail('Suppression interdite',403)
   const upstream=await fetch('https://n8n.incubateur.education.gouv.fr/webhook/pipe-organizator-grist',{
     method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
     headers:{'Content-Type':'application/json','X-Atelier':env.GRIST_WEBHOOK_TOKEN},
     body:JSON.stringify({role,path,data,ref:'A'+crypto.randomUUID().replaceAll('-','').slice(0,12)})
   })
   if(!upstream.ok)return fail('Atelier Grist indisponible',503)
   const reply=await upstream.json()
   if(!Number.isInteger(reply.status)||!reply.payload)return fail('Réponse Grist invalide',502)
   return json(reply.payload,reply.status)
 }
 if(!write&&path==='works')return json((await env.DB.prepare('SELECT * FROM works ORDER BY edited DESC').all()).results)
 if(!write&&path.startsWith('journal/')){
   const id=path.slice(8)
   if(!validID(id))return fail('Référence invalide')
   return json((await stmt('SELECT * FROM journal WHERE work=? ORDER BY id DESC',id).all()).results)
 }
 if(!write)return fail('Route inconnue',404)
 const id=data.id
 if(path==='delete-note'||path==='delete-work'){
   if(role!=='admin')return fail('Suppression réservée à l’administrateur',403)
   if(!validID(id))return fail('Référence invalide')
   if(path==='delete-note'){
     if(!Number.isSafeInteger(data.note))return fail('Note invalide')
     await stmt("DELETE FROM journal WHERE work=? AND id=? AND kind='note'",id,data.note).run()
   }else{
     if(!id.startsWith('A'))return fail('Les sept originaux restent archivés',403)
     await env.DB.batch([stmt('DELETE FROM works WHERE id=?',id),stmt('DELETE FROM journal WHERE work=?',id)])
   }
   return json({ok:true})
 }
 const author=clean(data.author,60)
 if(!author)return fail('Indiquer un prénom ou un pseudonyme')
 if(path==='note'){
   const body=clean(data.body,4000)
   if(!body||!validID(id))return fail('Note ou référence invalide')
   const result=await stmt("INSERT INTO journal(work,author,body,created,kind) SELECT ?,?,?,?,'note' WHERE EXISTS(SELECT 1 FROM works WHERE id=?) OR ? IN ('V01','V02','V03','V04','V05','V06','V07')",id,author,body,date,id,id).run()
   if(!result.meta.changes)return fail('Variante introuvable',404)
   return json({ok:true})
 }
 if(path==='save'){
   const title=clean(data.title,100),fragment=clean(data.fragment,1500000)
   if(!title||!/^#(?:o2|org1)z?=[a-zA-Z0-9_-]+$/.test(fragment))return fail('Nom ou configuration invalide')
   const ref=id||'A'+crypto.randomUUID().replaceAll('-','').slice(0,12)
   if(!validID(ref)||!ref.startsWith('A'))return fail('Publier une copie des originaux',403)
   if(id&&!Number.isSafeInteger(data.revision))return fail('Révision invalide')
   const save=id?stmt('UPDATE works SET title=?,fragment=?,author=?,edited=?,revision=revision+1 WHERE id=? AND revision=?',title,fragment,author,date,id,data.revision)
     :stmt('INSERT INTO works VALUES(?,?,?,?,?,1)',ref,title,fragment,author,date)
   // Même transaction : n’inscrire une révision que si la ligne a été modifiée.
   const [result]=await env.DB.batch([save,stmt("INSERT INTO journal(work,author,body,created,kind,fragment) SELECT ?,?,?,?,'revision',? WHERE changes()=1",ref,author,title,date,fragment)])
   if(!result.meta.changes)return fail('La variante a changé. Actualiser ou enregistrer une copie.',409)
   return json({id:ref,revision:(id?data.revision:0)+1})
 }
 return fail('Route inconnue',404)
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname
 if(path.startsWith('/api/')){
   try{return await api(request,env)}catch{return fail('Service temporairement indisponible',503)}
 }
 if(path==='/variantes.csv')return new Response(CATALOG,{headers:{'content-type':'text/csv;charset=utf-8'}})
 if(path==='/'||path==='/index.html'||path==='/Organizator.html')return new Response(HTML,{headers:{'content-type':'text/html;charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
 return new Response('Introuvable',{status:404})
}}
