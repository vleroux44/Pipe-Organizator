// [rang cible, rang de référence, 0 = axes / 1 = milieux, décalage en mm, décalage en places]
// Les axes ut# sont lus de droite à gauche pour préserver le miroir.
function adjusted(c){
 return (c.stretch??100)!==100||Object.values(c.fine||{}).some(a=>a.dy||a.scale)
}
function placeCustom(points,c,per,errors,issue){
 const rules=new Map(c.links.map(rule=>[rule[0],rule]))
 const fixed=new Map(c.moves.map(([id,x,y])=>[id,{x,y}]))
 const gaps=[],checkAll=c.positions.length||adjusted(c)
 function scale(x,percent){
   return percent===100?x:c.W/2+(x-c.W/2)*percent/100
 }

 for(const p of points){
   const pos=c.positions.find(a=>a[0]===p.r&&a[1]===p.b)
   p.rowShift=pos?.[2]??0
   p.rowY=p.y=(pos?.[3]??p.y)+(c.fine?.[p.r]?.dy||0)
   // Une liaison utilise les axes déjà étirés de la référence.
   if(!rules.has(p.r))p.x=scale(p.x,(c.stretch??100)*(c.fine?.[p.r]?.scale??100)/100)+p.rowShift
   if(fixed.has(p.id))Object.assign(p,fixed.get(p.id),{fixed:true})
 }
 for(let b=0;b<per;b++){
   const board=points.filter(p=>p.b===b)
   const rows=c.count.map((_,i)=>board.filter(p=>p.r===i+1))
   const done=new Set(),active=new Set()
   function resolve(r){
     if(done.has(r)||!rules.has(r))return
     if(active.has(r))throw Error('Références circulaires entre rangs')
     active.add(r)
     const [,ref,mid,offset,step=0]=rules.get(r)
     const target=rows[r-1],source=rows[ref-1]
     if(!target||!source)throw Error('Rang absent · R'+r+' / R'+ref)
     resolve(ref)
     if(target.length){
       const axes=source.map(p=>b?c.W-p.x:p.x).sort((a,b)=>a-b)
       if(axes.length<mid+1)throw Error('R'+ref+' trop court pour R'+r)
       // Prolonger les pas extrêmes si la cible a davantage de tuyaux.
       const at=i=>i<0?axes[0]+i*(axes[1]-axes[0]):i>=axes.length?
         axes.at(-1)+(i-axes.length+1)*(axes.at(-1)-axes.at(-2)):axes[i]
       if(axes.length===1&&(target.length>1||step))throw Error('R'+ref+' doit avoir au moins deux axes')
       const start=Math.floor((axes.length-mid-target.length)/2)+step
       target.forEach((p,j)=>{
         if(p.fixed)return
         const i=j+start
         const x=(mid?(at(i)+at(i+1))/2:at(i))+offset
         p.x=scale(b?c.W-x:x,c.fine?.[r]?.scale??100)+p.rowShift
       })
     }
     active.delete(r);done.add(r)
   }
   try{for(const r of rules.keys())resolve(r)}
   catch(e){if(!errors.includes(e.message))errors.push(e.message)}
   const width=p=>Math.max(p.largeur,p.bouchon)
   const depth=p=>Math.max(p.profondeur,p.bouchon)
   const bounds=p=>[
     [p.x+p.dx,p.y+p.dy,width(p),depth(p)],
     [p.x,p.y,p.percage,p.percage]
   ]
   for(let i=0;i<board.length;i++)for(const q of board.slice(i+1)){
     const p=board[i]
     if(!checkAll&&!p.fixed&&!q.fixed&&!rules.has(p.r)&&!rules.has(q.r))continue
     const collision=bounds(p).some(([x,y,w,h])=>bounds(q).some(([u,v,l,d])=>
       Math.abs(x-u)<(w+l)/2-EPS&&Math.abs(y-v)<(h+d)/2-EPS))
     if(collision)issue('Enveloppes superposées',p,q)
     const half=(width(p)+width(q))/2
     const gap=c.space===spaces[2]?half*c.rate/100:c.space===spaces[3]?c.gaps[p.r-1]:c.gap
     const freeX=Math.abs(p.x+p.dx-q.x-q.dx)-half
     const freeY=Math.abs(p.y+p.dy-q.y-q.dy)-(depth(p)+depth(q))/2
     if(!collision&&(p.r===q.r?freeX<gap-EPS&&freeY<0:freeX<0&&freeY<c.vertical-EPS))issue('Écart insuffisant ('+fmt(p.r===q.r?gap:c.vertical)+' mm)',p,q)
   }
   for(const row of rows){
     row.sort((p,q)=>p.x-q.x)
     row.slice(1).forEach((q,j)=>{
       const p=row[j]
       gaps.push(q.x+q.dx-p.x-p.dx-(width(p)+width(q))/2)
     })
   }
 }

 return gaps
}

