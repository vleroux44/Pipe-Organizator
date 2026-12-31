const modes=['Chromatique','Ut / Ut# réunis','Deux sommiers']
const orders=['Gauche → droite','Droite → gauche','Serpentin','Grands aux extrémités','Grands au centre']
const spaces=['Réparti','Fixe','Proportionnel','Par rang']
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
 if(c.sort)groups.sort((a,b)=>b.height-a.height)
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
 return c.alignEnds?{...c,radius:Math.max(...groups.map(g=>g.width))/2}:c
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
   let x=Math.min(c.mx+c.radius,(c.W-len)/2+c.radius)
   const xs=[x]
   steps.forEach((v,j)=>{
     x+=v+extra
     xs.push(x+(j<n-2?(r%2?shift:-shift):0))
   })
   return {xs,len,gaps:steps.map((_,j)=>xs[j+1]-xs[j]-(row[j].width+row[j+1].width)/2)}
 }
 const main=distribute(a),centers=main.xs,mirror=centers.slice()
 const active=a.filter(g=>g.pair.length===2)
 let len=main.len
 if(active.length&&active.length<a.length){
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
 const a=arrange(slice,r,c)
 const depth=Math.max(0,...a.map(g=>g.depth))
 if(c.alignEnds)return alignedShape(a,r,c,depth)
 const gaps=a.slice(1).map((g,j)=>c.space===spaces[2]?(a[j].width+g.width)*c.rate/200:
   c.space===spaces[3]?(c.gaps[r]??c.gap):c.gap)
 const reserve=c.stagger&&a.length?c.offset:0
 const len=reserve+a.reduce((s,g)=>s+g.width,0)+gaps.reduce((s,v)=>s+v,0)
 const slack=c.W-2*c.mx-len
 const extra=c.space===spaces[0]&&gaps.length?Math.max(0,slack)/gaps.length:0
 let left=(c.W-len-extra*gaps.length)/2+(r%2?reserve:0)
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
   const span=len-reserve+extra*gaps.length
   const used=active.reduce((sum,j,k)=>sum+a[j].width+(k?gaps[j-1]+extra:0),0)
   const bonus=(span-used)/Math.max(1,active.length-1)
   let x=first
   active.forEach((j,k)=>{
     mirror[j]=active.length===1?first+span/2:x+a[j].width/2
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
function layout(pipes,c){
 const per=c.mode===modes[2]?2:1, points=[], errors=[], bad=new Set()
 const groups=groupsFor(pipes,c)
 c=withEndAxes(c,groups)
 let cursor=0,max=0
 const shapes=c.count.map((n,r)=>{
   const row=rowShape(groups.slice(cursor,cursor+n),r,c)
   cursor+=n
   max=Math.max(max,row.len)
   if(c.limit&&row.a.length>c.limit)errors.push('Rang '+(r+1)+' au-delà du maximum')
   if(!row.a.length)errors.push('Rang '+(r+1)+' vide')
   return row
 })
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
 let conflicts=0
 points.forEach(p=>{
   const w=Math.max(p.largeur,p.bouchon),d=Math.max(p.profondeur,p.bouchon)
   if(c.zones.some(z=>{
     if(!z.h||(!z.band&&!z.w))return false
     const x=z.band?0:p.b?c.W-z.x-z.w:z.x, end=z.band?c.W:x+z.w
     const hits=(a,b,l,h)=>a+l/2>x+EPS&&a-l/2<end-EPS&&b+h/2>z.y+EPS&&b-h/2<z.y+z.h-EPS
     return hits(p.x+p.dx,p.y+p.dy,w,d)||hits(p.x,p.y,p.percage,p.percage)
   })){bad.add(p.id);conflicts++}
   if(Math.min(p.x+p.dx,c.W-p.x-p.dx)<w/2+c.mx-EPS||Math.min(p.y+p.dy,c.D-p.y-p.dy)<d/2+c.my-EPS||Math.min(p.x-c.mx,c.W-p.x-c.mx,p.y-c.my,c.D-p.y-c.my)<p.percage/2-EPS)bad.add(p.id)
 })
 if(bad.size)errors.push(bad.size+' en conflit dont '+conflicts+' en zone interdite')
 if(minD>c.D+EPS||max+2*c.mx>c.W+EPS)errors.push('Surface insuffisante')
 return {points,per,rows:shapes.map(s=>s.a.length),errors,bad,minW:Math.ceil(max+2*c.mx-EPS),minD:Math.ceil(minD-EPS),gaps:shapes.flatMap(s=>s.gaps)}
}
