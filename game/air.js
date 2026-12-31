'use strict';
// Independent, world-anchored air traffic. All rigid helicopter parts share
// one batch, with a separate pivot for each spinning rotor.
class CityAir {
 constructor(world){
  this.world=world;
  this.root=new T.Group();world.scene.add(this.root);
  this.chopper=new T.Group();this.root.add(this.chopper);
  this.makeHelicopter();
  this.makeGulls();
 }
 makeHelicopter(){
  const shell=this.chopper,pi=Math.PI,N=20;
  const ink=0x0a1524,glass=0x173454,mid=0x325271,sky=0x638da3,white=0xf4f0e0,
        orange=0xff5610,rail=0x263744,matte=0x151d26,steel=0x7b8fa2;
  const color=new T.Color();
  let xyz=[],rgb=[];
  function tri(a,b,c,tint){
   xyz.push(...a,...b,...c);color.setHex(tint);
   for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b);
  }
  function quad(a,b,c,d,t){tri(a,b,c,t);tri(c,d,a,t)}
  function tube(a,b,r,t,r2=r,n=8){
   const root=new T.Vector3(...a),tip=new T.Vector3(...b);
   const axis=tip.clone().sub(root).normalize();
   const u=new T.Vector3(Math.abs(axis.y)>.8?1:0,Math.abs(axis.y)>.8?0:1,0).cross(axis).normalize();
   const v=axis.clone().cross(u);
   const f=(p,w,i)=>p.clone().addScaledVector(u,w*Math.cos(i*pi*2/n)).addScaledVector(v,w*Math.sin(i*pi*2/n)).toArray();
   for(let i=0;i<n;i++){
    const A=f(root,r,i),B=f(root,r,i+1),C=f(tip,r2,i+1),D=f(tip,r2,i);
    quad(A,B,C,D,t);tri(a,B,A,t);tri(b,D,C,t);
   }
  }
  function mesh(mat){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   if(mat.isMeshLambertMaterial)g.computeVertexNormals();
   xyz=[];rgb=[];return new T.Mesh(g,mat);
  }
  // Longitudinal sections, shaped glazing, white mullions and a rescue-orange sill.
  const profile=[
   [-3.04,.28,.39,.32],[-2.16,.13,.77,.71],[-1.49,.04,1.03,.93],
   [-1.33,0,1.05,.98],[-.47,0,1.07,1.04],[-.36,0,1.08,1.04],
   [.54,0,1.08,1.03],[.63,0,1.07,1.03],[1.56,-.05,1.02,.98],
   [1.67,-.07,.99,.97],[2.15,-.17,.84,.86],[2.69,-.34,.54,.59],[2.92,-.4,.05,.07]
  ];
  function station(i,j){
   const [x,y,h,w]=profile[i],a=(j-.42)*pi*2/N;
   return [x,y+h*Math.sin(a),w*Math.cos(a)];
  }
  for(let i=0;i<profile.length-1;i++)for(let j=0;j<N;j++){
   const s=(j+.08)*pi*2/N,h=Math.sin(s);
   let col=h<-.69?ink:h<-.36?orange:white;
   if((i===3||i===5||i===7||i>=9)&&h>-.34&&h<.85){
    col=h>.48?sky:h>.15?mid:h>-.11?glass:ink;
   }
   if(i>=9&&h>.79&&i<11)col=mid;
   if(i<2&&h>.06&&h<.66)col=orange;
   const a=station(i,j),b=station(i+1,j),c=station(i+1,j+1),d=station(i,j+1);
   quad(a,b,c,d,col);
  }
  // Engine cowling, exhausts, boarding steps and upturned twin landing skids.
  tube([-2.48,.78,0],[-1.32,1.08,0],.31,steel,.55);
  tube([-1.32,1.08,0],[.46,1.04,0],.55,white,.38);
  tube([.46,1.045,0],[.5,1.045,0],.316,matte);
  for(const d of [-1,1]){
   tube([-2.07,1,.35*d],[-2.73,.97,.4*d],.24,rail,.18);
   tube([-2.72,.97,.4*d],[-2.74,.97,.4*d],.144,ink);
   for(const x of [-1.16,1.14])tube([x,-.62,.58*d],[x-.15,-1.47,1.06*d],.054,rail);
   tube([-2.06,-1.47,1.06*d],[1.95,-1.47,1.06*d],.069,rail);
   tube([1.95,-1.47,1.06*d],[2.38,-1.32,1.06*d],.069,rail,.055);
   tube([-.19,-.19,1.05*d],[.12,-.19,1.05*d],.043,white);
   tube([1.66,-.12,.999*d],[1.56,.61,.81*d],.037,ink);
   quad([-5.9,.7,0],[-6.8,.76,0],[-7.05,.83,d*1.53],[-6.65,.79,d*1.53],white);
   quad([-6.7,.74,d*1.51],[-7.02,.75,d*1.51],[-7.18,1.17,d*1.51],[-6.97,1.16,d*1.51],orange);
  }
  tube([-2.7,.33,0],[-7.44,.93,0],.405,white,.162);
  for(const x of [-6.24,-6.62,-7.0]){
   const y=.33-(x+2.7)*.1266,r=.42+(x+2.7)*.051;
   tube([x,y,0],[x-.18,y+.023,0],r,orange,r-.01);
  }
  quad([-6.92,.91,0],[-7.67,.91,0],[-8.13,2.57,0],[-7.74,2.57,0],rail);
  quad([-7.66,2.36,0],[-8.1,2.36,0],[-8.16,2.63,0],[-7.75,2.63,0],orange);
  tri([-6.85,.97,0],[-7.49,.97,0],[-7.61,.19,0],matte);
  tube([-7.52,1.44,-.19],[-7.52,1.44,.24],.085,steel);
  // Broadcast camera gimbal under the nose with a recessed optical lens.
  tube([2.06,-.79,0],[2.06,-1.2,0],.143,rail);
  for(let j=0;j<10;j++){
   const point=a=>[2.14,-1.21+.395*Math.cos(a),0];
   const a=j*pi/10,b=a+pi/10;
   tube(point(a),point(b),.397*Math.sin(a),j<6?steel:ink,.397*Math.sin(b),12);
  }
  tube([2.33,-1.23,.14],[2.5,-1.32,.28],.235,ink,.194);
  tube([2.5,-1.32,.28],[2.525,-1.33,.3],.133,0x319ed3);
  tube([-.19,1.11,0],[-.19,1.98,0],.101,rail);
  tube([-.19,1.8,0],[-.19,1.98,0],.253,steel);
  tube([-.59,-.88,0],[-.66,-1.63,0],.03,ink,.005);
  const hull=mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x060810}));
  shell.add(hull);
  const blades=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,
   opacity:.78,depthWrite:false,forceSinglePass:true});
  const rotor=(n,r,w)=>{
   for(let i=0;i<n;i++){
    const a=i*pi*2/n;
    const f=(x,z)=>[x*Math.cos(a)-z*Math.sin(a),x*.012,x*Math.sin(a)+z*Math.cos(a)];
    quad(f(.08,-w*.5),f(r*.937,-w),f(r*.937,.15*w),f(.08,.5*w),rail);
    quad(f(r*.937,-w),f(r,-w),f(r,.15*w),f(r*.937,.15*w),orange);
   }
   return mesh(blades);
  };
  this.main=rotor(4,5.43,.22);this.main.position.set(-.19,1.96,0);
  this.tail=rotor(3,.92,.125);this.tail.position.set(-7.52,1.44,.19);
  this.tail.rotation.order='ZXY';this.tail.rotation.x=pi/2;
  const blur=new T.Mesh(new T.RingGeometry(.31,5.44,40),new T.MeshBasicMaterial({
   color:0x273346,side:T.DoubleSide,transparent:true,opacity:.115,depthWrite:false,forceSinglePass:true}));
  blur.position.copy(this.main.position);blur.rotation.x=-pi/2;
  shell.add(this.main,this.tail,blur);
  const light=(color,x,y,z,size)=>{
   const lamp=new T.Sprite(new T.SpriteMaterial({map:this.world.glow,color,
    blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
   lamp.position.set(x,y,z);lamp.scale.set(size,size,1);shell.add(lamp);return lamp;
  };
  this.beacon=light(0xff2605,-7.96,2.63,0,2.7);
  this.white=light(0xffefd3,2.88,-.59,.32,2.5);
 }
 makeGulls(){
  const geom=new T.BufferGeometry();
  this.wings=new T.BufferAttribute(new Float32Array(7*6*9),3).setUsage(T.DynamicDrawUsage);
  geom.setAttribute('position',this.wings);
  this.birds=new T.Mesh(geom,new T.MeshBasicMaterial({side:T.DoubleSide,color:0x202634}));
  this.birds.frustumCulled=false;
  this.root.add(this.birds);
 }
 flock(t){
  const wing=this.wings;
  let k=0;
  for(let j=0;j<7;j++){
   const p=t*.36-j*.15,r=10+(j%3)*1.85;
   const a=Math.cos(p),b=Math.sin(p);
   const x=r*a,y=Math.sin(p+j)*1.5+j*.54,z=b*r+j*1.47;
   const beat=.46*Math.sin(9.31*t+j*4)*Math.max(.12,Math.sin(p*4.8+j*.29));
   const scale=.87+.23*Math.sin(j*7.32);
   const v=(l,h,d)=>wing.setXYZ(k++,x+scale*(a*l-b*d),y+h*scale,z+scale*(b*l+a*d));
   for(let side of [-1,1]){
    const mid=.55*side,tip=1.11*side,peak=.236+beat*.41;
    v(0,0,.32);v(mid,peak,.08);v(mid,peak,-.15);
    v(0,0,.32);v(mid,peak,-.15);v(0,0,-.47);
    v(mid,peak,.08);v(tip,beat*1.38,-.38);v(mid,peak,-.15);
   }
  }
  wing.needsUpdate=true;
 }
 plan(road){
  this.road=road;this.pads=[];this.coast=[];
  const id=road.index;
  if(!road.closed)return;
  // Low passes occur above open water or a reserved section of the start
  // straight. Later in the lap we use only the middle of long open stretches.
  if([6,9,12,13,17].includes(id)){
   const coast=id===6||id===17;
   this.pads.push([coast?53:56,coast?-8.6:id===9?11.3:4.2,coast?16.9:17.4]);
  }
  if([2,3,4,6,7,8,9,10,11,12,13,14,16,17,18].includes(id)){
   for(let base=800;base+380<road.len;base+=200){
    const s=base+105;
    if(road.zone(s)!=='city'||base/200%5===0)continue;
    if(this.pads.length&&s-this.pads[this.pads.length-1][0]<1960)continue;
    if(Math.max(Math.abs(road.at(s-20).k),Math.abs(road.at(s).k),Math.abs(road.at(s+20).k))>.0025)continue;
    if(Math.abs(road.at(s+46).a-road.at(s-46).a)>.19)continue;
    this.pads.push([s,0,19.2]);
   }
  }
  if([0,6,8,17].includes(id)){
   for(let base=id===0?0:600;base+180<road.len;base+=600){
    const s=base+58;
    if(road.zone(s)!=='city'||!road.isClear(s,-25,10))continue;
    if(Math.abs(road.at(s+26).a-road.at(s-26).a)>.23)continue;
    this.coast.push(road.point(s,-25,14.8));
   }
  }
 }
 nearest(items,camera){
  let d=260*260,choice;
  for(let p of items){
   const h=(camera.x-p.x)**2+(camera.z-p.z)**2;
   if(h<d){d=h;choice=p}
  }
  return choice;
 }
 update(dt,run,garage){
  const w=this.world,rd=w.road,cam=w.camera.position,t=w.timer;
  this.root.visible=!garage&&rd.closed&&w.storm<.81;
  if(!this.root.visible)return;
  if(rd!==this.road){
   this.plan(rd);
   this.stations=this.pads.map(([s,x,y])=>({...rd.point(s,x,y),s,side:x}));
  }
  const target=this.nearest(this.stations,cam),rig=this.chopper;
  rig.visible=!!target;
  if(target){
   const u=t*.39;
   const pos=rd.point(target.s+8*Math.sin(u),target.side+1.38*Math.sin(u*1.37));
   rig.position.set(pos.x,target.y+.62*Math.sin(u*2.8),pos.z);
   const face=target.side>9?-Math.PI+.51+.28*Math.sin(u):-.51-.28*Math.sin(u);
   rig.rotation.set(.043*Math.sin(u*1.7),face-pos.a,-.095+.068*Math.sin(u+.9),'YXZ');
   this.main.rotation.y=t*38.1;
   this.tail.rotation.z=t*85.4;
   this.beacon.material.opacity=(t%1.18)<.11?1:.18;
   this.white.material.opacity=.83+.14*Math.sin(u);
  }
  const water=this.nearest(this.coast,cam);
  this.birds.visible=!!water;
  if(water){
   this.birds.position.set(water.x,water.y,water.z);
   this.birds.rotation.y=-water.a;
   this.flock(t);
  }
 }
}

