'use strict';
// node upgrade.cjs [old-index.html] [new-index.html]
// Run this against the APK's web assets in a temporary Chromium profile.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_PATH ||
  'playwright');
let entry = path.resolve(process.argv[2] || path.join(__dirname,'www/index.html'));
let dir = path.dirname(entry);
const viewport={width:844,height:390};
const base = 'https://appassets.androidplatform.net/www/';
const prefix = 'mobile-' + viewport.width + '-';
const errors = [];
const files = new Set();
const expectReady = async page => {
  await page.waitForFunction(()=>typeof state!=='undefined' && state==='home' && !modal);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  await page.waitForTimeout(420);
};

async function main(){
  assert(fs.existsSync(entry),'Missing HTML at '+entry);
  const browser = await chromium.launch({
    executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true, args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']
  });
  try {
    const context = await browser.newContext({
      viewport, screen:viewport, deviceScaleFactor:2, hasTouch:true, isMobile:true,
      locale:'zh-CN', serviceWorkers:'block',
      userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/132.0.0.0 Mobile Safari/537.36'
    });
    // Serve the local package at an appassets origin, without a network server.
    await context.route('**/*', async route => {
      const u = new URL(route.request().url());
      const relative = decodeURIComponent(u.pathname.slice(5));
      const file = path.resolve(dir,relative==='index.html'?path.basename(entry):relative);
      if (u.href.startsWith(base) && file.startsWith(dir + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()){
        files.add(relative);
        return route.fulfill({path:file,headers:{"Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; base-uri 'none'; object-src 'none'; frame-src 'none'; form-action 'none'","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
      }
      if(u.href==='https://appassets.androidplatform.net/favicon.ico')return route.fulfill({status:204});
      errors.push('Disallowed or missing resource '+u.href.slice(0,260));
      await route.abort();
    });
    const page = await context.newPage();
    
    page.setDefaultTimeout(18000);
    page.on('pageerror', e=>errors.push(String(e.stack || e).slice(0,450)));
    page.on('console', m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
    const tap = async sel=>{
      await page.locator(sel).tap();
      await page.waitForTimeout(220);
    };
    const shot = name=>page.screenshot({path:path.join(__dirname,prefix+name+'.jpg'),quality:91});
    try{
      await page.goto(base+'index.html');
      await expectReady(page);
      assert(await page.evaluate(()=>coarse.matches && navigator.maxTouchPoints>0));
      await tap('#play');await tap('[data-act=tourGo]');await page.waitForFunction(()=>state==='race'&&!updating);
      await page.evaluate(()=>{run.time=36;run.s=run.len-.05;run.longestClean=301;run.speed=260;countDown=0});
      await page.waitForFunction(()=>modal==='finish');
      await tap('[data-act=home]');await tap('#prefs');await tap('[data-set=auto][data-id="0"]');await tap('#dismiss');
      const saved=()=>page.evaluate(()=>[cfg.auto,cfg.model,starTotal(),cfg.wins,nextStage(),JSON.stringify(cfg.records)]);
      const old=await saved();assert.equal(old[2],3);
      entry=path.resolve(process.argv[3]);dir=path.dirname(entry);
      await page.reload();await expectReady(page);
      assert((await page.title()).includes('2.0.1'));
      const fresh=await saved();assert.deepEqual(fresh,old);
      await tap('#play');await tap('[data-act=tourGo]');await page.waitForFunction(()=>state==='race'&&!updating);
      assert(await page.evaluate(()=>cfg.stage===1&&!input(null).gas));
      console.log('PASS simulated upgrade',fresh);assert.deepEqual(errors,[]);
    }catch(e){
      console.error('Problems:',errors.slice(0,6));
      console.error('State:', await page.evaluate(()=>({page:document.body?.dataset.page,overlay:document.querySelector('#headline')?.innerText})).catch(()=>null));
      await shot('failure').catch(()=>{});
      throw e;
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
