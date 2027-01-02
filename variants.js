let variants=[],chosen=new Set(),comparison=false
async function readVariants(text){
 const lines=text.trim().split(/\r?\n/)
 if(lines.shift()!=='ID;Nom;Description;Statut;Date;URL'||!lines.length)throw Error('En-tête ou liste invalide')
 const ids=new Set()
 return Promise.all(lines.map(async line=>{
   const fields=line.split(';').map(x=>x.trim())
   const [id,name,note,status,date,url]=fields
   if(fields.length!==6||!/^V\d+$/.test(id)||ids.has(id))throw Error('Référence invalide')
   ids.add(id)
   const project=await decodeProject(url)
   const c=validated(project.c),pipes=parse(project.data??baseCSV),m=layout(pipes,c)
   return {id,name,note,status,date,url,project,c,m,pipes}
 }))
}
function miniature({c,m},width,height,highlight){
 const span=c.W*m.per+40*(m.per-1)
 const shapes=m.points.map(p=>{
   const x=p.x+p.dx+p.b*(c.W+40),y=c.D-p.y-p.dy
   const w=Math.max(p.largeur,p.bouchon),d=Math.max(p.profondeur,p.bouchon)
   const wood=p.matiere==='Bois'
   return `<rect x="${x-w/2}" y="${y-d/2}" width="${w}" height="${d}" rx="${wood?0:w/2}" fill="${m.bad.has(p.id)?'#c94433':m.warn.has(p.id)?'#ed8300':highlight===p.r?'#087467':wood?'#bc7946':'#507c90'}"/>`
 })
 const boards=Array.from({length:m.per},(_,b)=>`<rect x="${b*(c.W+40)}" width="${c.W}" height="${c.D}" fill="#fffdf7" stroke="#799097" stroke-width="4"/>`)
 return `<svg viewBox="${(span-width)/2-20} ${(c.D-height)/2-20} ${width+40} ${height+40}">${boards.join('')}${shapes.join('')}</svg>`
}
function features({c,m,pipes,project}){
 const counts=b=>m.rows.map((_,i)=>m.points.filter(p=>p.b===b&&p.r===i+1).length).join(' · ')
 const mm=x=>fmt(Math.round(x*10)/10)
 return {'Catalogue':project.name||defaultName,'Sommier (mm)':c.W+' × '+c.D,'Surface par module':fmt(c.W*c.D/1e6)+' m²',
 'Rangs':m.rows.length,'Ut · arrière → avant':counts(0),'Ut♯':m.per===2?counts(1):'—',
 'Entre rangs':fmt(c.vertical)+' mm','Jeu horizontal calculé':m.gaps.length?mm(Math.min(...m.gaps))+' – '+mm(Math.max(...m.gaps))+' mm':'—',
 'Quinconce':c.stagger?'Oui':'Non','Lissage':c.smooth?'Oui':'Non','Marges X / Y':c.mx+' / '+c.my+' mm',
 'Tuyaux placés':m.points.length+' / '+pipes.length,'Contrôle':m.errors.join(' · ')||(m.warn.size?'Dérogations à vérifier':'Aucun conflit détecté')}
}
function openVariant(id){
 const v=variants.find(v=>v.id===id)
 view=0;showInfo=false
 applyProject(v.project)
 current.work=work=v
 openedLink={key:current.key,hash:new URL(v.url).hash}
 markVariant()
 address()
 $('stage').scrollTop=0
}
function drawVariants(message=''){
 const list=variants.filter(v=>!v.broken&&(!comparison||chosen.has(v.id)))
 const width=Math.max(...list.map(v=>v.c.W*v.m.per+40*(v.m.per-1))),height=Math.max(...list.map(v=>v.c.D))
 const metrics=list.map(features)
 const table=comparison?`<div class="scroll"><table><thead><tr><th>Par sommier</th>${list.map(v=>'<th>'+v.id+'</th>').join('')}</tr></thead><tbody>${Object.keys(metrics[0]).map(k=>'<tr><td>'+k+'</td>'+metrics.map(f=>'<td>'+escapeText(f[k])+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:''
 $('stage').innerHTML=`<div class="library"><div class="bar">
 <button class="main" id="compare" ${chosen.size<2?'disabled':''} onclick="comparison=!comparison;drawVariants()">${comparison?'Toutes les variantes':'Comparer la sélection'}</button>
 <button onclick="variantsView()">Actualiser</button><small id="selection"></small></div>
 <small>${escapeText(message||'Plans à la même échelle · Cocher au moins deux variantes pour les comparer.')}</small>
 ${variants.filter(v=>v.broken).map(v=>`<button onclick="teamDialog('${v.id}')">${escapeText(v.name)} · Plan illisible, ouvrir le journal</button>`).join('')}
 ${table}<div class="cards">${list.map((v,i)=>`<div class="variant">
 <label><input type="checkbox" ${comparison?'hidden':''} ${chosen.has(v.id)?'checked':''} onchange="selectVariant('${v.id}',this.checked)"><strong>${v.id}</strong> ${escapeText(v.name)}</label>
 ${miniature(v,width,height)}
 <b>${metrics[i]['Sommier (mm)']} mm · ${v.m.rows.length} rangs · ${escapeText(v.status)}</b>
 <small>${escapeText(metrics[i]['Contrôle'])} · ${escapeText(v.date)}</small>
 <p>${escapeText(v.note)}</p><div class="line"><button class="main" onclick="openVariant('${v.id}')">Ouvrir</button><button onclick="copyVariant('${v.id}',this)">Copier le lien</button><button onclick="teamDialog('${v.id}')">Bloc-notes</button></div></div>`).join('')}</div></div>`
 selectVariant()
}
function selectVariant(id,checked){
 if(id)checked?chosen.add(id):chosen.delete(id)
 $('compare').disabled=chosen.size<2
 $('selection').textContent=chosen.size+' / '+variants.length+' sélectionnées'
}
async function copyVariant(id,button){
 const url=location.href.split('#')[0]+new URL(variants.find(v=>v.id===id).url).hash
 try{await navigator.clipboard.writeText(url);button.textContent='Copié'}
 catch{prompt('Copier le lien',url)}
}
let libraryRequest=0
async function variantsView(){
 const request=++libraryRequest
 $('stage').innerHTML='<p>Chargement des variantes…</p>'
 let data,message=''
 try{
   const url=location.protocol==='file:'?'https://vleroux44.github.io/Pipe-Organizator/variantes.csv':'variantes.csv'
   const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(6000)})
   if(!response.ok)throw Error()
   data=await readVariants(await response.text())
 }catch{
   message='Bibliothèque distante indisponible · Copie intégrée'
   data=await readVariants($('variantsData').textContent)
 }
 if(teamRole){
   try{
     const shared=await teamVariants()
     const ids=new Set(shared.map(v=>v.id))
     data=shared.concat(data.filter(v=>!ids.has(v.id)))
   }
   catch(e){message='Atelier · '+e.message}
 }
 if(request!==libraryRequest||view!==4)return
 variants=data
 chosen=new Set(variants.filter(v=>!v.broken&&chosen.has(v.id)).map(v=>v.id))
 comparison=false
 drawVariants(message)
}

// Identifier le lien d’origine sans modifier son fragment ni le CSV actif.
function activeVariant(){
 if(work)return work.id+' · '+work.name+(work.url?.endsWith(openedLink?.hash)&&openedLink?.key===current.key?'':' · en cours')
 if(!openedLink||openedLink.key!==current.key)return ''
 const match=variants.find(v=>v.url?.endsWith(openedLink.hash))
 if(match)return match.id+' · '+match.name
 const row=$('variantsData').textContent.split(/\r?\n/).find(line=>line.endsWith(openedLink.hash))
 if(!row)return ''
 const [id,name]=row.split(';')
 return id+' · '+name
}
function markVariant(){
 const label=activeVariant()
 $('variantName').textContent=label
 $('variantName').hidden=!label||view===4
 document.title='Pipe-Organizator · '+(label||catalogName)
}