let moving=false
function placementControls(){
 return `
 <button onclick="rowEditor()">Position X/Y des rangs</button>
 ${c.positions.length?`<small>${c.positions.map(([r,b,x,y])=>'R'+r+(c.mode===modes[2]?(b?' ut♯':' ut'):'')+' · ΔX '+fmt(x)+' · Y '+(y===null?'auto':fmt(y))).join('<br>')}</small><button onclick="c.positions=[];refresh()">Libérer tous les rangs</button>`:''}
 <button onclick="linkEditor()">Relier deux rangs</button>
 ${c.links.map(([r,ref,mid,x])=>`<div class="rule"><button onclick="linkEditor(${r})">R${r} · ${mid?'Quinconce':'Axes'} sur R${ref} ${x?fmt(x)+' mm':''}</button><button aria-label="Retirer la règle" onclick="c.links=c.links.filter(a=>a[0]!==${r});refresh()">×</button></div>`).join('')}
 <small>Les positions manuelles priment sur les règles. Les écarts automatiques peuvent changer.</small>
 ${c.moves.length?`<button onclick="c.moves=[];refresh()">Libérer les positions (${c.moves.length})</button>`:''}`
}
function linkEditor(r=1){
 if(c.count.length<2){modal('<p>Prévoir au moins deux rangs.</p>');return}
 const rule=c.links.find(a=>a[0]===r)||[r,r===1?2:1,1,0]
 const options=n=>c.count.map((_,i)=>`<option value="${i+1}" ${n===i+1?'selected':''}>R${i+1} · ${model.rows[i]} places</option>`).join('')
 modal(`<h2>Relier deux rangs</h2><form id="linkForm">
 <label>Rang à déplacer<select name="targetRow">${options(r)}</select></label>
 <label>Rang de référence<select name="reference">${options(rule[1])}</select></label>
 <label>Position des axes<select name="mid"><option value="1">Quinconce · milieu des intervalles</option><option value="0" ${rule[2]?'':'selected'}>Sur les mêmes axes</option></select></label>
 <label>Décalage horizontal (mm)<input type="number" step="any" name="offset" value="${rule[3]}" required></label>
 <label>Décalage en places<input type="number" step="1" min="-128" max="128" name="step" value="${rule[4]||0}" required></label>
 <small>0 centre le groupe, +1 le décale d’une place vers la droite. Le pas extérieur est prolongé si nécessaire. Ut♯ suit en miroir.</small>
 <small class="fail" id="linkError"></small><button class="main">Appliquer</button></form>`)
 const form=$('linkForm')
 form.elements.targetRow.onchange=()=>{
   const r=+form.elements.targetRow.value
   const rule=c.links.find(a=>a[0]===r)
   form.elements.reference.value=rule?.[1]??(r===1?2:1)
   form.elements.mid.value=rule?.[2]??1
   form.elements.offset.value=rule?.[3]??0
   form.elements.step.value=rule?.[4]??0
 }
 $('linkForm').onsubmit=e=>{
   e.preventDefault()
   const rule=Array.from(new FormData(e.target).values(),Number)
   const links=c.links.filter(a=>a[0]!==rule[0]).concat([rule])
   const preview=layout(pipes,{...c,links})
   const error=preview.errors.find(t=>/circulaires|absent|trop court|doit avoir/.test(t))
   if(error){$('linkError').textContent=error;return}
   c.links=links;$('modal').close();view=0;refresh()
   if(document.querySelector('main').classList.contains('settings'))mobilePanel(false)
 }
}
function setPosition(id,x,y){
 c.moves=c.moves.filter(a=>a[0]!==id)
 if(x!==undefined)c.moves.push([id,x,y])
 sel=id;showInfo=true
 controls()
 render()
}
function positionEditor(id){
 const p=model.points.find(a=>a.id===id)
 modal(`<h2>Position · ${p.note}</h2><form id="positionForm">
 <p>Coordonnées du pied en mm depuis le coin avant gauche du sommier. Seul ce tuyau est déplacé.</p>
 <div class="grid">${['x','y'].map(k=>`<label>${k.toUpperCase()}<input name="${k}" type="number" required step="any" value="${num(p[k])}"></label>`).join('')}</div>
 <button class="main">Appliquer</button></form>
 ${p.fixed?`<button onclick="$('modal').close();setPosition(${id})">Rétablir la position calculée</button>`:''}`)
 $('positionForm').onsubmit=e=>{
   e.preventDefault()
   const coords=Array.from(new FormData(e.target).values(),Number)
   $('modal').close();setPosition(id,...coords)
 }
}
function planGestures(el,box){
 let drag
 el.onpointerdown=e=>{
   if(drag||e.button!==0)return
   const node=e.target.closest('[data-id]')
   const pipe=node&&model.points.find(p=>p.id===Number(node.dataset.id))
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,node,pipe,pan:[...pan],scale:el.getScreenCTM().a}
   el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!drag.changed&&Math.hypot(dx,dy)<(e.pointerType==='touch'?7:3))return
   drag.changed=true
   const x=dx/drag.scale,y=dy/drag.scale
   if(moving&&drag.pipe){
     if(moving==='row'){
       const p=drag.pipe
       for(const q of model.points)if(q.r===p.r&&q.b===p.b&&!q.fixed)
         el.querySelector('[data-id="'+q.id+'"]').setAttribute('transform',`translate(${x} ${y})`)
       drag.coords=[(p.rowShift??0)+x,(p.rowY??p.y)-y].map(v=>Math.round(v*10)/10)
       $('dragRow').textContent=drag.coords.map(fmt).join(' / ')+' mm'
       return
     }
     drag.node.setAttribute('transform',`translate(${x} ${y})`)
     drag.coords=[drag.pipe.x+x,drag.pipe.y-y].map(v=>Math.round(v*10)/10)
     $('dragLabel').textContent=drag.coords.map(fmt).join(' / ')+' mm'
   }else{pan=[drag.pan[0]-x,drag.pan[1]-y];box()}
 }
 el.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId)return
   const {pipe,coords,changed}=drag
   drag=null
   if(coords&&moving==='row'){
     c.positions=c.positions.filter(a=>a[0]!==pipe.r||a[1]!==pipe.b)
     c.positions.push([pipe.r,pipe.b,coords[0],coords[1]-(c.fine[pipe.r]?.dy||0)])
     controls()
     render()
   }else if(coords)setPosition(pipe.id,...coords)
   else if(pipe&&!changed){showInfo=true;sel=pipe.id;render()}
 }
 el.onpointercancel=el.onlostpointercapture=e=>{
   if(drag?.id===e.pointerId){drag=null;plan()}
 }
}

