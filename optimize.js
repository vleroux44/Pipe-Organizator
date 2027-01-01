// Programmation dynamique depuis l'avant. Un état moins profond et au
// moins aussi bon peut remplacer l'autre pour toutes les suites de rangs.
function compareCost(a,b){return a.deviation-b.deviation||a.cost-b.cost}
function retain(list,state){
 for(const a of list)if(a.front<=state.front&&compareCost(a,state)<=0)return
 for(let i=list.length-1;i>=0;i--)
   if(list[i].front>=state.front&&compareCost(list[i],state)>=0)list.splice(i,1)
 list.push(state)
}
function optimize(pipes,config){
 if(!config.stagger)return optimizeRows(pipes,config)
 // La géométrie exacte dépend des deux voisins. Tester les découpages
 // avec et sans réserve, puis les transferts d'une place entre rangs.
 const seeds=[]
 for(const stagger of [true,false]){
   const seed=optimizeRows(pipes,{...config,stagger})
   if(!seed)continue
   seed.stagger=true
   if(!layout(pipes,seed).errors.length)return seed
   seeds.push(seed)
 }
 if(config.priority===priorities[0]&&seeds.length){
   const start=Math.min(...seeds.map(s=>s.count.length))
   for(let n=start+1;n<=Math.min(start+2,pipes.length);n++){
     const seed=optimizeRows(pipes,{...config,priority:priorities[1],count:Array(n).fill(1)})
     if(!seed)continue
     seed.priority=config.priority
     if(!layout(pipes,seed).errors.length)return seed
     seeds.push(seed)
   }
 }
 let attempts=0
 for(const seed of seeds){
   const n=seed.count.length
   for(let delta=1;delta<n;delta++)for(let i=0;i<n;i++)for(const j of [i-delta,i+delta]){
     if(j<0||j>=n||seed.count[i]<2||config.limit&&seed.count[j]>=config.limit)continue
     const count=seed.count.slice()
     count[i]--;count[j]++
     const trial={...seed,count}
     if(!layout(pipes,trial).errors.length)return trial
     if(++attempts>=800)return null
   }
 }
 return null
}
function optimizeRows(pipes,config){
 const groups=groupsFor(pipes,config)
 const c={...withEndAxes(config,groups),avoid:config.avoid||config.zones.some(z=>!z.band)}
 const N=groups.length,usable=c.W-2*c.mx-(c.stagger&&!c.alignEnds?c.offset:0)
 const fixed=c.priority!==priorities[0],target=c.priority===priorities[2]
 const limit=c.limit||N
 const sums=[0]
 for(const g of groups)sums.push(sums.at(-1)+g.width)
 const minDepth=Math.min(...groups.map(g=>g.depth))
 const lower=fixed?c.count.length:Math.max(1,Math.ceil(N/limit))
 const upper=Math.min(N,fixed?lower:N,Math.floor((c.D-2*c.my+c.vertical+EPS)/(minDepth+c.vertical)))
 const cache=new Map()
 let best=null
 for(let R=lower;R<=upper;R++){
   if(R*limit<N||sums[N]>R*usable+EPS)continue
   // Borne de Cauchy pour le coût cumulé, y compris les rangs isolés.
   if(c.space===spaces[0]||c.space===spaces[1]){
     const spare=R*usable-sums[N]-(N-R)*c.gap
     if(spare< -EPS)continue
     if(!c.alignEnds&&best&&spare**2/N>best.cost+EPS)break
   }
   let layer=new Map([[N,[{front:c.my,cost:0,deviation:0,counts:[]}]]])
   for(let r=R-1;r>=0&&layer.size;r--){
     const next=new Map()
     for(const [end,states] of layer){
       for(let start=Math.min(end-1,r*limit);start>=Math.max(r,end-limit);start--){
         const n=end-start
         if(sums[end]-sums[start]>usable+EPS)break
         if(sums[start]>usable*r+EPS)continue
         const key=[start,end,JSON.stringify(c.fine?.[r+1]),c.space===spaces[3]?c.gaps[r]??c.gap:0,c.stagger||c.order===orders[2]?r%2:0].join('/')
         let shape=cache.get(key)
         if(!shape){
           const {slack,depth,blocks}=rowShape(groups.slice(start,end),r,c)
           shape={slack,depth,blocks}
           cache.set(key,shape)
         }
         if(shape.slack< -EPS)continue
         // En mode réparti, somme des carrés des suppléments par intervalle.
         const cost=shape.slack**2/Math.max(1,n-1)
         const deviation=target?(n-c.count[r])**2:0
         for(const prev of states){
           const front=placeFront(prev.front,shape)+shape.depth+(r?c.vertical:0)
           if(front+r*minDepth+Math.max(0,r-1)*c.vertical>c.D-c.my+EPS)continue
           const state={front,cost:prev.cost+cost,deviation:prev.deviation+deviation}
           if(best&&compareCost(state,best)>=0)continue
           state.counts=[n,...prev.counts]
           if(!next.has(start))next.set(start,[])
           retain(next.get(start),state)
         }
       }
     }
     layer=next
   }
   for(const candidate of layer.get(0)||[])if(!best||compareCost(candidate,best)<0)best=candidate
 }
 if(!best)return null
 delete c.radius
 c.count=best.counts
 c.gaps=c.count.map((_,r)=>c.gaps[r]??c.gap)
 return !c.stagger&&layout(pipes,c).errors.length?null:c
}
