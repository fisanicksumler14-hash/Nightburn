const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try {
  for(const mobile of [false,true]){
   const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1440,height:810},hasTouch:mobile,isMobile:mobile});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request')});
   await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
   assert.equal(await page.locator('h1').count(),1);
   await page.locator('.actions a').first().click();
   await page.waitForFunction(()=>typeof cfg!=='undefined'&&state==='home');
   assert.equal(await page.evaluate(()=>coarse.matches),mobile);
   assert.equal(await page.evaluate(()=>cfg.auto),+mobile);
   await page.locator('#play').click();await page.locator('[data-act="tourGo"]').click();
   await page.waitForFunction(()=>state==='race'&&!updating&&countDown<=0);
   if(!mobile)await page.keyboard.down('w');
   await page.waitForFunction(()=>run.s>14);
   if(!mobile)await page.keyboard.up('w');
   assert(await page.evaluate(()=>world.renderer.getContext().getError()===0));
   if(mobile){
    const rect=await page.locator('[data-key="ArrowLeft"]').boundingBox();assert(rect.width>40&&rect.height>40);
    await page.locator('#stop').tap();
   }else await page.keyboard.press('Escape');
   await page.waitForFunction(()=>paused&&modal==='pause');
   await page.locator('[data-act="home"]').click();await page.locator('#prefs').click();
   await page.locator('[data-set="auto"][data-id="0"]').click();
   assert.equal(await page.evaluate(()=>input(null).gas),false);
   if(mobile)assert(await page.locator('[data-key="ArrowUp"]').evaluate(e=>!e.hidden));
   assert.deepEqual(errors,[]);console.log('PASS standalone HTML',mobile?'touch':'desktop');
   await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
