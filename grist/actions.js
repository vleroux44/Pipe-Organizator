// Exécuté par le nœud Code après authentification du serveur.
const {path,role,data:d,ref}= $('Atelier').first().json.body
const result=(payload,status=200,actions=[])=>[{json:{status,payload,actions}}]
const fail=(message,status=400)=>result({message},status)
if(!['admin','editor'].includes(role))return fail('Connexion requise',403)
const rows=name=>$(name).first().json.records.map(r=>({...r.fields,row:r.id}))
const plans=rows('Configurations'),notes=rows('Commentaires'),history=rows('Historique')
const valid=id=>typeof id==='string'&&/^(V\d{2,6}|A[a-f0-9]{12})$/.test(id)
const clean=(v,n)=>typeof v==='string'&&v.length<=n?v.trim():''
const date=new Date().toISOString()
const edited=v=>typeof v==='number'?new Date(v*1000).toISOString():v
if(!plans.length||plans.some(p=>!valid(p.Reference)||!p.Configuration||!p.Nom)||new Set(plans.map(p=>p.Reference)).size!==plans.length)return fail('Vérifier la table Configurations',422)
if(path==='works')return result(plans.map(p=>({id:p.Reference,title:p.Nom,fragment:p.Configuration,author:p.Auteur||'',description:p.Description,status:p.Statut,edited:edited(p.Date),revision:Number(p.Revision)||1})))
const id=path.startsWith('journal/')?path.slice(8):d.id
const plan=plans.find(p=>p.Reference===id)
if(path!=='save'&&!plan)return fail('Plan introuvable',404)
const linked=list=>list.filter(r=>r.Reference===id)
if(path.startsWith('journal/')){
 const item=(r,kind,body)=>({kind,body,id:r.row,author:r.Auteur||'Archive',created:edited(r.Date),fragment:r.Configuration})
 return result([...linked(notes).map(r=>item(r,'note',r.Commentaire)),...linked(history).map(r=>item(r,'revision','Version '+r.Revision))].sort((a,b)=>Date.parse(b.created)-Date.parse(a.created)))
}
if(path==='delete-note'||path==='delete-work'){
 if(role!=='admin')return fail('Suppression interdite',403)
 const remove=(table,r)=>['RemoveRecord',table,r.row]
 if(path==='delete-note'){
   const note=linked(notes).find(r=>r.row===d.note)
   return note?result({ok:true},200,[remove('Commentaires',note)]):fail('Note introuvable',404)
 }
 if(!id.startsWith('A'))return fail('Original protégé',403)
 return result({ok:true},200,[...linked(notes).map(r=>remove('Commentaires',r)),...linked(history).map(r=>remove('Historique',r)),remove('Configurations',plan)])
}
const Auteur=clean(d.author,60)
if(!Auteur)return fail('Signature requise')
if(path==='note'){
 const Commentaire=clean(d.body,4000)
 return Commentaire?result({ok:true},200,[['AddRecord','Commentaires',null,{Reference:id,Auteur,Date:date,Commentaire}]]):fail('Commentaire invalide')
}
if(path!=='save')return fail('Action inconnue')
const Reference=id||ref,Nom=clean(d.title,100),Configuration=clean(d.fragment,1500000)
if(!valid(Reference)||!Reference.startsWith('A')||!Nom||!/^#(?:o2|org1)z?=[\w-]+$/.test(Configuration))return fail('Plan invalide')
if(id&&(!plan||d.revision!==Number(plan.Revision)))return fail('Version modifiée. Actualiser ou créer une copie.',409)
const Revision=id?d.revision+1:1
const fields={Reference,Auteur,Date:date,Configuration,Revision}
return result({id:Reference,revision:Revision},200,[
 [id?'UpdateRecord':'AddRecord','Configurations',plan?.row??null,{...fields,Nom}],
 ['AddRecord','Historique',null,fields]
])
