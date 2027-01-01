const modes=['Chromatique','Ut / Ut# réunis','Deux sommiers']
const orders=['Gauche → droite','Droite → gauche','Serpentin','Grands aux extrémités','Grands au centre']
const spaces=['Réparti','Fixe','Proportionnel','Par rang','Depuis le centre']
const priorities=['Espacements réguliers','Nombre de rangs fixé','Effectifs par rang']
const EPS=1e-7
function groupsFor(pipes,c){
 const split=c.mode===modes[2]
 const groups=[]
 for(let i=0;i<pipes.length;i+=split?2:1){
   const pair=pipes.slice(i,i+(split?2:1))
   groups.push({
     pair,
     height:Math.max(...pair.map(p=>p.hauteur)),
     width:Math.max(...pair.map(p=>Math.max(p.largeur,p.bouchon)+2*Math.abs(p.dx)),...pair.map(p=>p.percage)),
     depth:Math.max(...pair.map(p=>Math.max(p.profondeur,p.bouchon)+2*Math.abs(p.dy)),...pair.map(p=>p.percage))
   })
 }
 if(c.sort)groups.sort((a,b)=>c.sort===2?a.height-b.height:b.height-a.height)
 return groups
}
function arrange(a,r,c){
 if(c.order===orders[3]||c.order===orders[4]){
   // Le choix des notes du rang reste inchangé. Alterner les extrémités
   // en gardant chaque paire solidaire en mode miroir.
   a.sort((x,y)=>c.order===orders[3]?y.height-x.height:x.height-y.height)
   if(c.mode===modes[1])return a.filter(g=>g.pair[0].id%2).concat(a.filter(g=>!(g.pair[0].id%2)).reverse())
   return a.filter((_,i)=>!(i%2)).concat(a.filter((_,i)=>i%2).reverse())
 }
 if(c.mode===modes[1])a=a.filter(g=>g.pair[0].id%2).concat(a.filter(g=>!(g.pair[0].id%2)).reverse())
 if((c.order===orders[2]&&r%2)||c.order===orders[1])a.reverse()
 return a
}
// Réserver le même rayon sur chaque bord, y compris pour les paires.
function withEndAxes(c,groups){
 return c.alignEnds||Object.values(c.fine||{}).some(a=>a.align===1)?{...c,radius:Math.max(...groups.map(g=>g.width))/2}:c
}
// Répartir uniquement la largeur libre, avec un poids symétrique de 1 à 2.
function centerExtras(n,free){
 const weights=Array.from({length:n},(_,i)=>1+Math.abs(2*i+1-n)/Math.max(1,n-1))
 const total=weights.reduce((sum,w)=>sum+w,0)
 return weights.map(w=>Math.max(0,free)*w/total)
}
function alignedShape(a,r,c,depth){
 function distribute(row){
   const n=row.length
   if(n<2)return {xs:[c.W/2],len:row[0]?.width||0,gaps:[]}
   const shift=c.stagger&&n>2?c.offset/2:0
   const steps=row.slice(1).map((g,j)=>{
     const half=(row[j].width+g.width)/2
     const gap=c.space===spaces[2]?half*c.rate/100:c.space===spaces[3]?(c.gaps[r]??c.gap):c.gap
     return half+gap+((j===0||j===n-2)?shift:0)
   })
   const len=2*c.radius+steps.reduce((s,v)=>s+v,0)
   const extra=Math.max(0,c.W-2*c.mx-len)/(n-1)
   const bonus=c.space===spaces[4]?centerExtras(n-1,c.W-2*c.mx-len):null
   let x=Math.min(c.mx+c.radius,(c.W-len)/2+c.radius)
   const xs=[x]
   steps.forEach((v,j)=>{
     x+=v+(bonus?.[j]??extra)
     xs.push(x+(j<n-2?(r%2?shift:-shift):0))
   })
   return {xs,len,gaps:steps.map((_,j)=>xs[j+1]-xs[j]-(row[j].width+row[j+1].width)/2)}
 }
 const main=distribute(a),centers=main.xs,mirror=centers.slice()
 const active=a.filter(g=>g.pair.length===2)
 let len=main.len
 if(active.length&&active.length<a.length&&c.fine?.[r+1]?.smooth!==2){
   const short=distribute(active)
   active.forEach((g,i)=>mirror[a.indexOf(g)]=short.xs[i])
   len=Math.max(len,short.len)
   main.gaps.push(...short.gaps)
 }
 const blocks=rowBlocks(c,a,centers,mirror)
 return {a,depth,len,centers,mirror,blocks,slack:c.W-2*c.mx-len,gaps:main.gaps}
}
// Même géométrie pour la recherche, le plan, la 3D et les exports.
function rowShape(slice,r,c){
 const fine=c.fine?.[r+1]
 if(fine)c={...c,alignEnds:fine.align?fine.align===1:c.alignEnds,smooth:fine.smooth?fine.smooth===1:c.smooth}
 if(fine?.noStagger)c={...c,stagger:false}
 const a=arrange(slice,r,c)
 const depth=Math.max(0,...a.map(g=>g.depth))
 if(c.alignEnds)return alignedShape(a,r,c,depth)
 const gaps=a.slice(1).map((g,j)=>c.space===spaces[2]?(a[j].width+g.width)*c.rate/200:
   c.space===spaces[3]?(c.gaps[r]??c.gap):c.gap)
 const reserve=c.stagger&&a.length?c.offset:0
 const len=reserve+a.reduce((s,g)=>s+g.width,0)+gaps.reduce((s,v)=>s+v,0)
 const slack=c.W-2*c.mx-len
 const extra=c.space===spaces[0]&&gaps.length?Math.max(0,slack)/gaps.length:0
 const bonus=c.space===spaces[4]?centerExtras(gaps.length,slack):[]
 bonus.forEach((v,i)=>gaps[i]+=v)
 const distributed=bonus.reduce((a,b)=>a+b,0)
 let left=(c.W-len-extra*gaps.length-distributed)/2+(r%2?reserve:0)
 const first=left
 const centers=a.map((g,j)=>{
   const x=left+g.width/2
   left+=g.width+(gaps[j]||0)+extra
   return x
 })
 // Le rang court occupe la même largeur que son vis-à-vis.
 const mirror=centers.slice()
 const active=a.map((g,i)=>i).filter(i=>a[i].pair.length===2)
 const mirrorGaps=[]
 if(c.smooth&&active.length&&active.length<a.length){
   const mirrorSpan=len-reserve+extra*gaps.length+distributed
   const used=active.reduce((sum,j,k)=>sum+a[j].width+(k?gaps[j-1]+extra:0),0)
   const bonus=(mirrorSpan-used)/Math.max(1,active.length-1)
   let x=first
   active.forEach((j,k)=>{
     mirror[j]=active.length===1?first+mirrorSpan/2:x+a[j].width/2
     if(k+1<active.length){
       const gap=gaps[active[k+1]-1]+extra+bonus
       mirrorGaps.push(gap)
       x+=a[j].width+gap
     }
   })
 }
 // Les rectangles en miroir réservent les mêmes enveloppes côté ut.
 const blocks=rowBlocks(c,a,centers,mirror)
 return {a,depth,len,centers,mirror,blocks,slack,gaps:gaps.map(v=>v+extra).concat(mirrorGaps)}
}
function rowBlocks(c,a,centers,mirror){
 return c.zones.filter(z=>z.h>0&&(z.band||c.avoid&&z.w>0&&a.some((g,j)=>
   [centers[j],mirror[j]].some(x=>x+g.width/2>z.x+EPS&&x-g.width/2<z.x+z.w-EPS)))).sort((a,b)=>a.y-b.y)
}
function placeFront(front,shape){
 for(const z of shape.blocks)if(front<z.y+z.h-EPS&&front+shape.depth>z.y+EPS)front=z.y+z.h
 return front
}
// Les rangs liés par une différence d'une place partagent une grille
// par effectif. Un rang court est obtenu par moyennes successives.
function midpointRows(shapes,c,per){
 const mid=xs=>xs.slice(1).map((x,i)=>(xs[i]+x)/2)
 const linked=new Map()
 for(let b=0;b<per;b++){
   const rows=shapes.map((s,r)=>{
     const indices=s.a.map((g,i)=>i).filter(i=>s.a[i].pair[b])
     return {s,r,indices,n:c.fine?.[r+1]?.noStagger?0:indices.length}
   })
   for(let start=0;start<rows.length;){
     let end=start+1
     while(end<rows.length&&rows[end].n&&rows[end-1].n&&Math.abs(rows[end].n-rows[end-1].n)===1)end++
     const chain=rows.slice(start,end)
     start=end
     if(chain.length===1)continue
     const count=Math.max(...chain.map(row=>row.n))
     const requirements=new Map()
     let edgeL=0,edgeR=0
     for(const {s,r,indices,n} of chain){
       const w=indices.map(i=>s.a[i].width)
       if(n===count){
         edgeL=Math.max(edgeL,w[0]/2)
         edgeR=Math.max(edgeR,w[n-1]/2)
       }
       const steps=requirements.get(n)||Array(n-1).fill(0)
       for(let j=0;j<n-1;j++){
         const half=(w[j]+w[j+1])/2
         const gap=c.space===spaces[2]?half*c.rate/100:c.space===spaces[3]?c.gaps[r]??c.gap:c.gap
         steps[j]=Math.max(steps[j],half+gap)
       }
       requirements.set(n,steps)
     }
     const aligned=chain.some(({r,n})=>n===count&&(c.fine?.[r+1]?.align?c.fine[r+1].align===1:c.alignEnds))
     if(aligned)edgeL=edgeR=c.radius
     // Agrandir les intervalles sources si les tuyaux du rang court
     // exigent davantage de place. Les moyennes restent exactes.
     const steps=requirements.get(count)
     let actual=steps.slice()
     for(let n=count-1;requirements.has(n);n--){
       actual=mid(actual)
       const needed=requirements.get(n)
       for(let j=0;j<needed.length;j++){
         const extra=needed[j]-actual[j]
         if(extra<=EPS)continue
         for(let k=j;k<=j+count-n;k++)steps[k]+=extra
         actual=steps.slice()
         for(let k=count;k>n;k--)actual=mid(actual)
       }
     }
     const length=edgeL+edgeR+steps.reduce((a,v)=>a+v,0)
     const bonus=aligned||c.space===spaces[0]||c.space===spaces[4]?Math.max(0,c.W-2*c.mx-length)/(count-1):0
     const xs=[(c.W-length-bonus*(count-1))/2+edgeL]
     const extras=c.space===spaces[4]?centerExtras(steps.length,bonus*steps.length):null
     steps.forEach((step,i)=>xs.push(xs.at(-1)+step+(extras?.[i]??bonus)))
     const grid=new Map([[count,xs]])
     for(let n=count-1;requirements.has(n);n--)grid.set(n,mid(grid.get(n+1)))
     for(const {s,indices,n} of chain){
       const axes=b?s.mirror:s.centers
       indices.forEach((i,j)=>axes[i]=grid.get(n)[j])
       linked.set(s,Math.max(length,linked.get(s)||0))
     }
   }
 }
 for(const [s,len] of linked){
   s.len=Math.max(len,s.len)
   s.blocks=rowBlocks(c,s.a,s.centers,s.mirror)
   s.gaps=[]
   for(let b=0;b<per;b++){
     const xs=b?s.mirror:s.centers
     let last
     s.a.forEach((g,i)=>{
       if(!g.pair[b])return
       if(last!==undefined)s.gaps.push(xs[i]-xs[last]-(g.width+s.a[last].width)/2)
       last=i
     })
   }
 }
}
function layout(pipes,c){
 const per=c.mode===modes[2]?2:1, points=[], errors=[], bad=new Set()
 const groups=groupsFor(pipes,c)
 c=withEndAxes(c,groups)
 let cursor=0,max=0
 const slices=c.count.map(n=>{
   const slice=groups.slice(cursor,cursor+n)
   cursor+=n
   return slice
 })
 const shapes=c.count.map((n,r)=>{
   const linked=c.stagger&&!c.fine?.[r+1]?.noStagger&&[r-1,r+1].some(i=>{
     const other=slices[i]
     if(!other||c.fine?.[i+1]?.noStagger)return false
     for(let b=0;b<per;b++){
       const n=slices[r].filter(g=>g.pair[b]).length,m=other.filter(g=>g.pair[b]).length
       if(n&&m&&Math.abs(n-m)===1)return true
     }
     return false
   })
   const row=rowShape(slices[r],r,linked?{...c,stagger:false}:c)
   max=Math.max(max,row.len)
   if(c.limit&&row.a.length>c.limit)errors.push('Rang '+(r+1)+' au-delà du maximum')
   if(!row.a.length)errors.push('Rang '+(r+1)+' vide')
   return row
 })
 if(c.stagger){
   midpointRows(shapes,c,per)
   max=Math.max(...shapes.map(s=>s.len))
 }
 const centers=[]
 let front=c.my
 for(let r=shapes.length-1;r>=0;r--){
   front=placeFront(front,shapes[r])
   centers[r]=front+shapes[r].depth/2
   front+=shapes[r].depth+c.vertical
 }
 const minD=front-c.vertical+c.my
 const shift=c.zones.some(z=>z.h&&(z.band||c.avoid&&z.w))?0:(c.D-minD)/2
 shapes.forEach((shape,r)=>shape.a.forEach((g,j)=>{
   const x=shape.centers[j]
   g.pair.forEach((p,b)=>points.push({...p,r:r+1,b,x:b?c.W-shape.mirror[j]:x,y:centers[r]+shift}))
 }))
 if(cursor<groups.length)errors.push((pipes.length-points.length)+' tuyau(x) sans place')
 const warn=new Set(),issues=[],accepted=new Set(c.accepted),hard=new Set()
 function issue(reason,...affected){
   // La dérogation ne vaut que pour cette géométrie.
   const key=JSON.stringify([reason,...affected.map(p=>[p.id,p.b,p.r,num(p.x),num(p.y),p.largeur,p.profondeur,p.bouchon,p.dx,p.dy,p.percage])])
   const ok=accepted.has(key)
   const label=reason+' · '+affected.map(p=>'R'+p.r+' '+p.note).join(' / ')
   issues.push({key,label,accepted:ok})
   for(const p of affected)(ok?warn:bad).add(p.id)
 }
 const customGaps=(c.moves?.length||c.links?.length||c.positions?.length||adjusted(c))?placeCustom(points,c,per,errors,issue):null
 points.forEach((p,i)=>{
   const w=Math.max(p.largeur,p.bouchon),d=Math.max(p.profondeur,p.bouchon)
   const radius=p.percage/2
   if(Math.min(p.x,c.W-p.x,p.y,c.D-p.y)<radius-EPS)hard.add(p.id)
   for(const q of points.slice(i+1)){
     if(q.b!==p.b)continue
     const dist=Math.hypot(p.x-q.x,p.y-q.y)
     if(dist<EPS||dist<radius+q.percage/2-EPS){hard.add(p.id);hard.add(q.id)}
   }
   for(const z of c.zones){
     if(!z.h||(!z.band&&!z.w))continue
     const x=z.band?0:p.b?c.W-z.x-z.w:z.x, end=z.band?c.W:x+z.w
     const distance=Math.hypot(Math.max(0,x-p.x,p.x-end),Math.max(0,z.y-p.y,p.y-z.y-z.h))
     if(distance<radius-EPS||(p.x>x&&p.x<end&&p.y>z.y&&p.y<z.y+z.h))hard.add(p.id)
     else if(p.x+p.dx+w/2>x+EPS&&p.x+p.dx-w/2<end-EPS&&p.y+p.dy+d/2>z.y+EPS&&p.y+p.dy-d/2<z.y+z.h-EPS)
       issue('Corps en zone interdite ('+x+', '+z.y+', '+(end-x)+', '+z.h+')',p)
   }
   if(Math.min(p.x+p.dx,c.W-p.x-p.dx)<w/2+c.mx-EPS||Math.min(p.y+p.dy,c.D-p.y-p.dy)<d/2+c.my-EPS||Math.min(p.x-c.mx,c.W-p.x-c.mx,p.y-c.my,c.D-p.y-c.my)<radius-EPS)
     issue('Marge réduite ('+[c.W,c.D,c.mx,c.my].join(', ')+')',p)
 })
 for(const id of hard)bad.add(id)
 if(hard.size)errors.push(hard.size+' axe(s) ou perçage(s) hors plateau, en zone interdite ou superposés')
 const pending=issues.filter(a=>!a.accepted).length
 if(pending)errors.push(pending+' conflit(s) à examiner')
 if(!customGaps&&!issues.length&&(minD>c.D+EPS||max+2*c.mx>c.W+EPS))errors.push('Surface insuffisante')
 return {points,per,rows:shapes.map(s=>s.a.length),errors,bad,warn,issues,minW:Math.ceil(max+2*c.mx-EPS),minD:Math.ceil(minD-EPS),gaps:customGaps??shapes.flatMap(s=>s.gaps)}
}
