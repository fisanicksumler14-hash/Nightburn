'use strict';
// node touch-recovery.cjs [path-to-index.html] [landscape-width] [height]
// Run this against the APK's web assets in a temporary Chromium profile.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_PATH ||
  'playwright');
const entry = path.resolve(process.argv[2] || path.join(__dirname,'www/index.html'));
const dir = path.dirname(entry);
const viewport = {width:Number(process.argv[3]||844),height:Number(process.argv[4]||390)};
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
    const cdp = await context.newCDPSession(page);
    page.setDefaultTimeout(18000);
    page.on('pageerror', e=>errors.push(String(e.stack || e).slice(0,450)));
    page.on('console', m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
    const tap = async sel=>{
      await page.locator(sel).tap();
      await page.waitForTimeout(220);
    };
    const shot = name=>page.screenshot({path:path.join(__dirname,prefix+name+'.jpg'),quality:91});
    const holds = async (keys,turn)=>{
      const points=await page.evaluate(names=>names.map((name,i)=>{
        const b=document.querySelector('[data-key="'+name+'"]'), rect=b.getBoundingClientRect();
        const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
        if(!b.contains(document.elementFromPoint(x,y))||rect.width<40||rect.height<40)
          throw Error(name+' clipped, covered or too small '+JSON.stringify(rect));
        return {id:i+1,x,y};
      }),keys);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
      try{
        await page.waitForFunction(ns=>ns.every(k=>touchKeys.has(k)),keys,{timeout:3200});
        const t=await page.evaluate(()=>run.time);
        await page.waitForFunction(start=>run.time>start+.14,t);
        const p=await page.evaluate(()=>({input:input(null),speed:run.speed,steer:run.steer,s:run.s,x:run.x}));
        assert.equal(p.input.turn,turn);
        assert.equal(p.input.hand,keys.includes('Space'));
        assert.equal(p.input.nitro,keys.includes('ShiftLeft'));
        assert.equal(p.input.brake,keys.includes('ArrowDown'));
        assert.equal(p.input.gas,!p.input.brake);
        console.log('Held',keys.join(' + '),JSON.stringify(p));
      }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
      await page.waitForFunction(()=>touchKeys.size===0 && !document.querySelector('#touch .held'),undefined,{timeout:3000});
    };

    try{
      await page.goto(base+'index.html');
      await expectReady(page);
      assert(await page.evaluate(()=>coarse.matches && navigator.maxTouchPoints>0));
      await tap('#play');await tap('[data-act=tourGo]'); await page.waitForFunction(()=>state==='race'&&!updating&&countDown<2);
      const points=await page.evaluate(()=>['ArrowLeft','ShiftLeft','ArrowRight'].map((k,i)=>{let b=document.querySelector('[data-key='+k+']').getBoundingClientRect();return {id:i===1?2:1,x:b.x+b.width/2,y:b.y+b.height/2}}));
      let read=async (type,touchPoints)=>{await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});await page.waitForTimeout(110);return page.evaluate(()=>[...touchKeys].sort().join('/'))};
      const [l,n,r]=points;
      const seq=[await read('touchStart',[l,n]),await read('touchMove',[{id:1,x:280,y:130},n]),await read('touchMove',[r,n]),await read('touchCancel',[])];
      console.log('multi',seq);
      assert.deepEqual(seq,['ArrowLeft/ShiftLeft','ShiftLeft','ArrowRight/ShiftLeft','']);
      await tap('#stop');await tap('[data-act=photo]');await page.waitForFunction(()=>takingPhoto());
      await page.evaluate(()=>{const gl=world.renderer.getContext();gl.getExtension('WEBGL_lose_context').loseContext()});
      await page.waitForFunction(()=>modal==='error');
      await page.evaluate(()=>NightburnHost.back()).catch(()=>{});await page.waitForTimeout(560);
      console.log('lost in photo + back',await page.evaluate(()=>[state,modal,takingPhoto(),updating]));
      await expectReady(page);assert.deepEqual(errors,[]);
    }catch(e){
      console.error('Problems:',errors.slice(0,6));
      console.error('State:', await page.evaluate(()=>({page:document.body?.dataset.page,overlay:document.querySelector('#headline')?.innerText})).catch(()=>null));
      await shot('failure').catch(()=>{});
      throw e;
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
