// Exécuter dans la console du navigateur une fois l’application ouverte.
(()=>{
 let checks=0
 function verify(value){if(!value)throw Error('Échec du contrôle '+checks);checks++}
 const data=parse(raw)
 verify(parse(csv(data)).length===73)
 for(const mode of modes)for(const order of orders)for(const space of spaces)for(const sort of [0,1])for(const zones of [[],[{band:true,x:0,w:1,y:175,h:45}]]){
 const q={...c,mode,order,space,sort,zones,count:mode===modes[2]?[5,6,7,9,10]:[10,11,13,17,22],gaps:[9,17,10,15,12]}
 const a=layout(data,q)
 q.W=a.minW;q.D=a.minD
 const b=layout(data,q)
 verify(!b.errors.length)
 verify(new Set(b.points.map(p=>p.id)).size===73)
 for(const p of b.points){
 if(p.b){
 const match=b.points.find(x=>x.id===p.id-1)
 verify(match.y===p.y&&Math.abs(match.x+p.x-q.W)<1e-6)
 }
 for(const z of zones)verify(p.y+Math.max(p.profondeur,p.bouchon)/2<=z.y+1e-6||p.y-Math.max(p.profondeur,p.bouchon)/2>=z.y+z.h-1e-6)
 }
 verify(layout(data,{...q,W:10}).errors.length)
 verify(layout(data,{...q,count:[1]}).points.length<73)
 verify(layout(data,{...q,zones:[{band:false,x:0,y:0,w:q.W,h:q.D}]}).bad.size===73)
 }
 return checks
})()
