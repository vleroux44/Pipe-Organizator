const defaultName='Flûte à cheminée',baseCSV=csv(parse(raw)),library=new Map([[defaultName,baseCSV]])
const storageKey='organizator.catalogues.v1'
let catalogName=defaultName
function updateMenu(){
 const select=$('catalog')
 select.replaceChildren()
 for(const [name,data] of library){
   const active=name===catalogName
   if(active&&data!==csv(pipes))select.add(new Option(name+' · original local','/original'))
   const label=name+(active&&data!==csv(pipes)?' *':'')+' · '+(active?pipes.length:data.split('\n').length-1)
   select.add(new Option(label,name,false,active))
 }
 if(!library.has(catalogName))select.add(new Option(catalogName+' * · '+pipes.length,catalogName,false,true))
 select.add(new Option('＋ Ajouter un CSV…',''))
 select.add(new Option('↓ Télécharger le CSV actif','/download'))
 document.title='Pipe-Organizator · '+catalogName
}
function remember(name,data,persist=true){
 const root=name.replace(/[\/\\]/g,'-').trim().slice(0,100)||'Catalogue'
 let unique=root,index=1
 while(library.has(unique)&&library.get(unique)!==data)unique=root+' ('+(++index)+')'
 library.set(unique,data)
 if(persist){
   try{localStorage.setItem(storageKey,JSON.stringify([...library].slice(1)))}
   catch{alert('Stockage local indisponible. Ce catalogue reste disponible pour la session. Enregistrer le projet pour le conserver.')}
 }
 return unique
}
function activate(name,list){
 work=null;c.fine={};c.stretch=100
 otherConfig=null;c.positions=[];c.accepted=[];c.moves=[];c.links=[]
 if(pipes.length!==list.length){
   pipes=list;otherConfig=null;c.limit=0;resetRows(c.count.length)
 }else pipes=list
 catalogName=name;sel=1;refresh()
}
function chooseCatalog(value){
 $('catalog').value=catalogName
 if(value==='/original')return activate(catalogName,parse(library.get(catalogName)))
 if(!value)return openFile(true)
 if(value==='/download')return download(catalogName+'.csv','\ufeff'+csv(pipes),'text/csv')
 if(library.has(value))activate(value,parse(library.get(value)))
}
function validated(q){
 const valid=(x,min=0)=>Number.isFinite(x)&&x>=min&&x<=1000000
 const positive=n=>Number.isInteger(n)&&n>=1&&n<=MAX_PIPES
 const fields=['gap','rate','vertical','mx','my']
 if(!q||!modes.includes(q.mode)||!orders.includes(q.order)||!spaces.includes(q.space)||
   !valid(q.W,1)||!valid(q.D,1)||!fields.every(k=>valid(q[k]))||
   !Array.isArray(q.count)||!positive(q.count.length)||!q.count.every(positive)||
   !Array.isArray(q.gaps)||q.gaps.length!==q.count.length||!q.gaps.every(n=>valid(n))||
   !Array.isArray(q.zones)||q.zones.length>1000||!q.zones.every(z=>typeof z.band==='boolean'&&['x','y','w','h'].every(k=>valid(z[k])))||
   (q.limit!==undefined&&q.limit!==0&&!positive(q.limit)))throw Error('Réglages incompatibles.')
 if(!valid(q.offset??15))throw Error("Décalage invalide")
 const links=q.links??[],moves=q.moves??[]
 const rows=(list,length)=>Array.isArray(list)&&list.length<=MAX_PIPES&&list.every(a=>Array.isArray(a)&&a.length===length&&positive(a[0])&&a.every(Number.isFinite))
 if(!rows(links,5)||!rows(moves,3)||links.some(a=>!positive(a[1])||![0,1].includes(a[2])||!Number.isInteger(a[4])||Math.abs(a[4])>128))throw Error('Placement invalide')
 const positions=q.positions??[],accepted=q.accepted??[]
 if(!Array.isArray(positions)||positions.length>2*MAX_PIPES||!positions.every(a=>Array.isArray(a)&&a.length===4&&positive(a[0])&&[0,1].includes(a[1])&&Number.isFinite(a[2])&&(a[3]===null||Number.isFinite(a[3])))||!Array.isArray(accepted)||!accepted.every(k=>typeof k==='string'))throw Error('Positions ou dérogations invalides')
 const fine={},stretch=q.stretch??100
 const percent=v=>valid(v,25)&&v<=175
 if(!percent(stretch))throw Error('Largeur invalide')
 for(const [r,a] of Object.entries(q.fine??{})){
   if(!positive(+r)||String(+r)!==r||!a||typeof a!=='object')throw Error('Rang invalide')
   const out={}
   for(const [k,v] of Object.entries(a)){
     if(!(k==='dy'?Number.isFinite(v)&&Math.abs(v)<=1000000:k==='scale'?percent(v):k==='noStagger'?v===1:['align','smooth'].includes(k)&&[1,2].includes(v)))throw Error('Ajustement invalide')
     out[k]=v
   }
   fine[r]=out
 }
 return {fine,stretch,positions,accepted,links,moves,alignEnds:!!q.alignEnds,stagger:!!q.stagger,offset:q.offset??15,smooth:!!q.smooth,sort:q.sort===2?2:+!!q.sort,zones:q.zones.map(({band,x,y,w,h})=>({band,x,y,w,h})),W:q.W,D:q.D,
   mx:q.mx,my:q.my,vertical:q.vertical,gap:q.gap,rate:q.rate,mode:q.mode,order:q.order,space:q.space,
   priority:priorities.includes(q.priority)?q.priority:priorities[0],limit:q.limit||0,avoid:!!q.avoid,count:q.count,gaps:q.gaps}
}
function project(){
 return {c:structuredClone(c),name:catalogName,data:csv(pipes)}
}
function applyProject(p){
 const next=validated(p.c),list=parse(p.data??baseCSV)
 const name=typeof p.name==='string'?p.name.replace(/[\/\\]/g,'-').trim().slice(0,120):''
 catalogName=name||defaultName
 work=null;otherConfig=null;c=next;pipes=list;sel=1
 refresh()
}
function save(){download('Pipe-Organizator.json',JSON.stringify(project()),'application/json')}
function openFile(onlyCSV=false){
 $('file').value='';$('file').accept=onlyCSV?'.csv':'.csv,.json';$('file').click()
}
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
   const txt=await file.text()
   if(file.name.toLowerCase().endsWith('.json'))applyProject(JSON.parse(txt))
   else{
     const list=parse(txt)
     const name=remember(file.name.replace(/\.csv$/i,''),csv(list))
     activate(name,list)
   }
 }catch(err){alert(err.message)}
}

