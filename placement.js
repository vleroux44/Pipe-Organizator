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