// Chaque ligne contient le rang, le côté (0 ou 1), la translation X et l'ordonnée absolue.
function rowEditor(){
 const options=c.count.map((_,i)=>`<option value="${i+1}">Rang ${i+1}</option>`).join('')
 modal(`<h2>Position des rangs</h2><form id="rowForm">
 <div class="grid"><label>Rang<select name="rank">${options}</select></label>
 ${model.per===2?'<label>Sommier<select name="side"><option value="2">Les deux en miroir</option><option value="0">Ut</option><option value="1">Ut♯</option></select></label>':''}</div>
 <div class="grid"><label>Décalage X (mm)<input type="number" step="any" name="shift" required></label>
 <label>Y depuis l’avant (mm)<input type="number" step="any" name="height" placeholder="Automatique"></label></div>
 <small id="rowHelp"></small>
 <p>X positif déplace vers la droite. En miroir, saisir les valeurs côté ut. Laisser Y vide pour conserver le calcul automatique. Les tuyaux fixés individuellement restent en place.</p>
 <button class="main">Appliquer</button><button type="button" id="rowReset">Libérer ce rang</button></form>`)
 const f=$('rowForm'),fields=f.elements
 function selection(){
   const r=+fields.rank.value,b=fields.side?+fields.side.value:0
   return {r,sides:b===2?[0,1]:[b]}
 }
 function load(){
   const {r,sides}=selection()
   const pos=c.positions.find(a=>a[0]===r&&a[1]===sides[0])
   fields.shift.value=pos?.[2]??0
   fields.height.value=pos?.[3]==null?'':pos[3]+(c.fine[r]?.dy||0)
   $('rowHelp').textContent=sides.map(b=>{
     const p=model.points.find(a=>a.r===r&&a.b===b)
     return (model.per===1?'':b?'Ut♯ ':'Ut ')+(p?'Y actuel '+fmt(p.rowY??p.y)+' mm':'Rang vide')
   }).join(' · ')
 }
 function apply(reset){
   const {r,sides}=selection()
   c.positions=c.positions.filter(a=>a[0]!==r||!sides.includes(a[1]))
   const dx=+fields.shift.value,y=fields.height.value===''?null:+fields.height.value-(c.fine[r]?.dy||0)
   if(!reset&&(dx||y!==null))for(const b of sides)c.positions.push([r,b,b&&sides.length===2?-dx:dx,y])
   $('modal').close();refresh()
 }
 fields.rank.onchange=load
 if(fields.side)fields.side.onchange=load
 f.onsubmit=e=>{e.preventDefault();apply(false)}
 $('rowReset').onclick=()=>apply(true)
 load()
}
function reviewConflicts(){
 modal(`<h2>Conflits d’encombrement</h2>
 <p>Cocher les exceptions à accepter. Les enveloppes sont projetées sur le plan. Vérifier en atelier la hauteur des corps et la largeur des embases. Le diamètre de perçage ne décrit pas l’embase.</p>
 <form id="review"><button type="button" id="allIssues">Tout cocher</button>
 <button type="button" id="noIssues">Tout décocher</button>
 <div style="max-height:38dvh;overflow:auto">${model.issues.map((v,i)=>`<label style="padding:6px"><input type="checkbox" name="issue" value="${i}" ${v.accepted?'checked':''}> ${escapeText(v.label)}</label>`).join('')}</div>
 <small>Les axes et trous hors plateau, en zone interdite ou superposés restent bloquants.</small>
 <button class="main">Appliquer</button></form>`)
 const f=$('review')
 function check(value){for(const input of f.querySelectorAll('input'))input.checked=value}
 $('allIssues').onclick=()=>check(true)
 $('noIssues').onclick=()=>check(false)
 f.onsubmit=e=>{
   e.preventDefault()
   c.accepted=new FormData(f).getAll('issue').map(i=>model.issues[i].key)
   $('modal').close();render()
 }
}