// Conserver les états du modèle uniquement, sans le zoom ni les changements de vue.
const past=[],future=[]
let current=null,restoring=false
function recordChange(){
 const p=project()
 const key=JSON.stringify([p.c,p.name,p.data])
 if(current?.key===key){current.work=work;return}
 if(current&&!restoring){
   past.push(current)
   if(past.length>100)past.shift()
   future.length=0
 }
 current={key,p,other:structuredClone(otherConfig),work}
 $('undo').disabled=!past.length
 $('redo').disabled=!future.length
 $('feedback').textContent=''
 updateMenu()
 scheduleURL()
}
function travel(direction){
 const focused=$('panel').contains(document.activeElement)?document.activeElement.id:''
 const from=direction<0?past:future,to=direction<0?future:past
 if(!from.length)return
 const state=from.pop()
 to.push(current)
 restoring=true
 try{
   work=teamRole||!state.work?.revision?state.work:null
   otherConfig=structuredClone(state.other);c=structuredClone(state.p.c)
   catalogName=state.p.name;pipes=parse(state.p.data)
   refresh()
   if(focused)$(focused)?.focus({preventScroll:true})
 }finally{restoring=false}
}
document.addEventListener('keydown',e=>{
 if($('modal').open||!(e.metaKey||e.ctrlKey)||e.altKey)return
 const key=e.key.toLowerCase()
 if(key==='z'||key==='y'){
   e.preventDefault()
   travel(key==='y'||e.shiftKey?1:-1)
 }
})

