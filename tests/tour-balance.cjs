const fs=require('node:fs');process.chdir(__dirname);
global.window=global;
const spin=name=>fs.readFileSync('../game/'+name+'.js','utf8');
const {Road,Race,clamp,targets}=Function(spin('tracks')+';\n'+spin('sim')+';'+spin('tour').split('function starsHTML')[0]+';const fmt=String;return {Road,Race,clamp,targets}')();
require('../game/fleet.js');
const roads=routes.map((s,i)=>new Road(i));
const order=[7,10,4,17,16,13,12,9,11,14,3,8,2,15,1,6,5,0,18];
function run(idx,stage=0,mode=0,diff=1,model=0,tune=0,solo=false){
 const road=roads[idx],r=new Race(road,tune,solo,diff,model,stage);
 let dt=1/120,turn=0,timer=0,hand=false,nitro=false,prev=0,maxHit=0,last=0,wall=0,big=0,ov=0;
 while(!r.finished&&r.time<600){
  let v=r.speed/3.6;
  const force=ds=>{
   const k=road.at(r.s+ds+4+v*.08).k;
   return Math.sign(k)*(1-Math.exp(-Math.abs(k)*87))*v*v*.00325/r.tune.grip;
  }
  const steer=(x,k)=>Math.abs(x)>k?Math.sign(x):0;
  if(timer<=0){
   timer+=mode===1?.25:mode===2?.18:.09;
   const feel=force(v*.22),ahead=force(v*.6),future=force(v);
   if(mode===1)turn=steer(-r.x,2);if(mode===9){turn=steer(-r.x,3.9);timer+=.35}
   if(mode===2){
    turn=steer(-r.x-r.vx*.28+feel*.32,1.7);nitro=Math.abs(ahead)<5;
   }
   if(mode>=3){
    const center=Math.sign(future)*Math.min(1.8,Math.abs(future)*.13);
    hand=Math.abs(feel)>9.4||Math.abs(ahead)>11&&Math.abs(feel)>5;
    const pred=.75*feel+.25*ahead;
    const wanted=(center-r.x)*2-r.vx*.57+pred*(1-.57*r.drift);
    turn=steer(wanted,hand?.4:3);
    nitro=!hand&&Math.abs(ahead)<5&&Math.abs(future)<10;
   }
   if(mode===5){
    const p=Math.min(2,Math.abs(future)*.13)*Math.sign(future);
    const req=targets(stage,r)[2][1],need=[0,0,1,0,0,0,0,0,0,1,0,0,0,0,1,0,0,0,0][stage];
    const early=need===1&&!req;
    const target=early?(r.cars.filter(c=>c.s-r.s>3.6&&c.s-r.s<60).sort((a,b)=>Math.abs(a.x-r.x)+.25*a.s-Math.abs(b.x-r.x)-.25*b.s)[0]?.x??p):p;
    hand=(Math.abs(feel)>9.4||Math.abs(ahead)>11&&Math.abs(feel)>5)||(!early&&!req&&[3,6,8,13,15,16,18].includes(stage)&&Math.abs(feel)>5&&!r.msgT);
    const pred=.75*feel+.25*ahead;
    const wanted=(target-r.x)*2-r.vx*.57+pred*(1-.57*r.drift);
    turn=steer(wanted,hand?.4:3);
    nitro=!early&&!hand&&Math.abs(ahead)<5&&Math.abs(future)<10;
   }
   if(mode===4){turn=1;hand=false;nitro=true}
  }
  timer-=dt;
  r.step(dt,{gas:true,turn,hand,brake:false,nitro});
  if(r.hit)wall++;
  if(r.events.includes('hit'))big++;
  r.hit=0;r.events.length=0;
  for(let b of r.cars){
   if(Math.abs(b.x-r.x)<1.99&&Math.abs(b.s-r.s)<4.56)ov++;
   if(Math.abs(b.x)>r.limit+.01)throw Error('lane bot');
  }
  if(Math.abs(r.x)>r.limit+.01)throw Error('lane hero '+r.x);
 }
 if(!r.finished)throw Error('unfinished '+idx+' '+mode);
 return {stars:targets(stage,r).map(v=>v[1]?1:0).join(''),draft:Math.round(r.draftMeters),drift:Math.round(r.driftSum),time:+r.time.toFixed(1),pos:r.place,wall,big,ov,perf:r.perfectDrifts,top:Math.round(r.max),lead:+((r.s-Math.max(...r.cars.map(b=>b.s)))/r.len*100).toFixed(1)};
}
const assert=require('node:assert/strict');
for(let n=0;n<19;n++){
 const id=order[n],r=run(id,n,5,1,1);
 console.log(n+1,routes[id].name,r.stars,r.time,r.pos);
 assert.equal(r.stars,'111');assert.equal(r.ov,0);
}
for(let n=0;n<4;n++){
 let results=[];
 for(let m of [0,9]){
   let pass=0;
   for(let t=0;t<3;t++)for(let i=0;i<fleet.length;i++)if(run(order[n],n,m,1,i,t).pos<=4)pass++;
   results.push(pass);
 }
 console.log('Stage',n+1,'no steering / coarse correction',results,'out of',fleet.length*3);
 assert.deepEqual(results,[0,132]);
}
