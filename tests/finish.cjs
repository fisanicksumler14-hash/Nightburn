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
const base=false,tag='2.0.1';await goto('../game/夜燃 · 巅峰之路.html');
await page.setViewportSize({width:720,height:400});
const narrow=await page.evaluate(()=>[cfg.auto,input().gas]);
await page.setViewportSize({width:1440,height:810});
await page.evaluate(()=>{cfg.stars.fill(3);cfg.stage=18;cfg.track=18;prepare()});await page.waitForFunction(()=>state==='race'&&!updating);
await page.evaluate(()=>{countDown=0;run.s=run.len-.08;run.time=260;run.speed=280});
await page.waitForFunction(()=>modal==='finish');await page.click('[data-act=tour]');await page.keyboard.press('Escape');
const end=await page.evaluate(()=>[state,modal,document.body.dataset.page]);
console.log(tag,'narrow, finish',narrow,end);
if(!base){assert(!narrow[1]);assert.deepEqual(end,['home','','home']);await page.click('#play');await page.waitForFunction(()=>modal==='tour');await page.keyboard.press('Escape')}
assert(!errors.length);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
