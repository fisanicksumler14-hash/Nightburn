const {chromium}=require(process.env.PLAYWRIGHT_PATH || 'playwright');
const path=require('path'),fs=require('fs');
const {pathToFileURL}=require('url');
(async()=>{let browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
const page=await browser.newPage({viewport:{width:1440,height:810}});
page.on('pageerror',e=>console.error('EXCEPTION',e.message,e.stack));page.on('console',msg=>{if(msg.type()!=='debug')console.log(msg.text().slice(0,3000))});
const goto=async f=>page.goto(pathToFileURL(path.resolve(__dirname,f)).href);
const shot=async name=>page.screenshot({path:path.join(__dirname,name+'.jpg'),quality:94});

const assert=require('node:assert'),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});
page.setDefaultTimeout(7000);
await goto(process.argv[2]?path.resolve(process.argv[2]):'../game/夜燃 · 巅峰之路.html');
await page.evaluate(()=>{theme('race');window.w0=new NightWorld($('game'));$('hud').hidden=true});
let res=await page.evaluate(async()=>{
 const w=w0,rr=w.renderer,gl=rr.getContext(),results=[];
 rr.info.autoReset=false;
 let builds=0,costs=[],create=w.createSection.bind(w);
 w.createSection=(road,b)=>{let t=performance.now();let g=create(road,b);let cost=performance.now()-t;builds++;costs.push(cost);return g};
 const median=a=>p(a,.5),p=(a,n)=>+a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*n)].toFixed(2);
 const raf=()=>new Promise(requestAnimationFrame);
 for(let [q,city] of [[0,6],[0,1],[0,4],[1,1],[2,11]]){
  let rd=new Road(city),r=new Race(rd,0,false,1,1);
  w.resize(q);w.setup(rd,fleet[1].paint,1);
  let times=[],cpu=[],slow=[],calls=[],tris=[],last=performance.now();
  for(let k=-12;k<180;k++){
   await raf();let now=performance.now();if(k>0)times.push(now-last);last=now;
   r.s=178+k*1.3;r.speed=273;r.time=Math.max(0,k/60);
   r.cars.forEach((bot,l)=>{bot.s=r.s+13+l*11;bot.speed=219});
   let before=builds;
   rr.info.reset();
   w.draw(1/60,r,0,false,false,true,false);
   let dt=performance.now()-now;
   if(k>=0){cpu.push(dt);calls.push(rr.info.render.calls);tris.push(rr.info.render.triangles);if(builds>before)slow.push(Math.round(dt*10)/10)}
  }
  results.push({city,q,fps:Math.round(times.length*1000/times.reduce((s,t)=>s+t)),p95:p(times,.95),max:p(times,1),p99:p(times,.99),cpu:median(cpu),pCPU:p(cpu,.99),mCPU:p(cpu,1),build:slow,calls:median(calls),tri:median(tris),avgT:Math.round(tris.reduce((s,t)=>s+t)/tris.length),peak:p(tris,1),avgC:Math.round(calls.reduce((s,t)=>s+t)/calls.length),peakC:p(calls,1),errs:gl.getError()});
 }
 return results
});console.log(JSON.stringify(res));assert(!errors.length)
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