// Le fragment reste dans le navigateur. Les catalogues personnalisés
// voyagent avec le lien, même sans accès au stockage de son auteur.
function base64url(bytes){
 let str=''
 for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(str).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
function bytes64(s){return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),a=>a.charCodeAt(0))}
async function transform(bytes,stream){
 const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader()
 const chunks=[]
 let size=0
 while(true){
   const {done,value}=await reader.read()
   if(done)break
   size+=value.length
   if(size>1000000){await reader.cancel();throw Error('Configuration trop volumineuse.')}
   chunks.push(value)
 }
 return new Uint8Array(await new Blob(chunks).arrayBuffer())
}
// Ordre stable des champs du format o2. Les valeurs omises reprennent
// les réglages initiaux de cette version.
const shareFields='W D mx my vertical gap rate count gaps mode order space priority sort limit avoid zones stagger offset smooth alignEnds links moves positions accepted fine stretch'.split(' ')
const choices={mode:modes,order:orders,space:spaces,priority:priorities}
async function encodeProject(p){
 const delta=[]
 shareFields.forEach((key,i)=>{
   const value=p.c[key]
   if(JSON.stringify(value)!==JSON.stringify(defaults[key]))delta.push(i,choices[key]?choices[key].indexOf(value):value)
 })
 const payload=[delta]
 if(p.name!==defaultName||p.data!==baseCSV)payload.push(p.name)
 if(p.name!==defaultName){
   // Un catalogue importé doit être autonome même si le CSV de référence évolue.
   payload.push(p.data.split('\n'))
 }else if(p.data!==baseCSV){
   const lines=baseCSV.split('\n')
   const rows=p.data.split('\n').map((line,i)=>line===lines[i]?null:line)
   payload.push(rows)
 }
 const bytes=new TextEncoder().encode(JSON.stringify(payload))
 if(bytes.length>1000000)throw Error('Configuration trop volumineuse.')
 if(bytes.length>80&&typeof CompressionStream!=='undefined'){
   const packed=await transform(bytes,new CompressionStream('gzip'))
   if(packed.length<bytes.length)return '#o2z='+base64url(packed)
 }
 return '#o2='+base64url(bytes)
}
async function decodeProject(link){
 if(link.trim()==='https://vleroux44.github.io/Pipe-Organizator/')return {c:structuredClone(defaults),data:baseCSV,name:defaultName}
 const found=link.trim().match(/#(org1|o2)(z?)=([A-Za-z0-9_-]+)$/)
 if(!found||found[3].length>1500000)throw Error('Lien Pipe-Organizator invalide ou incomplet.')
 let bytes=bytes64(found[3])
 if(found[2])bytes=await transform(bytes,new DecompressionStream('gzip'))
 const payload=JSON.parse(new TextDecoder().decode(bytes))
 if(found[1]==='org1')return payload
 const [delta,name=defaultName,rows]=payload
 if(!Array.isArray(delta)||delta.length%2)throw Error('Code invalide')
 const q=structuredClone(defaults)
 for(let i=0;i<delta.length;i+=2){
   const key=shareFields[delta[i]],v=delta[i+1]
   if(!Number.isInteger(delta[i])||!key)throw Error('Paramètre inconnu')
   q[key]=choices[key]?choices[key][v]:v
 }
 const lines=baseCSV.split('\n')
 return {c:q,data:rows?rows.map((line,i)=>line??lines[i]).join('\n'):baseCSV,name}
}
const initialHash=encodeProject({c:defaults,data:baseCSV,name:defaultName})
let urlTimer,openedLink
async function address(){
 const state=current
 if(openedLink?.key===state.key){
   if(location.hash!==openedLink.hash)history.replaceState(null,'',openedLink.hash)
   return location.href
 }
 const hash=await encodeProject(state.p)
 if(state!==current)return address()
 const base=location.href.split('#')[0]
 const fragment=location.protocol!=='file:'&&hash===await initialHash?'':hash
 try{if(location.hash!==fragment)history.replaceState(null,'',base+fragment)}catch{}
 return base+fragment
}
function scheduleURL(){
 clearTimeout(urlTimer)
 urlTimer=setTimeout(()=>address().catch(()=>{}),120)
}
function copyAction(button,out){
 button.disabled=false
 button.onclick=async()=>{
   out.select()
   try{await navigator.clipboard.writeText(out.value);button.textContent='Copié'}
   catch{button.textContent=document.execCommand('copy')?'Copié':'Sélectionné · ⌘C ou Ctrl+C'}
 }
}
async function share(){
 const local=location.protocol==='file:'
 modal(`<h2>Partager la configuration</h2><p>Le lien contient les réglages et le catalogue actif, y compris les mesures modifiées.</p>
 ${local?'<p>En mode local, envoyer le code ci-dessous avec une copie du fichier index.html. Sur l’autre ordinateur, ouvrir le fichier puis coller le code dans <b>Partager</b>.</p>':''}
 <textarea id="outgoing" aria-label="Configuration à partager" rows="3" readonly></textarea>
 <button class="main" id="copy" disabled>Copier ${local?'le code':'le lien'}</button>
 ${local?'<details><summary>Lien complet pour cet ordinateur</summary><p>Ce lien contient le chemin local du fichier.</p><textarea id="fullLink" readonly rows="2"></textarea><button id="copyLink" disabled>Copier le lien</button></details>':''}
 <label>Ouvrir une configuration reçue<textarea id="incoming" rows="2" placeholder="Coller un lien ou un code #o2…"></textarea></label>
 <button id="receive">Appliquer</button><small id="linkError" class="fail"></small>`)
 $('receive').onclick=async()=>{
   try{applyProject(await decodeProject($('incoming').value));$('modal').close()}
   catch{$('linkError').textContent='Configuration illisible. Vérifier que le lien est complet.'}
 }
 const out=$('outgoing'),copy=$('copy')
 try{
   const url=await address()
   out.value=local?url.slice(url.indexOf('#')):url
   copyAction(copy,out)
   if(local&&$('fullLink')){
     $('fullLink').value=url
     copyAction($('copyLink'),$('fullLink'))
   }
 }catch{$('linkError').textContent='Impossible de créer le lien. Utiliser le fichier JSON.'}
}
async function loadHash(){
 try{
   const source=location.hash
   const p=await decodeProject(source)
   if(location.hash===source){
     applyProject(p)
     openedLink={key:current.key,hash:source}
     const line=$('variantsData').textContent.split(/\r?\n/).find(row=>row.endsWith(source))
     if(line){
       const [id,name]=line.split(';')
       current.work=work={id,name,url:location.href}
     }
     markVariant()
   }
 }catch{
   if(!current)refresh()
   $('feedback').className='fail';$('feedback').textContent='Lien invalide. Configuration reçue ignorée.'
 }
}
async function startApp(){
 try{for(const [name,data] of JSON.parse(localStorage.getItem(storageKey)||'[]')){
   if(typeof name==='string')remember(name,csv(parse(data)),false)
 }}catch{}
 window.addEventListener('hashchange',()=>{if(location.hash)loadHash();else applyProject({c:defaults})})
 if(location.hash)await loadHash()
 else refresh()
}
