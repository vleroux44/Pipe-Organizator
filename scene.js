function scene3d(){
 const T=THREE,stage=$('stage'),scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,1,150000)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.1
 const el=renderer.domElement
 stage.append(el)
 el.style.background='radial-gradient(ellipse at 48% 45%,#53626a,#192830 80%)'
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#444d55';ctx.fillRect(0,0,1024,512)
 ctx.fillStyle='#baa481';ctx.fillRect(0,290,1024,222)
 for(const [x,w,color] of [[10,90,'#fff2dc'],[150,9,'white'],[235,120,'white'],[460,30,'#ffe9c9'],[580,145,'#bed1db'],[780,8,'white'],[868,88,'#fff4dd']]){
 ctx.fillStyle=color;ctx.fillRect(x,0,w,340)
 }
 const env=new T.CanvasTexture(canvas);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;scene.environment=env
 const grain=document.createElement('canvas');grain.width=grain.height=512
 const g=grain.getContext('2d');g.fillStyle='#ddb686';g.fillRect(0,0,512,512)
 for(let j=0;j<3200;j++){let x=Math.random()*512,y=Math.random()*512;g.strokeStyle='rgba(87,41,12,'+Math.random()*.22+')';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.random()*180,y+Math.random()*1.7);g.stroke()}
 const texture=new T.CanvasTexture(grain);texture.colorSpace=T.SRGBColorSpace
 texture.rotation=Math.PI/2;texture.center.set(.5,.5)
 const mat=(color,metalness=0,roughness=.55,map=null)=>new T.MeshStandardMaterial({color,metalness,roughness,map})
 const oak=mat(0xe4c196,0,.49,texture),walnut=mat(0x926543,0,.53,texture),red=mat(0x8c4234,0,.39,texture),silver=mat(0xc2c8d0,.97,.19),edge=mat(0xc3b69d,.83,.31),black=mat(0x16171a),strap=mat(0x42322c),brass=mat(0xd9a45a,.72,.26)
 function add(geo,m,x,y,z){let a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;scene.add(a);return a}
 const cube=new T.BoxGeometry()
 function box(x,y,z,w,h,d,m){const obj=add(cube,m,x,y,z);obj.scale.set(w,h,d);return obj}
 function tube(x,y,z,r,h,m,b=r){return add(new T.CylinderGeometry(r,b,h,40),m,x,y+h/2,z)}
 const W=c.W,D=c.D,full=W*model.per+120*(model.per-1),H=Math.max(...model.points.map(p=>p.hauteur)),L=Math.max(full,H,D)
 for(let b=0;b<model.per;b++){
 const x=(W+120)*b-full/2+W/2
 box(x,-15,0,W,30,D,oak)
 box(x,-63,0,W-6,66,D-6,walnut)
 box(x,-34,0,W,4,D,brass)
 box(x,-100,0,W,10,D,oak)
 for(let i=0;i<5;i++)tube(x+(i-2)*W*.22,-70,D/2,4,4,brass).rotation.x=Math.PI/2
 }
 for(const p of model.points){
 const a=p.x+p.b*(W+120)-full/2,b=D/2-p.y,x=a+p.dx,z=b-p.dy,h=p.hauteur,f=p.pied,w=p.largeur,d=p.profondeur,r=w/2,t=h-p.cheminee
 if(p.matiere==='Bois'){
 tube(a,0,b,(p.OP||w*.37)/2,f,walnut)
 box(x,(h+f)/2,z,w,h-f,d,red)
 box(x,f+w*.45,z+d/2,w*.97,w*.9,6,oak)
 box(x,f+w*.99,z+d/2,w*.68,w*.17,2,black)
 box(x,f+w*1.14,z+d/2,w*.72,w*.13,3,walnut)
 box(x,h,z,w*.82,5,d*.84,walnut)
 for(let s of [-1,1])box(x+s*(w/2-1),f+(h-f)/2,z+d/2,1.3,h-f,.7,walnut)
 for(let s of [-1,1])tube(x+s*w*.37,f+w*.6,z+d/2+3,2,3,brass).rotation.x=Math.PI/2
 }else{
 const foot=tube((a+x)/2,0,(b+z)/2,r,f,silver,(p.OP||w*.38)/2)
 if(f&&(p.dx||p.dy)){
 const v=new T.Vector3(p.dx,f,-p.dy)
 foot.scale.y=v.length()/f;foot.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 }
 tube(x,f,z,r,t-f,silver)
 tube(x,f-1,z,r+.35,1.5,edge)
 box(x,f+w*.105,z+r*.96,w*.57,w*.21,r*.12,black)
 for(let s of [-1,1])box(x+s*w*.305,f+w*.12,z+r*.96,1,w*.54,w*.27,edge)
 if(p.bouchon){
 const cap=p.bouchon/2
 tube(x,t-w*.66,z,cap,w*.66,silver)
 tube(x,t-w*.73,z,cap+.25,w*.22,strap)
 }
 if(p.cheminee)tube(x,t,z,r*.34,p.cheminee,silver)
 if(p.cheminee||!p.bouchon)tube(x,h,z,p.cheminee?r*.27:r*.87,.4,black)
 }
 }
 scene.add(new T.HemisphereLight(0xfff8ea,0xaba9b1,1))
 const sun=new T.DirectionalLight(0xffedd7,2.4)
 sun.position.set(-L,L*1.6,L);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-L,right:L,top:L,bottom:-L,near:1,far:L*5})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.85;scene.add(sun)
 const fill=new T.DirectionalLight(0xc9e3ff,1.4);fill.position.set(1,.6,-1);scene.add(fill)
 let theta=.42,phi=.29,mult=1,aim=H*.45,start
 function draw(){
 const dist=Math.max(H+150,full/camera.aspect,D)*2.22*mult
 camera.position.set(dist*Math.sin(theta)*Math.cos(phi),aim+dist*Math.sin(phi),dist*Math.cos(theta)*Math.cos(phi))
 camera.lookAt(0,aim,0);renderer.render(scene,camera)
 }
 const observer=new ResizeObserver(()=>{camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight,false);draw()});observer.observe(stage)
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,theta,phi,aim]}
 el.onpointermove=e=>{if(!start)return;if(e.shiftKey)aim=start[4]+(e.clientY-start[1])*L/600;else{theta=start[2]-(e.clientX-start[0])*.009;phi=Math.max(-.35,Math.min(1.55,start[3]+(e.clientY-start[1])*.007))}draw()}
 el.onpointerup=el.onpointercancel=()=>start=null
 el.onwheel=e=>{e.preventDefault();mult=Math.max(.12,Math.min(4,mult*Math.exp(e.deltaY*.001)));draw()}
 stage.insertAdjacentHTML('beforeend','<div class="tools"><button>Perspective</button><button>Façade</button><button>Détail des pieds</button><button>Agrandir</button></div><div class="legend">Glisser pour tourner · Molette pour zoomer · Maj + glisser pour monter</div>')
 stage.querySelectorAll('button').forEach((btn,j)=>btn.onclick=()=>{if(j===3){btn.textContent=stage.classList.toggle('large')?'Réduire':'Agrandir';return}theta=[.42,0,.21][j];phi=[.29,0,.15][j];aim=j===2?150:H*.45;mult=j===2?.52:1;draw()})
 cleanup=()=>{stage.classList.remove('large');observer.disconnect();scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});sun.shadow.dispose();env.dispose();texture.dispose();renderer.dispose();renderer.forceContextLoss()}
}
