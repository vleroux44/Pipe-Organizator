// Le code partagé reste en mémoire. Le gestionnaire de mots de passe peut le retenir.
let teamRole=null,author='',work=null,teamCode=''
const roleLabel=()=>'Rédacteur'
const teamEndpoint='https://n8n.incubateur.education.gouv.fr/webhook/pipe-organizator-equipe'
async function teamRequest(path,body={},code=teamCode){
 if(!code)throw Error('Indiquer le code de l’équipe.')
 let res
 try{
   res=await fetch(teamEndpoint,{method:'POST',cache:'no-store',credentials:'omit',
     redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000),
     headers:{'Content-Type':'application/json','X-Pipe-Code':code},
     body:JSON.stringify({path,data:body})})
 }catch{
   throw Error('Connexion à l’atelier impossible. Vérifier le réseau et le code. Avant de réessayer un enregistrement, actualiser les variantes.')
 }
 if(res.status===401||res.status===403){
   if(teamRole){setRole(null);$('modal').close();teamDialog()}
   throw Error('Code refusé. Vérifier le code de l’équipe.')
 }
 const reply=await res.json().catch(()=>null)
 if(!res.ok||!Number.isInteger(reply?.status))throw Error('Atelier indisponible. Le plan reste accessible localement.')
 if(reply.status!==200)throw Error(reply.payload?.message||'Opération refusée')
 return reply.payload
}
function setRole(role){
 teamRole=role
 $('team').textContent=role?'Atelier · '+roleLabel():'Atelier'
 if(!role){
   teamCode=''
   try{sessionStorage.removeItem('pipe-team')}catch{}
   if(work?.revision)work=null
   for(const state of [...past,...future,current])if(state?.work?.revision)state.work=null
   variants=[]
   chosen.clear();comparison=false
   if(view===4)variantsView()
 }
}
async function startTeam(){
 try{author=localStorage.getItem('pipe-author')||''}catch{}
 if(location.protocol==='file:')return
 try{
   const code=sessionStorage.getItem('pipe-team')
   if(!code)return
   const list=await teamRequest('works',{},code)
   if(!Array.isArray(list))return
   teamCode=code
   setRole('editor')
   if(view===4)variantsView()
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
 if(location.protocol==='file:'){
   modal('<h2>Atelier</h2><p>Pour accéder aux plans partagés, ouvre <a href="https://vleroux44.github.io/Pipe-Organizator/">Pipe-Organizator en ligne</a>.</p>')
   return
 }
 const v=id?variants.find(v=>v.id===id):work
 const login=!teamRole
 const editing=!id&&v?.revision
 const label=v?escapeText(v.name+' · '+v.id):'Plan actuel'
 modal(`<div class="workspace">
 <h2>${login?'Atelier partagé':id?'Bloc-notes':'Mon atelier'}</h2>
 ${login?'<p>Saisis le code de l’équipe. Il reste dans cet onglet jusqu’à la déconnexion ou la fermeture de l’onglet.</p>':
 `<div class="line"><strong>${roleLabel()}</strong><i></i><button id="leave">Déconnexion</button></div>`}
 <form id="member">
 <label>Signature<input id="author" maxlength="60" required autocomplete="username" placeholder="Prénom ou pseudonyme"></label>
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
`:''}
 </div>`)
 $('author').value=author
 $('member').onsubmit=e=>{
   e.preventDefault()
   if(!login)return
   teamAction(e.submitter,async()=>{
     rememberAuthor()
     const code=$('access').value.trim()
     const list=await teamRequest('works',{},code)
     if(!Array.isArray(list))throw Error('Catalogue Grist indisponible.')
     teamCode=code
     try{sessionStorage.setItem('pipe-team',code)}catch{}
     setRole('editor')
     teamDialog(id)
     if(view===4)variantsView()
   })
 }
 if(login)return
 $('leave').onclick=e=>teamAction(e.target,async()=>{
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
       ''}
     </section>`).join('')||'<small>Aucune note pour le moment.</small>'
   entries.onclick=e=>{
     const {restore}=e.target.dataset
     if(restore!==undefined)teamAction(e.target,async()=>{
       const item=list[+restore]
       const project=await decodeProject(item.fragment)
       applyProject(project);current.work=work=v;view=0
       $('modal').close();mobilePanel(false)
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
