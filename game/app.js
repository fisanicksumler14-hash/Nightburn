'use strict';
const $=id=>document.getElementById(id);
const audio=new RaceAudio(), held=new Set(),touchKeys=new Set(), coarse=matchMedia('(pointer:coarse)');
const cfg={weather:0,beaten:Array(5).fill(false),paint:-1,tune:0,view:0,track:7,solo:0,career:true,stage:0,stars:Array(19).fill(0),model:1,paintBook:{},tuneBook:{},freeSolo:0,freeTrack:1,level:1,wins:0,quality:1,muted:false,music:true,records:{},auto:+coarse.matches};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('nightburn-apex-1')||'{}'))}catch{}
const persist=()=>{try{localStorage.setItem('nightburn-apex-1',JSON.stringify(cfg))}catch{}};
const recordKey=()=>cfg.track+'-'+(duel>=0?'ace':cfg.career?'tour':cfg.solo);
const best=()=>cfg.records[recordKey()];

const trialAward=t=>['金牌','银牌','铜牌'][goals[cfg.track].findIndex(limit=>t<=limit)]||'完赛';
function ghostTrace(){
 try{
  const trace=JSON.parse(localStorage.getItem('apex-ghost-'+cfg.track));
  if(Array.isArray(trace)&&trace.length===(track().len/4+1)*3&&Math.abs(trace[trace.length-3]-best()*1000)<1)return trace;
 }catch{}
 return null;
}
const pad=(n,k=2)=>String(n).padStart(k,'0');
const fmt=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t)%60)+'.'+pad(Math.floor(t*1000)%1000,3);
const icon=n=>'<svg><use href="#'+n+'"/></svg>';
const raceMode=()=>duel>=0?'车手对决':cfg.solo?'单人计时':'六车竞速';
const difficulty=['新秀','标准','极限'], cameras=['追尾','低机位','引擎盖'];
const track=()=>routes[cfg.track];
const row=(a,b)=>'<div class="row">'+a+'<span class="value">'+b+'</span></div>';
const opt=(key,items,active=cfg[key])=>'<div class="choices">'+items.map((x,i)=>'<button data-set="'+key+'" data-id="'+i+'" class="'+(i===Number(active)?'on':'')+'">'+x+'</button>').join('')+'</div>';
const action=(act,label,main=false)=>'<button class="'+(main?'cta':'plain')+'" data-act="'+act+'">'+label+(main?icon('forward'):'')+'</button>';
let state='home',modal='',world=null,road=null,run=null,countDown=0,accumulator=0,prev=0,drag=null,updating=false,paused=false,wasRecord=false;
let chosenModel=1,chosenPaint=-1,chosenTune=0,frame=0,prevCue='';
const theme=(page)=>document.body.dataset.page=page;
const throttleKey=document.querySelector('#touch [data-key="ArrowUp"]');
function sync(){
 throttleKey.hidden=!!cfg.auto;
 $('wins').textContent=pad(cfg.wins);
 $('trackName').textContent='第 '+pad(nextStage()+1)+' 关　'+routes[itinerary[nextStage()]].name;
 $('progressStars').textContent=starTotal()+' / 57';
 $('homeModel').textContent=fleet[cfg.model].make+' '+fleet[cfg.model].name;
 $('trackMeta').textContent=passedTotal()===19?'已通关':passedTotal()+' / 19 已通过';
 $('sound').innerHTML=icon(cfg.muted?'mute':'vol');
 $('trackMusic').classList.toggle('off',!cfg.music||cfg.muted);
 audio.setMuted(cfg.muted);audio.setMusic(cfg.music);
 persist();
}
function popup(type){
 modal=type;const el=$('sheet');
 let title='',sub='',html='';
 if(['tour','event','fleet'].includes(type)){screen(type);return}
 $('overlay').querySelector('article').className='';
 if(type==='duelInfo'){
  const j=stageChapter(browsed);
  title='车手对决';sub='RIVALS    /    '+pad(j+1);html=faceoffScreen(j);
 }else if(type==='prefs'){
  title='游戏设置';sub='SETTINGS';
  html=row('画面质量',opt('quality',['流畅','均衡','高清']))+row('城市天气',opt('weather',['随赛道','干地','雨天']))+row('驾驶视角',opt('view',cameras))
   +row('自动油门',opt('auto',['关闭','开启']))+row('游戏声音',opt('muted',['开启','关闭']))
   +row('电子配乐',opt('music',['关闭','开启']))+'<p>触屏驾驶默认自动加速。天气只影响画面和声音。设置和成绩保存在当前浏览器中。</p>'+action('back','完成',true);
 }else if(type==='controls'){
  title='驾驶指南';sub='DRIVING GUIDE';
  html=[['加速 / 刹车','W　S'],['左转 / 右转','A　D'],['漂移','空格 + 转向'],['氮气加速','长按 Shift'],['切换视角','C'],['摄影模式','V'],['暂停 / 继续','Esc'],['全屏 / 静音','F　M']].map(([a,b])=>row(a,b.split('　').map(x=>'<kbd>'+x+'</kbd>').join(''))).join('')
   +'<p>方向键也能驾驶。车速超过 58 km/h 后，入弯转向并按住空格漂移。出弯松开空格，按住 Shift 冲刺。贴近前车跟跑可利用尾流充氮。在弯中漂移并干净出弯能触发完美漂移，获得额外加速。</p><p>手柄支持左摇杆转向、RT 加速、LT 刹车、A 漂移、X 氮气。触屏可用自动油门，也可以按住油门键。</p>'+action('back','知道了',true);
 }else if(type==='pause'){
  title='比赛暂停';sub='PAUSED';
  html=row(track().name,raceMode()+'　'+fmt(run.time))+(cfg.career?objectiveHTML(cfg.stage,run):'')+action('resume','继续比赛',true)+action('photo','进入摄影模式　V')+action('restart','重新开始')+action('prefs','游戏设置')+action('controls','驾驶指南')+action('home','返回主菜单');
 }else if(type==='finish'){
  title=cfg.solo?'计时赛 · '+trialAward(run.time):run.place===1?'冠军冲线！':'第 '+run.place+' 名完赛';sub='FINISH　/　'+track().en;
  html='<div class="result-time">'+fmt(run.time)+(wasRecord?'<span>个人新纪录</span>':'')+'</div>'
   +row('个人最佳',fmt(best()))+(cfg.solo?row('金 / 银 / 铜牌目标',goals[cfg.track].join(' / ')+' 秒'):'')+row('最高车速',Math.round(run.max)+' KM/H')+row('累计漂移',Math.floor(run.driftSum)+' M')
   +row('最长漂移',Math.floor(run.bestDrift)+' M')+action('restart','再跑一次',true)+action('home','返回主菜单');
  if(cfg.career){
   const n=cfg.stage,c=stageChapter(n);
   title=!run.cleared?'挑战未通过':n===18?'世界冠军！':run.unlock?'章节完成！':'晋级成功！';
   sub='WORLD TOUR   /   '+pad(n+1)+'   ·   '+track().name;
   html='<div class="tourTime">'+fmt(run.time)+'　·　第 '+run.place+' 名 '+starsHTML(run.stageStars)+'</div>'+
   objectiveHTML(n,run)+(run.unlock?'<div class="reward">解锁车漆　'+chapters[c][5]+'</div>':'')+
   row('最高车速',Math.round(run.max)+' KM/H')+row('漂移 / 尾流',Math.floor(run.driftSum)+' m　/　'+Math.floor(run.draftMeters)+' m')+
   row('完美漂移',run.perfectDrifts+' 次')+
   (run.cleared?action(n<18?'next':'tour',n<18?'下一关　'+routes[itinerary[n+1]].name:'查看巡回战绩',true):action('restart','再次挑战',true))+
   (run.cleared?action('restart','重赛冲星'):action('visitTour','去车库调校'))+action('home','返回主菜单');
  }
  if(duel>=0){
   const a=aces[duel],won=run.place===1;
   title=won?'对决胜利！':'惜败于 '+a.driver;sub=a.call+'    /    '+track().en;
   html='<div class="result-time">'+fmt(run.time)+'</div>'+row('个人最佳',fmt(best()))+
    row('最高车速',Math.round(run.max)+' KM/H')+
    (won?'<div class="reward"><i class="prism" style="background:'+duochrome(a)+'"></i>'+(run.earned?'解锁变色车漆':'已获得')+'　'+a.award+'</div>':'')+
    (won?action('visitTour','去车库试色',true)+action('restart','再次对决'):action('restart','再次对决',true))+
    action('chapterBack','返回章节')+action('home','返回主菜单');
  }
 }else if(type==='error'){
  title='无法启动 3D 画面';sub='WEBGL';
  html='<p>请在支持 WebGL 的 Chrome 或 Edge 中开启图形加速，重启浏览器后重试。</p>'+action('home','返回',true);
 }
 $('dismiss').hidden=type==='finish';$('headline').textContent=title;$('caption').textContent=sub;el.innerHTML=html;
 $('overlay').hidden=false;
}
function close(){modal='';$('overlay').hidden=true}
function back(){
 if(lostGraphics){location.reload();return}
 if(takingPhoto()){leaveCamera();return}
 if(modal==='duelInfo'){popup('tour');return}
 if(modal==='finish'||modal==='error'){home();return}
 if(modal==='pause'){resume();return}
 if(paused){popup('pause');return}
 if(modal){close();return}
 if(state==='garage')exitShowroom();
 else if(state==='race')pause();
}
const fingers=new Map();
function clearKeys(){
 fingers.clear();
 held.clear();touchKeys.clear();
 document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));
}
function pause(){if(!lostGraphics&&state==='race'&&!paused){paused=true;clearKeys();popup('pause')}}
function resume(){close();paused=false;prev=performance.now();clearKeys()}
function home(){duel=-1;state='home';theme('home');paused=false;clearKeys();close();sync();drag=null;$('speedfx').style.opacity='0'}
function full(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 else document.documentElement.requestFullscreen?.().catch(()=>{});
}
function garageControls(){
 const f=fleet[chosenModel],t=tunes[chosenTune],colors=palette(chosenModel);
 $('paints').innerHTML=colors.map(([name,color],i)=>'<button aria-label="'+name+'" title="'+name+'" class="'+(chosenPaint===i-1?'on':'')+'" data-paint="'+(i-1)+'" style="background:'+(i>=12?duochrome(aces[i-12]):hexTint(color))+'"' + ((i>=12?!cfg.beaten[i-12]:i>6&&!awardOpen(i-7))?' disabled><span>◆</span>':'>')+'</button>').join('');
 $('paintName').textContent=colors[chosenPaint+1][0];
 $('make').textContent=f.make+'   /   '+f.country;
 $('model').textContent=f.name;
 $('model').style.fontSize=(f.name.length<7?3.65:f.name.length<11?2.92:2.2)+'em';
 $('family').textContent=f.family+'　·　'+f.voice+'　·　'+Math.round(f.speed+t.speed-287)+' KM/H';
 $('garageN').textContent=pad(chosenModel+1)+' / 44';
 $('tunes').innerHTML=tunes.map((t,i)=>'<button data-tune="'+i+'" class="'+(i===chosenTune?'on':'')+'">'+t.name+'</button>').join('');
 $('perf').innerHTML=[clamp((f.speed+t.speed-287)/3.64,0,100),Math.min(100,Math.round(72*f.acc*t.acc)),Math.min(100,Math.round(f.grip*t.grip*68))].map((x,i)=>'<div class="row">'+['极速','加速','操控'][i]+'<i><b style="width:'+x+'%"></b></i></div>').join('');
 world.setHero(chosenModel,colors[chosenPaint+1][1],aces[chosenPaint-11]);
}
function prepare(garage=false){
 if(updating)return;
 updating=true;paused=false;clearKeys();close();$('loading').hidden=false;
 const venue=garage?(returnPanel==='event'?freeID:returnPanel==='tour'?itinerary[browsed]:cfg.track):cfg.track;
 $('loading').querySelector('span').textContent=garage?'正在进入车库':track().name+'　/　'+track().en;
 $('venue').textContent=track().name;
 $('challenge').textContent=!garage&&duel>=0?'逆向对决　'+aces[duel].driver:cfg.career?'第 '+pad(cfg.stage+1)+' 关　'+targets(cfg.stage)[0][0]:raceMode();
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  try{
   if(!world)world=new NightWorld($('game'));
   const reverse=!garage&&duel>=0;
   if(!road||road.index!==venue||road.reverse!==reverse)road=new Road(venue,reverse);
   world.resize(cfg.quality);world.setup(road,paintColor(cfg.model,cfg.paint),cfg.model,garage?null:aces[duel],aces[cfg.paint-11]);
   run=new Race(road,cfg.tune,cfg.solo,cfg.level,cfg.model,cfg.career?cfg.stage:duel>=0?[2,6,10,14,17][duel]:-1);
   if(!garage&&duel>=0)matchAce(run,duel);
   if(cfg.solo&&!garage)run.ghost=new PersonalGhost(ghostTrace());
   state=garage?'garage':'race';theme(state);
   if(garage){
    chosenModel=cfg.model;chosenPaint=cfg.paint;chosenTune=cfg.tune;garageControls();
   }else{
    countDown=3.0;prevCue='';accumulator=0;
    $('placeLabel').textContent=cfg.solo?(run.ghost.best?'影子车时差':'金牌目标'):'当前排名';
    $('rank').classList.toggle('solo',!!cfg.solo);
    $('personal').textContent='PB  '+(best()?fmt(best()):'--:--.---');
    hud();
   }
   world.draw(0,run,cfg.view,garage,false,false,false,false,garage?0:1);
   prev=performance.now();
  }catch(e){console.error(e);home();popup('error')}
  updating=false;$('loading').hidden=true;
 }));
}
function finish(){
 state='finish';audio.sfx('finish');
 if(cfg.career)finishStage();
 if(duel>=0&&run.place===1){run.earned=!cfg.beaten[duel];cfg.beaten[duel]=true}
 if(run.place===1&&!cfg.solo)cfg.wins++;
 wasRecord=!best()||run.time<best();if(wasRecord)cfg.records[recordKey()]=run.time;
 if(wasRecord&&cfg.solo){
  try{localStorage.setItem('apex-ghost-'+cfg.track,JSON.stringify(run.ghost.trace))}catch{}
 }
 persist();clearKeys();$('speedfx').style.opacity='0';popup('finish');
}
function perform(act){
 switch(act){
  case 'duelInfo':popup('duelInfo');break;
  case 'chapterBack':home();popup('tour');break;
  case 'duelGo':challengeAce();break;
  case 'photo':openCamera();break;
  case 'saveStill':downloadStill();break;
  case 'exitStill':leaveCamera();break;
  case 'play':case 'tour':if(state==='finish')home();browsed=nextStage();popup('tour');break;
  case 'event':freeID=cfg.freeTrack;region='全部';popup('event');break;
  case 'tourGo':startTour(browsed);break;
  case 'next':startTour(Math.min(18,cfg.stage+1));break;
  case 'freeGo':cfg.freeTrack=freeID;startFree();break;
  case 'visit':returnPanel=modal;prepare(true);break;
  case 'visitTour':returnPanel='tour';if(duel<0)browsed=cfg.stage;prepare(true);break;
  case 'catalog':carClass='全部';popup('fleet');break;
  case 'prevCar':selectCar(chosenModel-1);break;
  case 'nextCar':selectCar(chosenModel+1);break;
  case 'restart':prepare();break;
  case 'home':home();break;
  case 'resume':resume();break;
  case 'back':back();break;
  case 'custom':returnPanel='';prepare(true);break;
  case 'saveGarage':cfg.model=chosenModel;cfg.paint=cfg.paintBook[chosenModel]=chosenPaint;cfg.tune=cfg.tuneBook[chosenModel]=chosenTune;exitShowroom();break;
  case 'expand':full();break;
  case 'sound':cfg.muted=!cfg.muted;sync();break;
  case 'trackMusic':if(cfg.muted){cfg.muted=false;cfg.music=true}else cfg.music=!cfg.music;sync();break;
  case 'stop':pause();break;
  case 'prefs':case 'controls':popup(act);break;
 }
}
document.addEventListener('click',e=>{
 if(updating)return;
 const b=e.target.closest('button');
 if(!b){if(e.target===$('overlay')&&modal!=='finish')back();return}
 const d=b.dataset;
 if(d.key)return;
 audio.start();audio.sfx('click');b.blur();
 if(browse(d))return;
 if(d.set){
  if(modal==='event')saveTop=document.querySelector('.routeList').scrollTop;
  const key=d.set;cfg[key]=['muted','music'].includes(key)?!!Number(d.id):Number(d.id);
  if(key==='quality'&&world)world.resize(cfg.quality);
  if(key==='weather'&&world)world.weather=cfg.weather;
  sync();popup(modal);return;
 }
 if('paint' in d||'tune' in d){if('paint' in d)chosenPaint=+d.paint;else chosenTune=+d.tune;garageControls();return}
 perform(d.act||d.screen||(b.hasAttribute('data-back')?'back':b.id));
});
document.addEventListener('pointerover',e=>{
 if(e.target.closest('button')&&!e.target.closest('[data-key]')&&!e.target.closest('button').contains(e.relatedTarget))audio.sfx('hover');
});
$('garage').addEventListener('pointerdown',e=>{
 if(e.target.closest('button,.inner'))return;
 drag={x:e.clientX,a:world.angle};$('garage').setPointerCapture(e.pointerId);
});
$('garage').addEventListener('pointermove',e=>{if(drag)world.angle=drag.a-(e.clientX-drag.x)*.011});
$('garage').addEventListener('lostpointercapture',()=>{drag=null});
{
  // Capture each finger separately. Keep pressure across the small gaps between
  // buttons and allow sliding from left to right or drifting into a nitro boost.

  function press(id, next) {
    const previous = fingers.get(id);
    if (previous === next) return;
    if (next !== undefined) fingers.set(id, next);
    else fingers.delete(id);
    if (previous && ![...fingers.values()].includes(previous)) {
      previous.classList.remove('held');
      touchKeys.delete(previous.dataset.key);
    }
    if (next) {
      next.classList.add('held');
      touchKeys.add(next.dataset.key);
    }
  }
  for (const button of $('touch').querySelectorAll('[data-key]')) {
    button.onpointerdown = e => {
      if (state !== 'race' || paused || updating) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      press(e.pointerId, button);
    };
    button.onpointermove = e => {
      if (!fingers.has(e.pointerId)) return;
      const next = document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-key]');
      if (next && next.parentElement === button.parentElement) press(e.pointerId, next);
      else {
        // Release one finger outside the cluster. Keep capture for sliding back.
        const r = button.parentElement.getBoundingClientRect();
        if (e.clientX<r.left-10 || e.clientX>r.right+10 || e.clientY<r.top-10 || e.clientY>r.bottom+10)
          press(e.pointerId, null);
      }
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture =
      e => press(e.pointerId, undefined);
  }

}
addEventListener('keydown',e=>{
 if(lostGraphics){if(e.code==='Escape'||e.code==='Enter')location.reload();return}
 if(updating||e.ctrlKey||e.metaKey||e.altKey)return;
 let k=e.code;
 if(takingPhoto()){
  if(k==='KeyV'||k==='Escape'||k==='KeyP'){if(!e.repeat)leaveCamera();return}
  if(['INPUT','SELECT','BUTTON'].includes(document.activeElement.tagName))return;
  if(k==='Enter'){downloadStill();return}
  if(k.startsWith('Arrow')){e.preventDefault();orbitCamera(k==='ArrowRight'?.066:k==='ArrowLeft'?-.066:0,k==='ArrowUp'?.12:k==='ArrowDown'?-.12:0)}
  return;
 }
 if(k==='KeyV'&&!e.repeat&&state==='race'&&(!modal||modal==='pause')){openCamera();return}
 if(k==='Enter'&&document.activeElement.tagName==='BUTTON')return;
 if(k==='Space'&&document.activeElement.tagName==='BUTTON')return;
 if(k==='Space'||k.startsWith('Arrow')||k==='Enter')e.preventDefault();
 if(e.repeat)return;
 audio.start();
 if(k==='KeyF')return full();
 if(k==='KeyM'){perform('sound');if(modal==='prefs')popup('prefs');return}
 if(k==='Escape'||k==='KeyP')return back();
 if(state==='garage'&&!modal&&k.startsWith('Arrow')){
  if(k==='ArrowLeft'||k==='ArrowRight')selectCar(chosenModel+(k==='ArrowRight'?1:-1));return;
 }
 if(k==='Enter'){
  audio.sfx('click');
  if(modal==='finish')perform(cfg.career&&run.cleared?(cfg.stage<18?'next':'tour'):'restart');
  else if(modal==='duelInfo')challengeAce();
  else if(modal==='tour')startTour(browsed);
  else if(modal==='event')perform('freeGo');
  else if(modal)back();
  else if(state==='home')perform('tour');
  else if(state==='garage')perform('saveGarage');
  return;
 }
 if(modal)return;
 if(state==='race'){
  held.add(k);
  if(k==='KeyC'){cfg.view=(cfg.view+1)%3;persist();run.tell(cameras[cfg.view],.72)}
 }
});
addEventListener('keyup',e=>held.delete(e.code));
addEventListener('resize',()=>{
 if(!world||lostGraphics)return;
 world.resize(cfg.quality);
 if(paused||state==='finish')world.draw(0,run,cfg.view,false,false,false,false);
});
addEventListener('blur',()=>{clearKeys();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();clearKeys()}});
let padButtons=[];
function gamepad(){
 let g;
 try{g=navigator.getGamepads?.()[0]}catch{return}
 if(!g||takingPhoto())return;
 const buttons=g.buttons.map(b=>b.pressed),edge=i=>buttons[i]&&!padButtons[i];
 if(edge(9)){if(state==='home'&&!modal)startTour(nextStage());else if(modal==='tour')startTour(browsed);else if(modal==='event')perform('freeGo');else if(modal==='pause')resume();else if(modal==='finish')home();else pause()}
 if(edge(3)&&state==='race'&&!modal){cfg.view=(cfg.view+1)%3;persist()}
 padButtons=buttons;return g;
}
const down=(...codes)=>codes.some(k=>held.has(k)||touchKeys.has(k));
function input(g){
 const stick=g?.axes[0]||0;
 const pressed=i=>g?.buttons[i]?.pressed||false;
 let brake=down('ArrowDown','KeyS')||pressed(6);
 return {gas:!brake&&!!(cfg.auto||down('KeyW','ArrowUp')||pressed(7)),
 brake,turn: (Number(down('ArrowRight','KeyD')||pressed(15))-Number(down('ArrowLeft','KeyA')||pressed(14)))||(Math.abs(stick)>.12?stick:0),
 hand:down('Space')||pressed(0),nitro:down('ShiftLeft','ShiftRight','KeyN')||pressed(2)};
}
const ticks=[];
for(let i=0;i<62;i++){
 let a=(146+i*4.07)*Math.PI/180;
 const l=document.createElementNS('http://www.w3.org/2000/svg','path');
 l.setAttribute('d','M'+(120+Math.cos(a)*103)+' '+(120+Math.sin(a)*103)+'L'+(120+Math.cos(a)*(i%5?93:87))+' '+(120+Math.sin(a)*(i%5?93:87)));
 l.setAttribute('stroke-width',i%5?'4':'5');$('ticks').appendChild(l);ticks.push(l);
}
const radar=$('radar').getContext('2d');
function drawMap(){
 const ctx=radar,ref=road.at(run.s),cos=Math.cos(ref.a),sin=Math.sin(ref.a);
 function project(s,x=0){
  let p=road.point(s,x),dx=p.x-ref.x,dz=p.z-ref.z;
  return [200+(dx*cos+dz*sin)*1.33,285+(-dx*sin+dz*cos)*1.33];
 }
 ctx.clearRect(0,0,400,400);ctx.save();
 ctx.beginPath();ctx.arc(200,200,188,0,Math.PI*2);ctx.clip();
 ctx.fillStyle='rgba(1,9,19,.46)';ctx.fillRect(0,0,400,400);
 ctx.strokeStyle='#cfedff59';ctx.lineWidth=5;ctx.stroke();
 ctx.lineWidth=1;ctx.strokeStyle='#a8d9fb29';
 for(let i=0;i<9;i++){
  ctx.beginPath();ctx.moveTo(i*50,0);ctx.lineTo(i*50,400);ctx.moveTo(0,i*50);ctx.lineTo(400,i*50);ctx.stroke();
 }
 ctx.beginPath();
 for(let s=run.s-100;s<=Math.min(run.s+360,road.len);s+=3)ctx.lineTo(...project(s));
 ctx.lineWidth=38;ctx.strokeStyle='#9cc0d6bd';ctx.stroke();ctx.lineWidth=31;ctx.strokeStyle='#12293f';ctx.stroke();
 ctx.beginPath();ctx.moveTo(...project(run.s));for(let i=run.s+2;i<=Math.min(run.s+360,road.len);i+=3)ctx.lineTo(...project(i));
 ctx.lineWidth=4;ctx.strokeStyle='#53e7fc';ctx.stroke();
 for(let b of run.cars){
  ctx.beginPath();ctx.arc(...project(b.s,b.x),6.4,0,Math.PI*2);ctx.fillStyle='white';ctx.fill();
 }
 if(road.len-run.s<220){
  let [x,y]=project(road.len);
  ctx.fillStyle='#f95e24';ctx.fillRect(x-22,y-4,44,8);
 }
 const rival=run.ghost?.rival;
 if(rival){
  ctx.beginPath();ctx.arc(...project(rival.s,rival.x),8,0,Math.PI*2);ctx.fillStyle='#53f6ff';ctx.fill();
 }
 ctx.translate(...project(run.s,run.x));ctx.rotate(run.slip);
 ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(15,15);ctx.lineTo(0,9);ctx.lineTo(-15,15);ctx.closePath();
 ctx.fillStyle='#ff5113';ctx.strokeStyle='white';ctx.lineWidth=3;ctx.fill();ctx.stroke();ctx.restore();
}
function hud(){
 const f=run.s/run.len;
 const speed=Math.round(run.speed);
 const put=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v};
 const delta=run.ghost?.delta||0;
 const rank=cfg.solo?(run.ghost.best?(delta>=0?'+':'')+delta.toFixed(3)+' S':fmt(goals[cfg.track][0])):run.place+'<small> / '+(run.cars.length+1)+'</small>';
 $('rank').style.color=!cfg.solo||!run.ghost.best?'white':delta<=0?'#5dffcb':'#ff8a5d';
 if($('rank').innerHTML!==rank)$('rank').innerHTML=rank;
 put('speed',pad(speed,3));put('timer',fmt(run.time));put('gear',fleet[cfg.model].voice==='EV'?'D':run.gear);
 put('percent',Math.floor(f*100)+'%');put('distance',((run.len-run.s)/1000).toFixed(2)+' KM');
 $('meter').style.width=f*100+'%';$('tank').style.width=run.nitro+'%';
 $('speedfx').style.opacity=run.boost?1:0;
 const ceil=Math.round(run.rpm*ticks.length);
 ticks.forEach((line,i)=>{const c=i<ceil?(i>49?'#ff561c':'#f6fbff'):(i>49?'#ff581e66':'#f6fbff47');if(line.getAttribute('stroke')!==c)line.setAttribute('stroke',c)});
 let cue=road.cues.find(o=>o.end>run.s+10&&o.s<run.s+175),cueHtml='';
 if(cue&&countDown<=0)cueHtml='<b>'+(cue.d<0?'❮❮':'❯❯')+'</b> '+(cue.s>run.s?Math.ceil((cue.s-run.s)/5)*5+' M':Math.abs(cue.d)>2.35?'发卡弯':Math.abs(cue.d)>.87?'急弯':'弯道');
 if(run.len-run.s<230)cueHtml='<b>FINISH</b> '+Math.ceil(run.len-run.s)+' M';
 if($('turnCue').innerHTML!==cueHtml)$('turnCue').innerHTML=cueHtml;
 let msg=run.driftMeters>3?'漂移  '+Math.floor(run.driftMeters)+' M':run.msgT>0?run.msg:run.boost?'NITRO':(!cfg.auto&&!coarse.matches&&run.speed<1&&run.time>1.4?'按 W 加速':'');
 put('notice',msg);
 if(cfg.career){
  const bonus=targets(cfg.stage)[2][0],live=skillProgress(cfg.stage,run);
  put('skillGoal','★ '+bonus+'　/　'+live);
 }else if(duel>=0){
  const gap=run.s-run.cars[0].s;
  put('skillGoal',aces[duel].call+'　'+(gap>=0?'领先':'落后')+' '+Math.round(Math.abs(gap))+' m');
 }else put('skillGoal','');
 $('tips').hidden=run.time>4;
 if(frame%2===0||run.time===0)drawMap();
 const intro=countDown>1.64;
 $('count').classList.toggle('intro',countDown>1);
 $('hud').classList.toggle('cinematic',intro);
}
function updateTime(dt,ctl){
 if(countDown>0){
  countDown=Math.max(0,countDown-dt);
  const value=countDown>0?String(Math.min(3,Math.ceil(countDown))):'GO!';
  if(value!==prevCue){
   let n=$('count');n.classList.remove('pop');void n.offsetWidth;
   n.textContent=prevCue=value;n.style.color=countDown>0?'white':'#ff5a1e';n.classList.add('pop');
   audio.sfx(countDown>0?'count':'go');
  }
  return;
 }
 accumulator+=dt;
 while(accumulator>=1/120){
  run.step(1/120,ctl);accumulator-=1/120;
 }
}
function animate(now){
 if(lostGraphics)return;
 frame++;
 let dt=clamp((now-prev)/1000,0,.125);prev=now;
 let g=gamepad(),ctl=input(g);
 if(!updating&&!paused){
  if(state==='garage')world.draw(dt,run,0,true,false,false,false,!!drag);
  else if(state==='race'){
   updateTime(dt,ctl);
   run.ghost?.replay(run);
   for(let event of run.events)if(!(event==='shift'&&fleet[cfg.model].voice==='EV'))audio.sfx(event);
   world.draw(dt,run,cfg.view,false,ctl.brake,ctl.gas,run.events.includes('shift'),false,clamp((countDown-.55)/2.45,0,1));
   run.hit=0;run.events.length=0;hud();
   if(run.finished)finish();
  }
 }
 const playing=state==='race'&&countDown<=0;
 audio.update(dt,{storm:world?.storm||0,voice:fleet[cfg.model].voice,speed:run?.speed||0,rpm:run?.rpm||0,drift:run?.drift||0,gas:ctl.gas,boost:!!run?.boost,playing,paused:paused||document.hidden});
 requestAnimationFrame(animate);
}
// Optional chapter races. Duel victories never block the main tournament.
const aces=[
 {city:6,driver:'玛雅',call:'SUNSET',model:31,color:0xe33125,flake:0xffc044,award:'落日熔岩'},
 {city:16,driver:'萨米',call:'PRISM',model:15,color:0x4218b2,flake:0x21edeb,award:'幻紫极光'},
 {city:9,driver:'林澈',call:'COMET',model:40,color:0x007682,flake:0x9cff53,award:'青焰翡翠'},
 {city:1,driver:'艾琳',call:'MONSOON',model:22,color:0x173ce6,flake:0xeb27ff,award:'星际蓝紫'},
 {city:0,driver:'莱昂',call:'CROWN',model:2,color:0x351727,flake:0xff8d20,award:'黑金余烬'}
];
let duel=-1;
const hexTint=n=>'#'+n.toString(16).padStart(6,'0');
const duochrome=p=>'linear-gradient(117deg,'+hexTint(p.color)+' 26%,'+hexTint(p.flake)+' 85%)';
function aceBand(j){
 const a=aces[j],open=openStage(chapters[j][2]);
 return '<button class="ace" data-act="duelInfo" '+(open?'':'disabled')+'>'+thumb(a.model)+'<span><small>'+(open?(cfg.beaten[j]?'已战胜':'车手对决'):'进入本章后开放')+'　/　'+a.call+'</small><b>'+routes[a.city].name+'　逆向 1 对 1</b></span>'+icon('arrow')+'</button>';
}
function faceoffScreen(j){
 const a=aces[j],v=fleet[a.model],win=cfg.beaten[j];
 return '<div class="aceArt" style="--hue:'+hexTint(a.flake)+'"><b>'+a.call+'</b>'+thumb(a.model)+'</div>'+
 row('对手',a.driver+'　·　'+v.make+' '+v.name)+row('舞台',routes[a.city].name+'　/　'+dayNames[a.city])+
 row(win?'已获得':'获胜解锁','<i class="prism" style="background:'+duochrome(a)+'"></i>'+a.award)+
 '<p>从新起点逆向发车，抢先冲线即可解锁对手车漆。对决独立计时，可随时回到主线。</p>'+
 action('duelGo',win?'再战一次':'发起对决',true)+action('chapterBack','返回章节');
}
function challengeAce(){
 const j=stageChapter(browsed);
 if(!openStage(chapters[j][2]))return;
 duel=j;cfg.career=false;cfg.solo=0;cfg.track=aces[j].city;sync();prepare();
}
function matchAce(run,j){
 const ace=aces[j];
 let bot=run.cars[4];
 run.cars=[bot];run.place=2;
 bot.x=2.7;bot.s=1.8;run.x=-1.85;
 bot.top+=[24,16,13,10,4][j];bot.acc+=.026;bot.corner-=.011;
 bot.name=ace.driver;
 run.duel=j;
}
// Race physics stop while the camera is open. Render directly from the same WebGL scene.
const takingPhoto=()=>!!world?.photo;
let orbitDrag=null,photoRAF=0;
function shootFrame(){
 if(lostGraphics||!takingPhoto())return;
 world.draw(0,run,cfg.view,false,false,false,false);
}
function queueShot(){
 if(photoRAF)return;
 photoRAF=requestAnimationFrame(()=>{photoRAF=0;shootFrame()});
}
function openCamera(){
 if(state!=='race'||takingPhoto())return;
 clearKeys();close();paused=true;orbitDrag=null;document.body.classList.add('camera');
 world.photo={theta:-.61,height:1.34,radius:6.6,fov:innerWidth<innerHeight?56:39,roll:0,mode:0,gain:1};
 $('cameraTitle').textContent=track().name+'　/　'+fleet[cfg.model].name;
 $('preset').selectedIndex=0;$('tone').selectedIndex=0;$('exposure').value='1';$('zoom').value=world.photo.fov;
 $('studio').hidden=false;$('saveStill').textContent='保存照片';
 shootFrame();
}
$('preset').onchange=()=>{
 if(!takingPhoto())return;
 const choices=[[-.61,1.34,6.6,39],[.71,1.12,6.1,31],[-2.38,.96,6.12,32],[.11,2.28,8.1,58]];
 const [angle,height,radius,fov]=choices[+$('preset').value];
 const theta=run.x>road.width*.43? -Math.abs(angle):run.x< -road.width*.43?Math.abs(angle):angle;
 Object.assign(world.photo,{theta,height,radius,fov:Math.min(80,fov*(innerWidth<innerHeight?1.61:1))});
 $('zoom').value=world.photo.fov;queueShot();
};
function leaveCamera(){
 if(!takingPhoto())return;
 document.body.classList.remove('camera');$('studio').hidden=true;orbitDrag=null;
 world.photo=null;resume();
}
function downloadStill(){
 if(!takingPhoto())return;
 shootFrame();
 const name='NIGHTBURN - '+track().name+' - '+fleet[cfg.model].name+' - '+Date.now()+'.png';
 $('game').toBlob(blob=>{
  if(!blob){$('saveStill').textContent='请重试';return}
  let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  $('saveStill').textContent='再次保存';
 },'image/png');
}
function orbitCamera(dx,dy){
 const o=world.photo;
 o.theta+=dx;o.height=clamp(o.height+dy,.29,5.7);queueShot();
}
const lens=$('game');
lens.addEventListener('pointerdown',e=>{
 if(!takingPhoto())return;
 orbitDrag=[e.clientX,e.clientY];lens.setPointerCapture(e.pointerId);
});
lens.addEventListener('lostpointercapture',()=>{orbitDrag=null});
lens.addEventListener('pointermove',e=>{
 if(!orbitDrag||!takingPhoto())return;
 orbitCamera((e.clientX-orbitDrag[0])*.009,(e.clientY-orbitDrag[1])*.016);
 orbitDrag=[e.clientX,e.clientY];
});
lens.addEventListener('wheel',e=>{
 if(!takingPhoto())return;
 e.preventDefault();
 world.photo.fov=clamp(world.photo.fov+Math.sign(e.deltaY)*2,28,80);
 $('zoom').value=world.photo.fov;queueShot();
},{passive:false});
for(const [id,k] of [['tone','mode'],['exposure','gain'],['zoom','fov']]){
 $(id).oninput=()=>{if(takingPhoto()){world.photo[k]=+$(id).value;queueShot()}};
}
let lostGraphics=false;
lens.addEventListener('webglcontextlost',e=>{
 e.preventDefault();
 if(lostGraphics)return;
 lostGraphics=true;updating=true;paused=true;
 clearKeys();drag=null;orbitDrag=null;
 if(world)world.photo=null;
 document.body.classList.remove('camera');$('studio').hidden=true;
 audio.ctx?.suspend().catch(()=>{});
 popup('error');
 $('dismiss').hidden=true;
 $('sheet').querySelector('p').textContent='图形资源不足。重新加载后可从已保存的关卡继续。';
 const retry=$('sheet').querySelector('button');
 retry.textContent='重新加载';retry.onclick=()=>location.reload();
});
sync();requestAnimationFrame(animate);

