// Exécuter dans la console du navigateur une fois l’application ouverte.
(async()=>{
 let checks=0
 function verify(value){if(!value)throw Error('Échec du contrôle '+checks);checks++}
 const data=parse(raw)
 verify(parse(csv(data)).length===73)
 for(const mode of modes)for(const order of orders)for(const space of spaces)for(const sort of [0,1,2])for(const zones of [[],[{band:true,x:0,w:1,y:175,h:45}]]){
 const q={...defaults,limit:0,mode,order,space,sort,zones,count:mode===modes[2]?[5,6,7,9,10]:[10,11,13,17,22],gaps:[9,17,10,15,12]}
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
 const base={...defaults,mode:modes[0],order:orders[0],space:spaces[0],sort:0,priority:priorities[0],
   zones:[],W:900,D:450,mx:25,my:20,gap:12,vertical:20,limit:0,count:[10,11,13,17,22],gaps:[12,12,12,12,12]}
 const auto=optimize(data,base)
 verify(auto.count.join()==='12,12,17,32')
 verify(optimize(data,{...base,priority:priorities[1]}).count.length===5)
 verify(optimize(data,{...base,priority:priorities[2]}).count.join()===base.count.join())
 verify(!optimize(data,{...base,W:75}))
 verify(!optimize(data,{...base,D:80}))
 verify(!optimize(data,{...base,zones:[{band:true,x:0,y:0,w:0,h:450}]}))
 for(const order of orders.slice(3)){
   const q=optimize(data,{...base,W:520,mode:modes[2],order,zones:[{band:true,x:0,w:1,y:225,h:25}]})
   const result=layout(data,q)
   verify(!result.errors.length&&result.points.length===73)
   for(const p of result.points.filter(p=>p.b)){
     const a=result.points.find(a=>a.id===p.id-1)
     verify(a.y===p.y&&Math.abs(a.x+p.x-q.W)<EPS)
   }
   const first=result.points.filter(p=>!p.b&&p.r===1)
   const pos=first.findIndex(p=>p.id===1)
   verify(order===orders[3]?pos===0:Math.abs(pos-(first.length-1)/2)<=.5)
 }
 // Vérification exhaustive sur huit tuyaux, en évaluant chaque découpage.
 const small=data.slice(0,8)
 const partitions=[[8]]
 for(let mask=1;mask<128;mask++){
   let counts=[1]
   for(let i=0;i<7;i++)if(mask&(1<<i))counts.push(1);else counts[counts.length-1]++
   partitions.push(counts)
 }
 for(const priority of priorities)for(const order of orders)for(const space of spaces){
   const q={...base,priority,order,space,W:370,D:620,count:[3,3,2],limit:4,gaps:[10,15,12],
     zones:[{band:false,x:35,y:130,w:44,h:25},{band:true,x:0,w:1,y:280,h:18}]}
   const score=count=>{
     if(priority!==priorities[0]&&count.length!==q.count.length)return Infinity
     const trial={...q,count,avoid:true}
     if(layout(small,trial).errors.length)return Infinity
     let cost=0,offset=0
     for(const [r,n] of count.entries()){
       const shape=rowShape(groupsFor(small,trial).slice(offset,offset+n),r,trial)
       cost+=shape.slack**2/Math.max(1,n-1)
       if(priority===priorities[2])cost+=1e9*(q.count[r]-n)**2
       offset+=n
     }
     return cost
   }
   const best=Math.min(...partitions.map(score))
   const result=optimize(small,q)
   verify(result?Math.abs(score(result.count)-best)<1e-5:best===Infinity)
 }
 const p={c:auto,data:csv(small),name:'Étude à huit'}
 const restored=await decodeProject('file:///test.html'+await encodeProject(p))
 verify(JSON.stringify(p)===JSON.stringify(restored))
 verify(parse(restored.data).length===8)
 verify(validated(restored.c).count.join()===auto.count.join())
 const offset=15
 const q={...base,mode:modes[2],W:520,count:[5,6,7,9,10],stagger:false,offset,smooth:true}
 const smooth=layout(data,q),strict=layout(data,{...q,smooth:false})
 verify(!smooth.errors.length&&smooth.points.length===73)
 verify(smooth.points.filter(p=>p.r<5||!p.b).every(p=>p.x===strict.points.find(t=>t.id===p.id).x))
 verify(smooth.points.find(p=>p.id===72).x<strict.points.find(p=>p.id===72).x)
 const equal=data.slice(0,8).map(p=>({...p,largeur:20,profondeur:20}))
 const zig=layout(equal,{...base,count:[4,4],stagger:true,offset})
 verify(zig.points[4].x-zig.points[0].x===offset)
 for(const count of [[5,4],[4,5],[5,4,5],[4,5,6,5],[6,5,4],[2,1]]){
   for(const alignEnds of [true,false])for(const space of spaces){
     const cfg={...base,count,alignEnds,space,stagger:true,offset:500,D:900}
     const result=layout(data.slice(0,count.reduce((s,n)=>s+n)),cfg)
     verify(!result.errors.length)
     for(let r=1;r<count.length;r++){
       const [short,long]=[r,r+1].map(i=>result.points.filter(p=>p.r===i).map(p=>p.x)).sort((a,b)=>a.length-b.length)
       verify(short.every((x,j)=>Math.abs(x-(long[j]+long[j+1])/2)<EPS))
     }
   }
 }
 const splitZig=layout(data.slice(0,19),{...base,mode:modes[2],count:[5,5],stagger:true,offset:1000})
 verify(!splitZig.errors.length)
 const side=r=>splitZig.points.filter(p=>p.b&&p.r===r).map(p=>p.x)
 verify(side(2).every((x,i)=>Math.abs(x-(side(1)[i]+side(1)[i+1])/2)<EPS))
 const shared=await decodeProject(await encodeProject({c:q,data:baseCSV,name:defaultName}))
 verify(JSON.stringify(layout(data,validated(shared.c)).points)===JSON.stringify(smooth.points))
 const old='#org1='+base64url(new TextEncoder().encode(JSON.stringify({c:base})))
 verify(validated((await decodeProject(old)).c).W===900)
 const custom={c:base,name:'Bourdon 8 pieds',data:csv(data.slice(0,13))}
 const second={...custom,data:csv(data.slice(0,13).map(p=>({...p,hauteur:p.hauteur+10})))}
 for(const example of [custom,second]){
   const decoded=await decodeProject(await encodeProject(example))
   verify(decoded.name===example.name&&decoded.data===example.data)
 }
 for(const mode of modes)for(const stagger of [false,true])for(const space of spaces){
   const config={...base,alignEnds:true,mode,stagger,space,D:700,W:mode===modes[2]?520:900}
   const chosen=optimize(data,config)
   verify(!!chosen)
   const result=layout(data,chosen)
   verify(!result.errors.length&&result.points.length===73)
   for(let b=0;b<result.per;b++)for(let r=1;r<=result.rows.length;r++){
     const xs=result.points.filter(p=>p.b===b&&p.r===r).map(p=>p.x)
     if(xs.length<2)continue
     if(stagger&&[r-1,r+1].some(i=>result.points.filter(p=>p.b===b&&p.r===i).length===xs.length+1))continue
     verify(Math.abs(Math.min(...xs)-62.4)<EPS)
     verify(Math.abs(Math.max(...xs)-(chosen.W-62.4))<EPS)
   }
 }
 verify(await encodeProject({c:defaults,data:baseCSV,name:defaultName})==='#o2=W1tdXQ')
 const manual={...defaults,W:1200,D:580,count:[4,3,5],gaps:[12,12,12],links:[[1,3,1,0,0],[2,1,1,0,0]],moves:[[8,105,475]]}
 const adjusted=layout(data.slice(0,12),manual)
 const point=id=>adjusted.points.find(p=>p.id===id)
 verify(point(8).x===105&&point(8).y===475)
 verify(point(1).x===(point(8).x+point(9).x)/2)
 verify(point(5).x===(point(1).x+point(2).x)/2)
 verify(layout(data.slice(0,12),{...manual,links:[...manual.links,[3,2,0,0,0]]}).errors.some(e=>e.includes('circulaires')))
 const clash=layout(data.slice(0,12),{...manual,moves:[[1,100,100],[2,100,100]]})
 verify(clash.bad.has(1)&&clash.bad.has(2))
 const saved=validated((await decodeProject(await encodeProject({c:manual,data:baseCSV,name:defaultName}))).c)
 verify(JSON.stringify(layout(data.slice(0,12),saved).points)===JSON.stringify(adjusted.points))
 const rowConfig={...defaults,positions:[[1,0,0,320]]}
 const moved=layout(data,rowConfig)
 verify(moved.points.filter(p=>p.r===1).every(p=>p.y===320))
 verify(moved.issues.length>0&&moved.errors.length>0)
 const approved={...rowConfig,accepted:moved.issues.map(a=>a.key)}
 const acceptedPlan=layout(data,approved)
 verify(!acceptedPlan.errors.length&&acceptedPlan.warn.size>0)
 verify(layout(data,{...approved,positions:[[1,0,0,321]]}).errors.length>0)
 const approvedLink=await encodeProject({c:approved,data:baseCSV,name:defaultName})
 verify(layout(data,validated((await decodeProject(approvedLink)).c)).warn.size===acceptedPlan.warn.size)
 const drilled=data.map(p=>({...p,percage:12}))
 const overlap={...defaults,moves:[[1,100,100],[2,105,100]]}
 const forced=layout(drilled,{...overlap,accepted:layout(drilled,overlap).issues.map(i=>i.key)})
 verify(forced.errors.length>0&&forced.bad.has(1)&&forced.bad.has(2))
 const mirrored=layout(data,{...defaults,mode:modes[2],count:[5,6,7,9,10],positions:[[1,0,3,325],[1,1,-3,325]]})
 verify(mirrored.points[0].y===325&&mirrored.points[1].y===325&&Math.abs(mirrored.points[0].x+mirrored.points[1].x-defaults.W)<EPS)
 // Ajustements d’un rang, élargissement global et transmission dans le lien.
 const adjustedConfig={...defaults,fine:{1:{dy:7.5,scale:92},2:{align:1,noStagger:1}},stretch:95,sort:2}
 const expected=layout(data,{...defaults,sort:2}),actual=layout(data,adjustedConfig)
 verify(groupsFor(data,adjustedConfig).every((g,i,a)=>!i||g.height>=a[i-1].height))
 verify(actual.points[0].y===expected.points[0].y+7.5)
 verify(Math.abs(actual.points[0].x-450-(expected.points[0].x-450)*.92*.95)<EPS)
 verify(actual.points.at(-1).y===expected.points.at(-1).y)
 const fragment=await encodeProject({c:adjustedConfig,name:defaultName,data:baseCSV})
 const decoded=validated((await decodeProject(fragment)).c)
 verify(JSON.stringify(layout(data,decoded).points)===JSON.stringify(actual.points))
 const expanded=layout(equal,{...defaults,space:spaces[4],count:[8]})
 verify(expanded.gaps[0]>expanded.gaps[3]&&expanded.gaps.every((g,i,a)=>Math.abs(g-a.at(-1-i))<EPS))
 const localSmooth=layout(data,{...q,smooth:false,fine:{5:{smooth:1}}})
 verify(localSmooth.points.every((p,i)=>p.x===smooth.points[i].x))
 const plain=layout(equal,{...defaults,count:[4,4]})
 const noZig=layout(equal,{...defaults,count:[4,4],stagger:true,fine:{1:{noStagger:1}}})
 verify(noZig.points[0].x===plain.points[0].x&&noZig.points[4].x!==plain.points[4].x)
 const linkedWide=layout(equal,{...defaults,count:[4,3,1],stretch:85,links:[[2,1,1,0,0]]})
 verify(linkedWide.points[4].x===(linkedWide.points[0].x+linkedWide.points[1].x)/2)
 const locked=layout(equal,{...adjustedConfig,moves:[[1,43,99]]}).points.find(p=>p.id===1)
 verify(locked.x===43&&locked.y===99)
 return checks
})()
