'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)), mix=(a,b,t)=>a+(b-a)*t;
const chase=(a,b,rate,dt)=>mix(a,b,1-Math.exp(-rate*dt));
const tunes=[
 {name:'街道均衡',tag:'STREET',speed:287,acc:1,grip:1,charge:1,stats:[84,84,84]},
 {name:'极速冲刺',tag:'SPRINT',speed:310,acc:.94,grip:.84,charge:.88,stats:[99,75,67]},
 {name:'弯道大师',tag:'DRIFT',speed:273,acc:1.1,grip:1.22,charge:1.5,stats:[74,94,99]}];
const paintList=[['熔岩橙',0xff540c],['冰川白',0xe5efff],['离子蓝',0x00a1fa],['脉冲紫',0x9147fa],['酸柠绿',0xb2ee0d],['曜石黑',0x222634]];
const rivals=[0x39e1da,0xd6fb42,0x9962ff,0xe61b47,0xe0eaff];
function seededRandom(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
class Road {
 constructor(index,reverse=false){
  this.index=index;this.spec=routes[index];this.len=this.spec.len;this.nodes=[];this.cues=[];
  this.width=this.spec.width;this.closed=this.spec.closed;
  if(this.closed)this.circuit();
  else this.sprint();
  this.reverse=!!reverse&&!!this.closed;
  this.quaySide=this.reverse?1:-1;
  if(this.reverse)this.returnLeg();
  this.cells=new Map();
  for(let s=0;s<=this.len;s+=6){
   const p=this.nodes[s],key=Math.floor(p.x/32)*65536+Math.floor(p.z/32);
   let bin=this.cells.get(key);
   if(!bin)this.cells.set(key,bin=[]);
   bin.push(p);
  }
 }
 // Keep physical bridge, tunnel and quayside positions while reversing travel.
 quayBlock(s){return this.reverse?((this.reverseStart-s-200+this.len)%this.len)/200:s/200}
 returnLeg(){
  const L=this.len,origin=this.reverseStart=({6:1800,16:2000,9:3800,1:4000,0:600})[this.index]??0;
  const base=this.nodes;
  this.nodes=Array.from({length:L+1},(_,i)=>{
   const u=origin-i,p=base[(u+L)%L];
   return {x:p.x,z:p.z,a:p.a+Math.PI+this.winding*Math.floor(u/L),k:-p.k};
  });
  this.winding=-this.winding;
  let turns=[];
  for(let i=0;i<L;i++){
   const k=this.nodes[i].k;if(Math.abs(k)<.0018)continue;
   let c=turns[turns.length-1];
   if(!c||c.d*k<=0||i-c.end>28){c={s:i,d:0,end:i,peak:i};turns.push(c)}
   c.d+=k;c.end=i;if(Math.abs(k)>Math.abs(this.nodes[c.peak].k))c.peak=i;
  }
  this.cues=turns.filter(c=>Math.abs(c.d)>.23&&c.end>34).map(c=>({...c,s:Math.max(0,Math.min(c.peak-15,c.s+14))}));
 }
 // A disk around an object may intersect a non-local piece of the track.
 isClear(s,x,r=0){
  const p=this.point(s,x),f=Math.floor,R=r+this.width+1.4;
  for(let i=f((p.x-R)/32);i<=f((p.x+R)/32);i++)for(let j=f((p.z-R)/32);j<=f((p.z+R)/32);j++){
   const bin=this.cells.get(i*65536+j);
   if(bin)for(let q of bin)if((q.x-p.x)**2+(q.z-p.z)**2<R*R)return false;
  }
  return true;
 }
 circuit(){
  const path=this.spec.path,N=this.len/4,ang=(x,z)=>Math.atan2(x,-z);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  let corners=[],total=0;
  for(let i=2;i<path.length;i+=2){
   const dx=path[i]-path[i-2],dz=path[i+1]-path[i-1];
   total+=Math.hypot(dx,dz);
   corners.push([total,ang(dx,dz)]);
  }
  // Smooth angles, not positions, preserving direction through tight hairpins.
  let angles=[],j=0;
  for(let i=0;i<N;i++){
   while(corners[j][0]<(i+.5)*total/N&&j<corners.length-1)j++;
   const a=corners[j][1];
   angles.push(i?angles[i-1]+wrap(a-angles[i-1]):a);
  }
  const lap=Math.round((angles[N-1]-angles[0])/(2*Math.PI))*Math.PI*2;
  const sample=i=>angles[(i+N)%N]+lap*Math.floor(i/N);
  let heading=Array(N).fill(0),weights=[],sum=0;
  for(let d=-19;d<=19;d++){const w=Math.exp(-d*d/72);weights.push(w);sum+=w}
  let dx=0,dz=0;
  for(let i=0;i<N;i++){
   for(let d=-19;d<=19;d++)heading[i]+=weights[d+19]*sample(i+d)/sum;
   dx+=Math.sin(heading[i]);dz-=Math.cos(heading[i]);
  }
  dx/=N;dz/=N;
  const phi=ang(Math.sin(heading[0])-dx,-Math.cos(heading[0])-dz);
  const xx=[0],zz=[0],dist=[0];
  for(let i=0;i<N;i++){
   const x=Math.sin(heading[i])-dx,z=-Math.cos(heading[i])-dz;
   xx.push(xx[i]+x*Math.cos(phi)+z*Math.sin(phi));
   zz.push(zz[i]-x*Math.sin(phi)+z*Math.cos(phi));
   dist.push(dist[i]+Math.hypot(x,z));
  }
  const scale=this.len/dist[N];
  let pts=this.nodes;
  for(let s=0,i=0;s<this.len;s++){
   const d=s/scale;
   while(d>dist[i+1]&&i<N-1)i++;
   const f=(d-dist[i])/(dist[i+1]-dist[i]);
   pts.push({x:mix(xx[i],xx[i+1],f)*scale,z:mix(zz[i],zz[i+1],f)*scale});
  }
  const n=s=>pts[(s+this.len)%this.len];
  for(let s=0;s<this.len;s++){
   const a=ang(n(s+4).x-n(s-4).x,n(s+4).z-n(s-4).z);
   n(s).a=s?n(s-1).a+wrap(a-n(s-1).a):a;
  }
  this.winding=lap;
  for(let s=0;s<this.len;s++)n(s).k=wrap(n(s+6).a-n(s-6).a)/12;
  this.nodes.push({...pts[0],a:pts[0].a+lap});
  let cue=null;
  for(let i=0;i<this.len;i++){
   let k=n(i).k;
   if(Math.abs(k)<.0018)continue;
   if(!cue||cue.d*k<=0||i-cue.end>28){
    cue={s:i,d:0,end:i,peak:i};
    this.cues.push(cue);
   }
   cue.d+=k;cue.end=i;
   if(Math.abs(k)>Math.abs(n(cue.peak).k))cue.peak=i;
  }
  this.cues=this.cues.filter(c=>Math.abs(c.d)>.23&&c.end>34).map(c=>({...c,s:Math.max(0,Math.min(c.peak-15,c.s+14))}));
 }
 sprint(){
  let x=0,z=0,a=0,start=0;
  for(const [stop,target] of this.spec.turns){
   const d=target-a,n=stop-start;
   if(Math.abs(d)>.22)this.cues.push({s:start+Math.floor(.14*n),d,end:stop-8,peak:start+Math.floor(n/2)});
   for(let j=0;j<n;j++){
    const t=j/n,b=a+d*t*t*(3-2*t),k=d*6*t*(1-t)/n;
    this.nodes.push({x,z,a:b,k});x+=Math.sin(b);z-=Math.cos(b);
   }
   start=stop;a=target;
  }
  this.nodes.push({x,z,a:0,k:0});
 }
 at(s){
  let yaw=0;
  if(this.closed){
   if(s<0||s>=this.len){let n=Math.floor(s/this.len);s-=n*this.len;yaw=n*this.winding}
  }else{
   if(s<0)return {x:0,z:-s,a:0,k:0};
   if(s>=this.len){let end=this.nodes[this.len];return {x:end.x,z:end.z-s+this.len,a:0,k:0}}
  }
  let i=s|0,p=this.nodes[i],q=this.nodes[i+1],f=s-i;
  return {x:mix(p.x,q.x,f),z:mix(p.z,q.z,f),a:mix(p.a,q.a,f)+yaw,k:mix(p.k,q.k,f)};
 }
 point(s,l=0,y=0){
  const p=this.at(s);return {x:p.x+Math.cos(p.a)*l,y,z:p.z+Math.sin(p.a)*l,a:p.a};
 }
 zone(s){
  if(this.closed)s=((this.reverse?this.reverseStart-s:s)+this.len)%this.len;
  for(let start of this.spec.bridges)if(s>=start&&s<start+400)return 'bridge';
  for(let start of this.spec.tunnels)if(s>=start&&s<start+400)return 'tunnel';
  return 'city';
 }
}

// Sample the player's line every four metres. Distance-indexed timestamps
// support both replay at a given time and comparisons at a given location.
class PersonalGhost {
 constructor(best){
  this.trace=[0,0,0];this.best=best;this.cursor=0;this.rival=null;this.delta=0;
 }
 sample(run,t0,s0){
  let next=this.trace.length/3*4;
  if(run.s<next)return;
  const t=mix(t0,run.time,(next-s0)/(run.s-s0));
  this.trace.push(Math.round(t*1000),Math.round(run.x*100),Math.round(run.slip*1000));
 }
 replay(run){
  const data=this.best;
  if(!data)return;
  const ms=run.time*1000;
  let ib=Math.min(data.length-6,Math.floor(run.s/4)*3);
  this.delta=(ms-mix(data[ib],data[ib+3],run.s/4-ib/3))/1000;
  let i=this.cursor;
  while(i+3<data.length&&data[i+3]<ms)i+=3;
  this.cursor=i;
  if(i+3>=data.length){this.rival=null;return}
  const f=clamp((ms-data[i])/Math.max(1,data[i+3]-data[i]),0,1);
  this.rival={s:(i/3+f)*4,x:mix(data[i+1],data[i+4],f)*.01,slip:mix(data[i+2],data[i+5],f)*.001};
 }
}
class Race {
 constructor(road,tune,solo,diff,model=0,stage=-1){
  this.road=road;this.len=road.len;this.solo=solo;this.diff=diff;
  this.stage=stage;this.model=model;this.wallAt=-100;this.scrapeEnd=0;this.scrapeSide=0;
  const vehicle=globalThis.fleet?.[model]||{speed:287,acc:1,grip:1};
  const setup=tunes[tune];
  this.tune={...setup,speed:vehicle.speed+setup.speed-287,grip:vehicle.grip*setup.grip,acc:vehicle.acc*setup.acc};
  this.limit=road.width-1.4;
  const level=stage>=0?clamp(stage/18,0,1):[.12,.55,1][diff];
  // Match the class of the chosen car while keeping the set-up a player choice.
  const classOffset=(vehicle.speed-287)*.81+(vehicle.grip-1)*36+(vehicle.acc-1)*28;
  this.level=level;
  this.assist=solo?.88:stage>=0?.53+.47*Math.pow(level,.78)+.05*Math.max(0,1-stage*.25):mix(.7,1,level);
  this.cars=solo?[]:rivals.map((color,i)=>({
   i,color,s:9+Math.floor(i/2)*11,x:(i%2?3.5:-3.5)+(i===4?2.5:0),
   speed:0,vx:0,collide:0,
   top:(stage<0?mix(222,271,level):[224,228,231,235,238,241,246,250,255,258,261,266,268,273,275,265,277,267,277][stage])+i*5.8+classOffset*mix(.68,1,level),
   corner:mix(.37,stage>=0?.188:.22,level)-i*.014+Math.max(0,8.1-road.width)*.115,
   acc:mix(.182,.217,level)+.016*i,
  }));
  Object.assign(this,{time:0,s:0,speed:0,x:0,vx:0,steer:0,slip:0,drift:0,gear:1,rpm:.1,place:this.cars.length+1,boost:false,nitro:78,hit:0,shake:0,cool:0,boostWait:0,driftMeters:0,bestDrift:0,driftSum:0,max:0,finished:false,msg:'',msgT:0,passed:0,events:[],draft:0,draftMeters:0,perfectDrifts:0,cleanSlide:0,dirty:false,draftReady:true,boostMeters:0,cleanMeters:0,longestClean:0});
 }
 tell(text,seconds=.9){this.msg=text;this.msgT=seconds}
 // Resolve contact even while the impact sound and kick are on cooldown.
 separate(a,b){
  const width=2.08,length=4.68;
  const along=length-Math.abs(a.s-b.s),across=width-Math.abs(a.x-b.x);
  if(along<1e-6||across<1e-6)return false;
  const side=a.x>=b.x?1:-1;
  if(a===this&&b.collide<=0){
   a.vx=side*a.x>this.limit-.95?-side:side*8;
   b.vx=-side*7;
   if(a.s<b.s){a.speed=Math.min(a.speed*.95,b.speed+3);b.speed+=6}
   else b.speed*=.9;
   b.collide=.54;this.events.push('hit');this.shake=.105;this.dirty=true;
  }
  if(along<across){
   const rear=a.s<b.s?a:b,front=rear===a?b:a;
   rear.s=front.s-length;
   rear.speed=Math.min(rear.speed,front.speed);
  }else{
   // Give the player steering priority. At a rail, move the inside car instead.
   const edge=this.limit-.01;
   a.x=clamp(a.x+side*across*(a===this?.2:.5),-edge,edge);
   b.x=clamp(a.x-side*width,-edge,edge);
   a.x=b.x+side*width;
  }
  return true;
 }
 step(dt,input){
  if(this.finished)return;
  const car=this.tune,{gas,brake,hand,turn,nitro}=input;
  const t0=this.time,s0=this.s,eventStart=this.events.length;
  this.time+=dt;this.cool-=dt;this.msgT-=dt;this.boostWait-=dt;this.shake*=Math.exp(-dt*6);
  let v=this.speed/3.6;
  const k=this.road.at(this.s+4+v*.08).k,curvature=Math.abs(k);
  // Saturating lateral load. A 20m hairpin demands a lift or handbrake.
  const turnLoad=1-Math.exp(-curvature*87);
  this.steer=chase(this.steer,turn,turn?9.6:15,dt);
  const sliding=hand&&Math.abs(this.steer)>.17&&v>16;
  this.drift=chase(this.drift,sliding?1:0,sliding?7.8:5.7,dt);
  // Follow an opponent in the same lane. Pull out of their wake before impact.
  let wake=0;
  if(v>19)for(const bot of this.cars){
   let gap=bot.s-this.s;
   if(gap>4.55&&gap<41){
    let lateral=Math.abs(bot.x-this.x);
    wake=Math.max(wake,clamp((2.7-lateral)*.88,0,1)*clamp((41-gap)*.049,0,1));
   }
  }
  this.draft=chase(this.draft,wake,wake>.2?3.5:6,dt);
  this.draftMeters+=v*dt*this.draft;
  if(this.draft>.58&&this.draftReady){this.draftReady=false;this.tell('尾流充能  + N₂O',.78)}
  if(this.draft<.06)this.draftReady=true;
  const surge=nitro&&this.nitro>0&&this.boostWait<=0&&v>6&&!brake;
  if(surge&&!this.boost)this.events.push('nitro');
  this.boost=surge;
  if(surge)this.boostMeters+=v*dt;
  if(surge){
   this.nitro=Math.max(0,this.nitro-23*dt);
   if(!this.nitro)this.boostWait=1.45;
  }else this.nitro=Math.min(100,this.nitro+dt*(1.48+this.draft*14+this.drift*(4+19*turnLoad)*car.charge));
  if(this.drift>.34){
   if(!this.driftMeters){this.dirty=this.cool>0;this.cleanSlide=0}
   if(k*this.steer>.0025)this.cleanSlide+=v*dt;
   this.driftMeters+=v*dt;this.driftSum+=v*dt;this.bestDrift=Math.max(this.bestDrift,this.driftMeters);
  }else if(this.driftMeters>0){
   if(!this.dirty&&this.cleanSlide>15&&this.cleanSlide>this.driftMeters*.46&&this.cool<=0){
    this.perfectDrifts++;
    this.nitro=Math.min(100,this.nitro+14);
    if(gas&&!brake&&this.speed<car.speed)this.speed=Math.min(car.speed,this.speed+12);
    this.tell('完美漂移  + 14 N₂O',1.05);
    this.events.push('pass');
   }else if(this.driftMeters>12)this.tell('漂移  '+Math.floor(this.driftMeters)+' M');
   this.driftMeters=0;
  }
  let accel=brake?-122:surge?74:gas?(48-34*Math.pow(Math.min(this.speed/car.speed,1),1.55))*car.acc:-(9+v*.13);
  if(gas)accel+=this.draft*16;
  if(this.time<this.scrapeEnd){
   if(turn*this.scrapeSide<-.15){this.scrapeEnd=0;if(this.msg.startsWith('连续擦墙'))this.msgT=0}
   else accel-=Math.min(46,Math.max(0,this.speed-50));
  }
  if(hand)accel-=sliding?28:59;
  const cornerCap=(324-171*turnLoad)*Math.sqrt(car.grip)+this.drift*27;
  if(this.speed>cornerCap)accel-=turnLoad*(this.speed-cornerCap)*.91;
  if(!surge&&this.speed>car.speed)accel=Math.min(-36,accel);
  this.speed=clamp(this.speed+accel*dt,0,surge?car.speed+72:Math.max(this.speed,car.speed));
  v=this.speed/3.6;
  // The original open roads have much wider-radius bends than the circuits.
  const force=Math.sign(k)*turnLoad*v*v*.00325*this.assist*(this.road.closed?1:1.77)/car.grip*(1-this.drift*.59);
  const response=Math.min(1,v/14)*(6.55+.079*v)*Math.sqrt(car.grip);
  const steerVel=this.steer*response*(1+this.drift*.13);
  this.vx=chase(this.vx,steerVel-force,8.5-this.drift*3.1,dt);
  this.x+=this.vx*dt;
  this.slip=chase(this.slip,(this.steer*(.114+this.drift*.37)+clamp(k*4,-.10,.10))*Math.min(1,v/12),8,dt);
  if(Math.abs(this.x)>this.limit){
   let side=Math.sign(this.x);this.x=side*(this.limit-.01);
   if(this.cool<=0&&this.speed>8){
    this.events.push('hit');this.hit=side;this.cool=.42;this.shake=.19;this.dirty=true;
    // Consecutive barrier impacts scrub speed. Steering away releases the drag early.
    if(this.stage>=0&&this.duel==null&&this.time-this.wallAt<5){
     this.scrapeEnd=this.time+1.55;this.scrapeSide=side;
     this.tell(side===1?'连续擦墙  ◀ 向左修正':'连续擦墙  向右修正 ▶',.95);
     this.speed*=.63;
    }else this.speed*=.79;
    this.wallAt=this.time;this.nitro=Math.max(0,this.nitro-5);
   }
   this.vx=-side*Math.min(v,6);this.speed=Math.max(0,this.speed-65*dt);
  }
  this.s+=this.speed/3.6*dt*(1-Math.abs(this.slip)*.10);
  this.max=Math.max(this.max,this.speed);
  const ranges=[0,58,104,154,205,255,305,440];
  let gear=this.gear;
  if(this.speed>ranges[gear]&&gear<7)gear++;
  if(gear>1&&this.speed<ranges[gear-1]-8)gear--;
  if(gear>this.gear)this.events.push('shift');
  this.gear=gear;this.rpm=clamp(gear===1?.13+this.speed*.014:.58+.4*(this.speed-ranges[gear-1])/(ranges[gear]-ranges[gear-1]),.12,1);
  for(let bot of this.cars){
   const i=bot.i,delta=bot.s-this.s,corner=this.road.at(bot.s+23).k;
   const ahead=Math.max(Math.abs(corner),Math.abs(this.road.at(bot.s+62).k)*.74);
   const target=bot.top*(1-bot.corner*(1-Math.exp(-ahead*78)))+6*Math.sin(this.time*.61+i)+clamp(-delta*.09,-20,35);
   bot.speed=chase(bot.speed,target,bot.speed<target?bot.acc:1.35,dt);
   const bend=clamp(corner*170,-3.5,3.5);
   let lane=Math.sin(bot.s*.009+i*3.89)*2.65+(i%2?3.3:-3.3)+bend;
   for(let other of this.cars){
    if(other===bot)continue;
    let dist=other.s-bot.s;
    if(dist>0&&dist<11&&Math.abs(other.x-bot.x)<2.3){
      lane=other.x+(bot.x>other.x?3:-3);
      if(dist<5)bot.speed=Math.min(bot.speed,other.speed*.98);
    }
   }
   if(delta<0&&delta>-21&&Math.abs(bot.x-this.x)<2.5)lane=this.x+(this.x>0?-3.6:3.6);
   bot.vx=chase(bot.vx,clamp((clamp(lane,-this.limit+.3,this.limit-.3)-bot.x)*1.8,-5,5),4,dt);
   bot.x=clamp(bot.x+bot.vx*dt,-this.limit+.02,this.limit-.02);
   bot.s+=bot.speed/3.6*dt;bot.collide-=dt;
  }
  // A second contact can push a car into its neighbour in a tight pack.
  for(let pass=0;pass<24;pass++){
   let touched=false;
   for(let i=0;i<this.cars.length;i++){
    for(let j=i+1;j<this.cars.length;j++){
     if(this.separate(this.cars[i],this.cars[j]))touched=true;
    }
   }
   for(const bot of this.cars)if(this.separate(this,bot))touched=true;
   if(!touched)break;
  }
  let rank=1+this.cars.filter(bot=>bot.s>this.s).length;
  if(rank<this.place){
   this.events.push('pass');this.passed++;
   this.nitro=Math.min(100,this.nitro+9);
   this.tell(rank===1?'领跑  /  LEAD':'超车  + 9 N₂O');
  }
  this.place=rank;
  this.cleanMeters=this.events.includes('hit',eventStart)?0:this.cleanMeters+Math.max(0,this.s-s0);
  this.longestClean=Math.max(this.cleanMeters,this.longestClean);
  if(this.s>=this.len){this.time=t0+dt*(this.len-s0)/Math.max(.0001,this.s-s0);this.s=this.len;this.finished=true}
  if(this.ghost)this.ghost.sample(this,t0,s0);
 }
}

