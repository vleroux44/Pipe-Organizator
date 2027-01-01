const MAX_PIPES=128
const $=id=>document.getElementById(id),raw=$('data').textContent.trim(),keys=raw.split('\n')[0].trim().split(';')
const numeric=keys.slice(4,15),num=x=>+Number(x).toFixed(3),fmt=x=>num(x).toString().replace('.',','),escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function parse(txt){
 const lines=txt.trim().split(/\r?\n/)
 if(lines.shift()!==keys.join(';')||!lines.length||lines.length>MAX_PIPES)throw Error('Conserver l’en-tête et entre 1 et 128 lignes du modèle CSV.')
 return lines.map((l,i)=>{
  const cells=l.split(';'),p=Object.fromEntries(keys.map((k,j)=>[k,cells[j]]))
  if(cells.length!==keys.length||+p.id!==i+1||!['Bois','Métal'].includes(p.matiere)||p.cote!==(i%2?'Ut#':'Ut')||!/^[A-Za-zé#♯0-9 ]+$/.test(p.note))throw Error('Ligne incorrecte '+(i+2))
  p.id=+p.id
  numeric.forEach(k=>{
    p[k]=Number(p[k].replace(',','.'))
    if(!Number.isFinite(p[k])||Math.abs(p[k])>20000||(p[k]<0&&!['dx','dy'].includes(k)))throw Error(k+' ligne '+(i+2))
  })
  if(!p.largeur||!p.profondeur||p.hauteur<=p.pied+p.cheminee||(p.matiere==='Métal'&&p.largeur!==p.profondeur))throw Error('Dimensions incohérentes ligne '+(i+2))
  return p
 })
}
let otherConfig=null,pipes=parse(raw),c={fine:{},stretch:100,positions:[],accepted:[],links:[],moves:[],alignEnds:false,stagger:false,offset:15,smooth:false,sort:0,zones:[],W:900,D:450,mx:25,my:20,vertical:20,gap:12,rate:25,mode:modes[0],order:orders[0],space:spaces[0],priority:priorities[0],limit:0,avoid:false,count:[10,11,13,17,22],gaps:[12,12,12,12,12]},model,sel=1,view=0,zoom=1,pan=[0,0],drawBodies=true,notes=true,cleanup=()=>{}
const defaults=structuredClone(c)
let showInfo=false
function slots(){return Math.ceil(pipes.length/(c.mode===modes[2]?2:1))}
function resetRows(n){
 const total=slots()
 n=Math.min(Math.max(1,Math.floor(n)),total)
 c.count=Array.from({length:n},(_,i)=>Math.floor(total/n)+(i<total%n?1:0))
 c.gaps=c.count.map((_,i)=>c.gaps[i]??c.gap)
}
function goHome(){
 selectedRow=1
 view=0;showInfo=false;moving=false;notes=true;drawBodies=true
 comparison=false;chosen.clear();openedLink=null
 document.querySelector('main').classList.remove('settings')
 document.querySelectorAll('.mobileOnly button').forEach((btn,i)=>btn.classList.toggle('active',i===0))
 $('panel').querySelectorAll('details').forEach(el=>el.open=false)
 applyProject({c:defaults})
 $('panel').scrollTop=0
 $('stage').scrollTop=0
 window.scrollTo(0,0)
 scheduleURL()
}
function controls(){
 const expanded=$('panel').querySelector('.accordion[open]')?.id
 const group=(id,title)=>`<details class="accordion" name="settings" id="${id}" ${expanded===id?'open':''}><summary><em>${id}</em>${title}</summary>`
 const field=(k,title,min=0,max=1000000)=>`<label>${title}<input id="field-${k}" type="number" step="any" min="${min}" max="${max}" value="${c[k]}" onchange="change(this,'${k}')"></label>`
 const select=(k,title,list)=>`<label>${title}<select id="field-${k}" onchange="change(this,'${k}')">${list.map(s=>'<option '+(s===c[k]?'selected':'')+'>'+s+'</option>').join('')}</select></label>`
 $('panel').innerHTML=` <div id="reviewControls"></div>
 ${group('01','Sommiers et contraintes')}
 ${select('mode','Répartition',modes)}
 <div class="grid">${field('W','Largeur',1)}${field('D','Profondeur',1)}${field('mx','Marges latérales')}${field('my','Avant et arrière')}</div>
 <small id="min"></small><button onclick="fit()">Ajuster au minimum</button>
 <h4>Zones d’exclusion</h4>
 <button onclick="zone(true)">+ Bande</button> <button onclick="zone(false)">+ Rectangle</button>
 <small>Les bandes repoussent les rangs vers l’arrière. Zones en miroir sur Ut#.</small>
 ${c.zones.some(z=>!z.band)?`<label><input type="checkbox" ${c.avoid?'checked':''} onchange="c.avoid=this.checked;render()"> Éviter les rectangles en décalant les rangs</label>`:''}
 ${c.zones.map((z,i)=>`<hr><b>${z.band?'Bande':'Rectangle'} ${i+1}</b> <button onclick="c.zones.splice(${i},1);refresh()">Retirer</button><div class="grid">${(z.band?['y','h']:['x','y','w','h']).map(k=>`<label>${({x:'X gauche',y:'Y avant',w:'Largeur',h:'Profondeur'})[k]}<input type="number" step="any" min="0" max="1000000" value="${z[k]}" onchange="updateNumber(this,c.zones[${i}],'${k}')"></label>`).join('')}</div>`).join('')}</details>
 ${group('02','Schéma d’implantation')}
 <label>Nombre de rangs<input id="ranks" type="number" min="1" max="${slots()}" value="${c.count.length}" onchange="resizeRows(this)"></label>
 ${select('order','Sens des rangs',orders)}
 <label>Ordre des hauteurs<select id="heightSort" onchange="c.sort=Number(this.value);render()">
 ${['Ordre du catalogue','Décroissant','Croissant'].map((s,i)=>`<option value="${i}" ${c.sort===i?'selected':''}>${s}</option>`).join('')}</select></label>
 <small>R1 se situe à l’arrière. Le tri détermine les groupes de notes avant leur disposition dans chaque rang.</small>
 </details>
 ${group('03','Répartition')}
 <label>Maximum par rang<input id="limit" type="number" min="1" max="${MAX_PIPES}" value="${c.limit||''}" placeholder="Libre" onchange="resizeRows(this)"></label>
 <div class="row heading"><small>Rang</small><small>Places</small><small>Écart mm</small></div>
 <div id="rows"></div><small id="totalSlots"></small>
 <h4>Répartir dans les rangs</h4>
 <div class="presets">${['Écarts égaux','Depuis le centre','Quinconce'].map((name,i)=>`<button aria-pressed="${c.stagger?i===2:!c.alignEnds&&[spaces[0],spaces[4]][i]===c.space}" onclick="preset(${i})">${name}</button>`).join('')}</div>
 <small>Ces trois choix gardent les effectifs. Depuis le centre augmente progressivement les écarts vers les bords.</small>
 ${select('space','Espacement horizontal',spaces)}
 ${c.space===spaces[2]?field('rate','% de la largeur moyenne'):c.space===spaces[3]?'':field('gap',c.space===spaces[1]?'Écart horizontal (mm)':'Minimum horizontal (mm)')}
 ${field('vertical','Entre les rangs (mm)')}
 <h4>Recalculer les effectifs</h4>
 ${select('priority','Priorité',priorities)}
 <small>${['Le nombre de rangs peut varier.','Le nombre de rangs est conservé.','Les effectifs saisis servent de cibles.'][priorities.indexOf(c.priority)]}</small>
 <button id="optimize" class="main" onclick="autoLayout()">Répartir automatiquement</button><small id="feedback" role="status"></small>
 </details>
 ${group('04','Réglages fins')}
 <label>Rang à ajuster<select id="fineRow" onchange="selectedRow=+this.value;fineControls();render()">${rowOptions()}</select></label>
 <div id="fineControls"></div>
 <details class="subgroup" id="general" ${$('general')?.open?'open':''}><summary>Options générales</summary>
 <label><input type="checkbox" id="alignEnds" ${c.alignEnds?'checked':''} onchange="c.alignEnds=this.checked;refresh()"> Aligner les extrémités</label>
 <label><input type="checkbox" ${c.stagger?'checked':''} onchange="c.stagger=this.checked;refresh()"> Quinconce automatique</label>
 ${c.stagger?field('offset','Décalage hors quinconce exact (mm)'):''}
 ${c.mode===modes[2]?`<label><input type="checkbox" ${c.smooth?'checked':''} onchange="c.smooth=this.checked;render()"> Lisser le rang incomplet</label>`:''}
 </details>
 <details class="subgroup" id="placementDetails" ${$('placementDetails')?.open?'open':''}><summary>Positions et liaisons avancées</summary>
 <div id="manualRules">${placementControls()}</div></details></details>
 `
 $('04').ontoggle=()=>{
   if($('04').open)rowSummary()
   if(view===0&&$('stage').querySelector('svg'))plan()
 }
 rowInputs()
}
function rowInputs(){
 $('manualRules').innerHTML=placementControls()
 $('fineRow').innerHTML=rowOptions()
 fineControls()
 $('rows').innerHTML=c.count.map((n,j)=>`<div class="row">R${j+1}<input type="number" min="1" max="${MAX_PIPES}" value="${n}" onchange="updateNumber(this,c.count,${j})"><input type="number" step="any" min="0" max="1000000" value="${c.gaps[j]}" ${c.space===spaces[3]?'':'disabled'} onchange="updateNumber(this,c.gaps,${j})"></div>`).join('')
}
function resizeRows(el){
 if(el.id==='limit'&&el.value===''){c.limit=0}
 else if(el.validity.valid&&el.value){
   if(el.id==='limit'){
     c.limit=+el.value
     resetRows(Math.ceil(slots()/c.limit))
     c.count.fill(c.limit)
   }else resetRows(+el.value)
 }
 // Un rang supprimé ne doit plus imposer une liaison sur les rangs restants.
 c.links=c.links.filter(([r,ref])=>Math.max(r,ref)<=c.count.length)
 c.positions=c.positions.filter(([r])=>r<=c.count.length)
 for(const r in c.fine)if(+r>c.count.length)delete c.fine[r]
 $('ranks').value=c.count.length
 $('limit').value=c.limit||''
 rowInputs()
 render()
}
function updateNumber(el,obj,key){
 if(!el.validity.valid||!el.value){el.value=obj[key];return}
 obj[key]=+el.value
 if(obj===c.count)$('fineRow').innerHTML=rowOptions()
 if(key==='D')fineControls()
 render()
}
function change(el,k){
 if(el.type==='number')return updateNumber(el,c,k)
 const was=c.mode===modes[2]
 c[k]=el.value
 if(was!==(c.mode===modes[2])){
   const previous={count:c.count,gaps:c.gaps,W:c.W,D:c.D,limit:c.limit,fine:c.fine,stretch:c.stretch,positions:c.positions,accepted:c.accepted,moves:c.moves,links:c.links}
   c.fine={};c.stretch=100;c.positions=[];c.accepted=[];c.moves=[];c.links=[]
   if(otherConfig)Object.assign(c,otherConfig)
   else{
     c.count=c.count.map(n=>was?Math.min(MAX_PIPES,2*n):Math.ceil(n/2))
     c.gaps=c.gaps.slice();c.W=was?900:520;c.limit=0
     if(c.count.length>slots())resetRows(slots())
   }
   otherConfig=previous
 }
 refresh()
}
function autoLayout(){
 const result=optimize(pipes,c)
 if(!result){
   $('feedback').className='fail'
   $('feedback').textContent='Aucune répartition compatible. Plan conservé. Vérifier les marges, les zones et la capacité des rangs ou agrandir le sommier.'
   return
 }
 c=result
 refresh()
 $('feedback').className='success'
 $('feedback').textContent=c.count.length+(c.count.length===1?' rang':' rangs')+(model.per===2?' côté ut':'')+' · '+c.count.join(' / ')+(model.gaps.length?' · Écarts de '+fmt(Math.min(...model.gaps))+' à '+fmt(Math.max(...model.gaps))+' mm':'')
}
function fit(){c.W=Math.max(1,model.minW);c.D=Math.max(1,layout(pipes,c).minD);refresh()}
function refresh(){controls();zoom=1;pan=[0,0];render()}
matchMedia('(max-width:850px)').addEventListener('change',()=>mobilePanel(false))
function mobilePanel(settings){
 document.querySelector('main').classList.toggle('settings',settings)
 document.querySelectorAll('.mobileOnly button').forEach((b,i)=>b.classList.toggle('active',i===+settings))
 if(settings)rowSummary()
 else{
   render()
   if(document.querySelector('.mobileOnly').offsetHeight&&window.scrollY>document.querySelector('header').offsetHeight)document.querySelector('.mobileOnly').scrollIntoView()
 }
}
function render(){
 if(!sliding)recordChange()
 markVariant()
 cleanup();cleanup=()=>{}
 model=layout(pipes,c)
 rowSummary()
 const review=model.issues.length?`<button onclick="reviewConflicts()">Examiner les conflits (${model.issues.length})</button>`:''
 $('reviewControls').innerHTML=review
 $('min').textContent='Minimum avant ajustements · '+model.minW+' × '+model.minD+' mm'
 $('nav').innerHTML=['Plan 2D','Rendu 3D','Coordonnées','Tuyaux','Variantes'].map((s,j)=>`<button class="${view===j?'active':''}" onclick="view=${j};render()">${s}</button>`).join('')+(view===0?`<i></i><label><input type="checkbox" ${drawBodies?'checked':''} onchange="drawBodies=this.checked;render()"> Corps</label><label><input type="checkbox" ${notes?'checked':''} onchange="notes=this.checked;render()"> Notes</label>`:'')
 const missing=pipes.filter(p=>!p.percage).length
 $('status').innerHTML=view===4?'Étude · Cotes en mm par sommier · Sections estimées à vérifier':`<strong class="${model.errors.length?'fail':''}">${model.points.length} / ${pipes.length} placés · ${model.errors.join(' · ')||(model.warn.size?'Placement avec dérogations':'Marges respectées')}</strong>${review}${model.warn.size?'<span class="warn">'+model.warn.size+' tuyau(x) en orange · à vérifier</span>':''}<i></i><span class="warn">Étude · sections estimées${missing?' · '+missing+' Ø à saisir':''}</span>`
 const p=model.points.find(p=>p.id===sel)||model.points[0]
 $('info').hidden=!showInfo||view===4
 $('info').innerHTML=`<b>${p.note.replace('#','♯')}</b> ${p.matiere} · R${p.r} ${model.per===2?p.cote:''}<span>X &nbsp;${fmt(p.x)}</span><span>Y &nbsp;${fmt(p.y)}</span><span>Ø trou &nbsp;${p.percage||'—'}</span><span>Corps &nbsp;${p.largeur} × ${p.profondeur}</span><i></i><button onclick="positionEditor(${p.id})">${p.fixed?'Position fixée':'Position X/Y'}</button><button onclick="edit(${p.id})">Modifier</button><button aria-label="Masquer la fiche" onclick="showInfo=false;render()">×</button>`
 $('stage').innerHTML=''
 if(document.querySelector('main').classList.contains('settings')&&matchMedia('(max-width:850px)').matches)return
 if(view===0)plan()
 else if(view===1){try{scene3d()}catch(e){$('stage').textContent='WebGL 2 requis pour la 3D. '+e.message;console.error(e)}}
 else if(view===4)variantsView()
 else table(view===3)
}
function plan(){
 const full=c.W*model.per+100*(model.per-1),u=Math.max(full,c.D)/900
 const text=(x,y,s,size=13,color='#395463')=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" fill-opacity="1" font-size="${size*u}" stroke="none">${s}</text>`
 let svg=''
 for(let b=0;b<model.per;b++){
 const W=c.W,D=c.D
 svg+=`<g transform="translate(${b*(W+100)} 0)"><rect width="${W}" height="${D}" fill="#fffefa" stroke="#516776" stroke-width="${1.5*u}"/><rect x="${c.mx}" y="${c.my}" width="${Math.max(0,W-2*c.mx)}" height="${Math.max(0,D-2*c.my)}" fill="none" stroke="#bc9762" stroke-width="${u}" stroke-dasharray="${5*u} ${4*u}"/>
 <path stroke="#81939a" stroke-width="${u}" d="M0 0v${-28*u}M${W} 0v${-28*u}M0 ${-20*u}H${W}M0 0h${-28*u}M0 ${D}h${-28*u}M${-20*u} 0V${D}"/>
 ${text(W/2,-30*u,W+' mm')}${(b?'':text(-45*u,D/2,D))}${text(0,D+20*u,'0,0',11)}${text(W/2,D+26*u,(model.per===2?(b?'UT ♯ · ':'UT · '):'')+'AVANT',12)}`
 for(const z of c.zones)svg+=`<rect x="${z.band?0:b?W-z.x-z.w:z.x}" y="${D-z.y-z.h}" width="${z.band?W:z.w}" height="${z.h}" fill="#d14a38" fill-opacity=".18" stroke="#cf5748" stroke-dasharray="4 3"/>`
 for(const r of new Set(model.points.filter(p=>p.b===b).map(p=>p.r))){
 const first=model.points.find(p=>p.r===r&&p.b===b)
 let y=D-(first.rowY??first.y)
 svg+=`<path d="M0 ${y}H${W}" stroke="#dce4e6" stroke-width="${u}"/>`+text(W+19*u,y+4*u,'R'+r,11)
 }
 for(const p of model.points.filter(p=>p.b===b)){
 const x=p.x,y=D-p.y,w=Math.max(p.largeur,p.bouchon),d=Math.max(p.profondeur,p.bouchon),wood=p.matiere==='Bois'
 const col=model.bad.has(p.id)?'#d02f28':model.warn.has(p.id)?'#ed8300':showInfo&&p.id===sel?'#096e68':p.fixed?'#8655ad':$('04').open&&p.r===selectedRow?'#087467':wood?'#ae6a31':'#527790'
 svg+=`<g data-id="${p.id}" stroke="${col}" stroke-width="${u}" fill="${col}" fill-opacity="${showInfo&&p.id===sel?.46:.18}"><title>${p.note} · X ${fmt(x)} · Y ${fmt(p.y)} mm</title>
 ${drawBodies?`<rect x="${x+p.dx-w/2}" y="${y-p.dy-d/2}" width="${w}" height="${d}" rx="${wood?1:w/2}"/>`:''}
 <circle cx="${x}" cy="${y}" r="${p.percage/2}" fill="#fff" fill-opacity="1"/><path d="M${x-4*u} ${y}h${8*u}M${x} ${y-4*u}v${8*u}" stroke-width="${1.4*u}"/>
 <circle cx="${x}" cy="${y}" r="${7*u}" opacity="0"/>
 ${notes?text(x,y+Math.max(14*u,p.percage/2+10*u),p.note.replace('#','♯'),Math.min(model.per===2?11:13,Math.max(c.space===spaces[0]?10:6,(w+8)/u/2.5)),'#183641'):''}</g>`
 }
 svg+='</g>'
 }
 $('stage').innerHTML=`<svg xmlns="http://www.w3.org/2000/svg">${svg}</svg><div class="tools"><span style="background:white;padding:3px">Déplacer</span><button id="dragLabel" class="${moving===true?'active':''}" aria-pressed="${moving===true}" onclick="moving=moving===true?false:true;plan()">Tuyau</button><button id="dragRow" class="${moving==='row'?'active':''}" aria-pressed="${moving==='row'}" onclick="moving=moving==='row'?false:'row';plan()">Rang</button><button onclick="scaleBy(.8)">−</button><button onclick="zoom=1;pan=[0,0];plan()">Recentrer</button><button onclick="scaleBy(1.25)">+</button></div><div class="legend"><span class="dot" style="background:#bf8148"></span> Bois　<span class="dot" style="background:#688ca4"></span> Métal　＋ Axe　┄ Marge　·　mm</div>`
 const el=$('stage').firstChild
 function box(){let w=(full+150*u)/zoom,h=(c.D+190*u)/zoom;el.setAttribute('viewBox',[(full-w)/2+pan[0],(c.D-h)/2+pan[1],w,h].join(' '))}
 box()
 planGestures(el,box)
 el.onwheel=e=>{e.preventDefault();scaleBy(e.deltaY>0?.9:1.1)}
}
function scaleBy(a){zoom=Math.min(15,Math.max(.25,zoom*a));plan()}
function table(data){
 let cols=data?['N°','Note','Matière','Larg.','Prof.','Haut.','Pied','Chem.','Ø bouchon','OP','OT','Ø trou','ΔX','ΔY','Section','Hauteur']:['Sommier','Rang','N°','Note','X (mm)','Y (mm)','Ø trou (mm)']
 let rows=data?pipes:model.points.slice().sort((a,b)=>a.b-b.b||a.r-b.r||a.x-b.x)
 $('stage').innerHTML='<div class="sheet"><table><thead><tr><th class="mobileEdit">Édition</th>'+cols.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(p=>'<tr onclick="'+(data?'edit':'positionEditor')+'('+p.id+')"><td class="mobileEdit"><button type="button" aria-label="Modifier '+p.note+'">Modifier</button></td>'+(data?[p.id,p.note,p.matiere,...numeric.map(k=>p[k]||'—'),p.source_section,p.source_hauteur]:[model.per===2?p.cote:'Unique',p.r,p.id,p.note,fmt(p.x),fmt(p.y),p.percage||'—']).map(x=>'<td>'+escapeText(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function modal(html,editor=false){
 const dialog=$('modal')
 dialog.innerHTML=html+(editor?'':`<button onclick="$('modal').close()">Fermer</button>`)
 dialog.showModal()
 if(!editor)return
 const viewport=window.visualViewport
 function resize(){
   const height=viewport?.height||innerHeight
   dialog.style.setProperty('--available',Math.floor(height*.94)+'px')
   dialog.style.setProperty('--dialogTop',((viewport?.offsetTop||0)+height*.03)+'px')
   const field=document.activeElement
   if(field?.matches('#edit input'))field.scrollIntoView({block:'nearest'})
 }
 resize()
 viewport?.addEventListener('resize',resize)
 viewport?.addEventListener('scroll',resize)
 dialog.addEventListener('close',()=>{
   viewport?.removeEventListener('resize',resize)
   viewport?.removeEventListener('scroll',resize)
 },{once:true})
}
function edit(id){
 const p=pipes[id-1]
 const sheet=$('stage').querySelector('.sheet')
 modal(`<form id="edit"><h2 class="editTitle" tabindex="-1" autofocus>${p.note} · ${p.matiere} · mm</h2><div class="editFields"><p>${escapeText(p.source_section)} · ${escapeText(p.source_hauteur)}</p><div class="grid">${numeric.map((k,i)=>`<label>${['Largeur','Profondeur','Hauteur totale','Pied','Cheminée','Ø bouchon','OP du PDF','OT du PDF','Ø perçage','ΔX corps','ΔY corps'][i]}<input name="${k}" type="${matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:850px)').matches?'text':'number'}" step="any" inputmode="${['dx','dy'].includes(k)?'text':'decimal'}" value="${p[k]||''}" ${k==='profondeur'&&p.matiere==='Métal'?'disabled':''}></label>`).join('')}</div><p>En mm. ΔX et ΔY situent le centre du corps par rapport au pied.</p></div><div class="editActions"><button type="button" onclick="$('modal').close()">Annuler</button><button class="main">Appliquer</button></div></form>`,true)
 $('edit').onsubmit=e=>{
 e.preventDefault()
 let q={...p,...Object.fromEntries(new FormData(e.target))}
 for(const [key,value] of new FormData(e.target)){
   const v=value.trim().replace(',','.')
   if(v&&!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v)){
     const field=e.target.elements[key]
     field.setCustomValidity('Saisir une valeur numérique en mm.')
     field.oninput=()=>field.setCustomValidity('')
     field.reportValidity()
     return
   }
   q[key]=v
 }
 if(p.matiere==='Métal')q.profondeur=q.largeur
 for(const k of numeric)if(+q[k]!==p[k]&&['largeur','profondeur','bouchon','hauteur','pied','cheminee'].includes(k))q[['hauteur','pied','cheminee'].includes(k)?'source_hauteur':'source_section']='Saisie atelier'
 try{pipes=parse(csv(pipes.map(a=>a===p?q:a)));sel=id;$('modal').close()
 const top=sheet?.scrollTop,left=sheet?.scrollLeft
 render()
 if(sheet)$('stage').querySelector('.sheet')?.scrollTo(left,top)}catch(err){alert(err.message)}
 }
}
function zone(band){c.zones.push({band,x:40,y:Math.round(c.D/2),w:100,h:25});refresh()}
function csv(list){return [keys.join(';'),...list.map(p=>keys.map(k=>numeric.includes(k)&&!+p[k]?'':p[k]).join(';'))].join('\n')}
function download(name,data,type='text/plain'){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([data],{type}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
function exportsMenu(){
 modal(`<h2>Exporter l’étude</h2><button onclick="download('tuyaux.csv','\\ufeff'+csv(pipes))">Catalogue CSV</button><button onclick="printPlan()">Plan et cotes · PDF via impression</button><p>${model.errors.length?'Corriger les conflits avant l’export des axes.':'Origine avant gauche · cotes en mm. Les croix indiquent les axes. Seuls les Ø saisis sont tracés. Vérifier les mesures et la barre de 100 mm à l’impression à 100 %.'}</p>${model.errors.length?'':`<button onclick="coords()">Coordonnées CSV</button>${Array.from({length:model.per},(_,b)=>`<button onclick="templateSVG(${b})">Gabarit SVG 1:1 · ${model.per===1?'Unique':b?'Ut#':'Ut'}</button>`).join('')}`}`)
}
function coords(){
 download('axes-etude.csv','\ufeffsommier;rang;note;X_mm;Y_mm;diametre_mm;statut\n'+model.points.map(p=>[model.per===1?'Unique':p.cote,p.r,p.note,fmt(p.x),fmt(p.y),p.percage?fmt(p.percage):'',model.warn.has(p.id)?'Dérogation à vérifier':'Etude à vérifier'].join(';')).join('\n'))
}
function templateSVG(b){
 const W=c.W,D=c.D,title=model.per===1?'Unique':b?'Ut#':'Ut'
 download('axes-'+title+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.max(W,130)+20}mm" height="${D+40}mm" viewBox="-10 -10 ${Math.max(W,130)+20} ${D+40}"><g fill="none" stroke="black" stroke-width=".2"><rect width="${W}" height="${D}"/><path d="M0 ${D+18}v4m0 -2h100m0 -2v4"/>${model.points.filter(p=>p.b===b).map(p=>`<g transform="translate(${p.x} ${D-p.y})" stroke="${model.warn.has(p.id)?'#ed8300':'black'}"><path d="M-2 0H2M0 -2V2"/><circle r="${p.percage/2}"/><text y="5" font-size="2.6" text-anchor="middle" fill="black" stroke="none">${p.note}</text></g>`).join('')}</g><g font-size="3"><text y="${D+8}">0,0 · AVANT · ${title} · ÉTUDE · ${model.warn.size?'Dérogations en orange · ':''}Vérifier avant perçage</text><text y="${D+16}">100 mm</text></g></svg>`,'image/svg+xml')
}
function printPlan(){
 $('modal').close();view=0;zoom=1;pan=[0,0];render()
 const graph=$('stage').firstChild.outerHTML
 table(false);$('stage').insertAdjacentHTML('afterbegin','<h3>Étude · avant en bas · origine avant gauche · vérifier les mesures</h3>'+$('status').innerText+graph)
 window.addEventListener('afterprint',render,{once:true});window.print()
}
