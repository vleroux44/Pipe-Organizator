// Le navigateur garde le pseudonyme. Le serveur lit la session dans un cookie HttpOnly.
let teamRole=null,author='',work=null
const roleLabel=()=>teamRole==='admin'?'Admin':'Rédacteur'
async function teamRequest(path,body){
 if(location.protocol==='file:')throw Error('Ouvrir le site en ligne pour accéder à l’atelier.')
 const res=await fetch('./api/'+path,{cache:'no-store',signal:AbortSignal.timeout(15000),
   ...body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}})
 const data=await res.json().catch(()=>null)
 if(!data)throw Error('Atelier indisponible sur cet hébergement.')
 if(res.status===401&&teamRole)setRole(null)
 if(!res.ok)throw Error(data.message)
 return data
}
function setRole(role){
 teamRole=role
 $('team').textContent=role?'Atelier · '+roleLabel():'Atelier'
 if(!role){
   if(work?.revision)work=null
   for(const state of [...past,...future,current])if(state?.work?.revision)state.work=null
   variants=[]
   chosen.clear();comparison=false
   if(view===4)variantsView()
 }
}
async function startTeam(){
 try{author=localStorage.getItem('pipe-author')||''}catch{}
 if(location.protocol==='file:'||location.hostname.endsWith('.github.io'))return
 try{
   const {role}=await teamRequest('session')
   setRole(role)
   if(role&&view===4)variantsView()
   const target=new URLSearchParams(location.search).get('atelier')
   if(target){
     history.replaceState(null,'',location.pathname+location.hash)
     if(/^V\d{2,6}$/.test(target)){
       variants=await readVariants($('variantsData').textContent)
       if(variants.some(v=>v.id===target))return teamDialog(target)
     }
     teamDialog()
   }
 }catch{}
}
function teamAction(button,action){
 const error=$('teamError')
 button.disabled=true
 error.className='fail'
 error.textContent=''
 Promise.resolve().then(action).catch(e=>{error.textContent=e.message}).finally(()=>button.disabled=false)
}
function rememberAuthor(){
 author=$('author').value.trim()
 if(!author)throw Error('Indiquer un prénom ou un pseudonyme.')
 try{localStorage.setItem('pipe-author',author)}catch{}
 return author
}
function teamDialog(id){
 if(location.protocol==='file:'||location.hostname.endsWith('.github.io')){
   // L’atelier garde sa session sur sa propre origine. Seul le plan voyage dans le fragment.
   const target=new URL('https://pipe-organizator-atelier-vl.grownpilot8192.chatgpt.site/')
   target.searchParams.set('atelier',id||'plan')
   encodeProject(project()).then(fragment=>{
     target.hash=fragment
     location.assign(target.href)
   }).catch(()=>alert('Plan trop volumineux. Enregistrer un fichier JSON pour l’importer dans l’atelier.'))
   return
 }
 const v=id?variants.find(v=>v.id===id):work
 const login=!teamRole
 const editing=!id&&v?.revision
 const label=v?escapeText(v.name+' · '+v.id):'Plan actuel'
 modal(`<div class="workspace">
 <h2>${login?'Atelier partagé':id?'Bloc-notes':'Mon atelier'}</h2>
 ${login?'<p>Utilisez le code de l’équipe ou votre code personnel. La session dure 30 jours sur ce navigateur.</p>':
 `<div class="line"><strong>${roleLabel()}</strong><i></i><button id="leave">Déconnexion</button></div>`}
 <form id="member">
 <label>Signature<input id="author" maxlength="60" required autocomplete="nickname" placeholder="Prénom ou pseudonyme"></label>
 ${login?'<label>Code d’accès<input id="access" type="password" maxlength="150" required autocomplete="current-password"></label><button class="main">Se connecter</button>':''}
 </form>
 <small id="teamError" role="alert" class="fail"></small>
 ${!login&&!id?`<h4>Enregistrer le plan actuel</h4>
 <form id="savePlan"><label>Nom de la configuration<input id="workTitle" required maxlength="100"></label>
 ${editing?`<button class="main" value="update">Mettre à jour la v${v.revision}</button>`:''}
 <button class="${editing?'':'main'}" value="copy">${editing?'Créer une copie':'Créer une variante'}</button></form>
 <small>Les variantes enregistrées se retrouvent dans l’onglet Variantes. Chaque copie a son propre bloc-notes.</small>`:''}
 ${!login&&v?`<h4>Bloc-notes · ${label}</h4>
 <form id="newNote"><label>Commentaire<textarea id="body" rows="3" maxlength="4000" required></textarea></label>
 <button class="main">Ajouter une note</button></form>
 <div id="entries" aria-live="polite">Chargement…</div>
 ${v.revision&&teamRole==='admin'?'<button class="fail" id="removeWork">Supprimer cette variante</button>':''}`:''}
 </div>`)
 $('author').value=author
 $('member').onsubmit=e=>{
   e.preventDefault()
   if(!login)return
   teamAction(e.submitter,async()=>{
     rememberAuthor()
     const result=await teamRequest('login',{code:$('access').value.trim()})
     setRole(result.role)
     teamDialog(id)
     if(view===4)variantsView()
   })
 }
 if(login)return
 $('leave').onclick=e=>teamAction(e.target,async()=>{
   await teamRequest('logout',{})
   setRole(null);$('modal').close();markVariant()
 })
 if(!id){
   $('workTitle').value=v?.name||''
   $('savePlan').onsubmit=e=>{
     e.preventDefault()
     teamAction(e.submitter,async()=>{
       const title=$('workTitle').value.trim(),signature=rememberAuthor()
       const fragment=await encodeProject(project())
       const saved=await teamRequest('save',{title,author:signature,fragment,
         ...editing&&e.submitter.value==='update'&&{id:v.id,revision:v.revision}})
       current.work=work={...saved,name:title,url:location.href.split('#')[0]+fragment}
       openedLink={key:current.key,hash:fragment}
       markVariant();scheduleURL()
       teamDialog()
       $('teamError').className='success'
       $('teamError').textContent='Variante enregistrée · v'+saved.revision
       if(view===4)variantsView()
     })
   }
 }
 if(!v)return
 const entries=$('entries')
 async function reload(){
   const list=await teamRequest('journal/'+v.id)
   entries.innerHTML=list.map((item,i)=>`<section>
     <small><b>${escapeText(item.author)}</b> · ${new Date(item.created).toLocaleString('fr-FR')}</small>
     <p>${item.kind==='revision'?'Plan enregistré · ':''}${escapeText(item.body)}</p>
     ${item.kind==='revision'?`<button data-restore="${i}">Ouvrir cette version</button>`:
       teamRole==='admin'?`<button class="fail" data-remove="${item.id}">Supprimer la note</button>`:''}
     </section>`).join('')||'<small>Aucune note pour le moment.</small>'
   entries.onclick=e=>{
     const {restore,remove}=e.target.dataset
     if(restore!==undefined)teamAction(e.target,async()=>{
       const item=list[+restore]
       const project=await decodeProject(item.fragment)
       applyProject(project);current.work=work=v;view=0
       $('modal').close();mobilePanel(false)
     })
     if(remove&&confirm('Supprimer cette note ?'))teamAction(e.target,async()=>{
       await teamRequest('delete-note',{id:v.id,note:+remove})
       await reload()
     })
   }
 }
 reload().catch(e=>entries.textContent=e.message)
 $('newNote').onsubmit=e=>{
   e.preventDefault()
   teamAction(e.submitter,async()=>{
     await teamRequest('note',{author:rememberAuthor(),body:$('body').value,id:v.id})
     $('body').value=''
     await reload()
   })
 }
 if($('removeWork'))$('removeWork').onclick=e=>{
   if(!confirm('Supprimer « '+v.name+' », ses versions et ses notes ?'))return
   teamAction(e.target,async()=>{
     await teamRequest('delete-work',{id:v.id})
     if(work?.id===v.id)work=null
     for(const state of [...past,...future,current])if(state?.work?.id===v.id)state.work=null
     variants=variants.filter(a=>a.id!==v.id)
     $('modal').close()
     if(view===4)variantsView()
     else markVariant()
   })
 }
}
async function teamVariants(){
 const list=await teamRequest('works')
 const out=[]
 for(const w of list){
   if(!/^(V\d{2,6}|A[a-f0-9]{12})$/.test(w.id))continue
   const revision=w.id.startsWith('V')?undefined:w.revision
   try{
     const project=await decodeProject(w.fragment)
     const c=validated(project.c),pipes=parse(project.data??baseCSV)
     out.push({id:w.id,name:w.title,note:w.description||'Par '+w.author,status:w.status||'Atelier · v'+w.revision,
       revision,date:new Date(w.edited).toLocaleString('fr-FR'),
       url:location.href.split('#')[0]+w.fragment,project,c,pipes,m:layout(pipes,c)})
   }catch{
     // Une version illisible doit encore pouvoir être restaurée dans son journal.
     out.push({id:w.id,name:w.title,revision,broken:true})
   }
 }
 return out
}
