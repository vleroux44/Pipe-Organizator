function layout(pipes,c){
 const split=c.mode==='Deux sommiers', paired=c.mode!=='Chromatique'
 const per=split?2:1, points=[], errors=[], bad=new Set()
 const slots=split?37:73
 const groups=Array.from({length:slots},(_,i)=>split?[pipes[2*i],pipes[2*i+1]].filter(Boolean):[pipes[i]])
 if(c.sort)groups.sort((a,b)=>Math.max(...b.map(p=>p.hauteur))-Math.max(...a.map(p=>p.hauteur)))
 let cursor=0,total=0,max=0
 const bands=c.zones.filter(z=>z.band).sort((a,b)=>a.y-b.y)
 const depths=[]
 const rows=c.count.map((n,r)=>{
   let a=groups.slice(cursor,cursor+n)
   cursor+=n
   if(paired&&!split)a=a.filter(([p])=>p.id%2).concat(a.filter(([p])=>!(p.id%2)).reverse())
   if((c.order==='Serpentin'&&r%2)||c.order==='Droite → gauche')a.reverse()
   const width=a.map(pair=>Math.max(...pair.map(p=>Math.max(p.largeur,p.bouchon)+2*Math.abs(p.dx)),...pair.map(p=>p.percage)))
   const depth=Math.max(0,...a.flat().map(p=>Math.max(Math.max(p.profondeur,p.bouchon)+2*Math.abs(p.dy),p.percage)))
   let gaps=width.slice(1).map((w,j)=>c.space==='Proportionnel'?(width[j]+w)*c.rate/200:c.space==='Par rang'?c.gaps[r]:c.gap)
   const len=[...width,...gaps].reduce((s,v)=>s+v,0)
   max=Math.max(max,len)
   const extra=c.space==='Réparti'&&a.length>1?Math.max(0,c.W-2*c.mx-len)/(a.length-1):0
   let x=(c.W-len-extra*(a.length-1))/2
   depths.push(depth)
   if(r)total+=c.vertical
   const y=total+depth/2
   total+=depth
   if(!a.length)errors.push('Rang '+(r+1)+' vide')
   a.forEach((pair,j)=>{
     x+=width[j]/2
     pair.forEach((p,b)=>points.push({...p,r:r+1,b,x:b?c.W-x:x,y}))
     x+=width[j]/2+(gaps[j]||0)+extra
   })
   return a.length
 })
 if(cursor<slots)errors.push((73-points.length)+' tuyau(x) sans place')
 const centers=[]
 let front=c.my
 for(let r=depths.length-1;r>=0;r--){
   const depth=depths[r]
   for(const z of bands)if(front<z.y+z.h&&front+depth>z.y)front=z.y+z.h
   centers[r]=front+depth/2
   front+=depth+c.vertical
 }
 if(bands.length)total=front-c.vertical-c.my
 let conflicts=0
 points.forEach(p=>{
   p.y=bands.length?centers[p.r-1]:c.D-(p.y+(c.D-total)/2)
   let w=Math.max(p.largeur,p.bouchon),d=Math.max(p.profondeur,p.bouchon)
   if(c.zones.some(z=>{
     const x=z.band?0:p.b?c.W-z.x-z.w:z.x, end=z.band?c.W:x+z.w
     const hits=(a,b,l,h)=>a+l/2>x+1e-7&&a-l/2<end-1e-7&&b+h/2>z.y+1e-7&&b-h/2<z.y+z.h-1e-7
     return hits(p.x+p.dx,p.y+p.dy,w,d)||hits(p.x,p.y,p.percage,p.percage)
   })){bad.add(p.id);conflicts++}
   if(Math.min(p.x+p.dx,c.W-p.x-p.dx)<w/2+c.mx-1e-7||Math.min(p.y+p.dy,c.D-p.y-p.dy)<d/2+c.my-1e-7||Math.min(p.x-c.mx,c.W-p.x-c.mx,p.y-c.my,c.D-p.y-c.my)<p.percage/2-1e-7)bad.add(p.id)
 })
 if(bad.size)errors.push(bad.size+' en conflit dont '+conflicts+' en zone interdite')
 if(total+2*c.my>c.D+1e-7||max+2*c.mx>c.W+1e-7)errors.push('Surface insuffisante')
 return {points,per,rows,errors,bad,minW:Math.ceil(max+2*c.mx),minD:Math.ceil(total+2*c.my)}
}
