'use strict';
// Index order is independent of the free-race catalogue.
const itinerary=[7,10,4,17,16,13,12,9,11,14,3,8,2,15,1,6,5,0,18];
const chapters=[
 ['街头新秀','STREET ROOKIE',0,4,4,'熔金',0xffbc33],
 ['极速新星','HIGH VELOCITY',4,8,3,'香槟银',0xead1b4],
 ['赛道精英','APEX LEAGUE',8,12,2,'极地冰蓝',0x7cedff],
 ['巅峰对决','NIGHT RIVALS',12,15,2,'暮光玫红',0xff247e],
 ['世界冠军','WORLD LEGEND',15,19,1,'黑曜紫',0x472592]
];
const goals=[48,65,76,80,79,83,44,30,36,71,73,89,74,60,59,75,69,67,260,61,47,75].map(g=>[g,Math.ceil(g*1.12),Math.ceil(g*1.29)]);
const dayNames=['海港日落','午夜霓虹','古城黄昏','红海暮色','霓虹深夜','金色夜幕','落日海岸','晴朗午后','玫瑰晚霞','浦江之夜','林间暖阳','雨后山谷','阴云薄暮','夏日晴空','金粉夕照','樱花晚霞','紫色夜幕','晴朗湖畔','林海晨雾','月光海湾','炽热午夜','极光之夜'];
const stageChapter=i=>chapters.findIndex(c=>i>=c[2]&&i<c[3]);
const qualified=i=>cfg.stars[i]>0;
const openStage=i=>i===0||qualified(i-1);
const nextStage=()=>{let i=itinerary.findIndex((_,n)=>!qualified(n));return i<0?18:i};
const starTotal=()=>cfg.stars.reduce((sum,n)=>sum+n,0);
const passedTotal=()=>cfg.stars.filter(n=>n>0).length;
const awardOpen=i=>qualified(chapters[i][3]-1);
// Each stage teaches one skill. Only the finishing position gates the next race.
const lessons=[
 ['clean',170,'先稳住方向，入弯提前松油'],['boost',140,'出弯回正，在直道持续加速'],['draft',20,'利用尾流，提前变道超车'],['slide',65,'轻点手刹，练习连续变向'],
 ['speed',264,'留足氮气，直道冲刺'],['clean',360,'长弧走内线，避开外墙'],['perfect',1,'控制滑行，回正再加速'],['boost',350,'留氮气给末段长直道'],
 ['slide',175,'连续弯之间短暂回正'],['draft',42,'跟住前车，出弯再超车'],['speed',302,'高速连弯减少转向幅度'],['clean',550,'窄街少碰墙，晚一点切入'],
 ['boost',480,'穿出城门，再开氮气'],['perfect',2,'把连续 S 弯拆开处理'],['draft',52,'雨夜紧跟尾灯，找准直道'],
 ['slide',145,'提前刹车再进码头折返'],['perfect',3,'短漂过街角，别蹭墙'],['clean',735,'稳过发卡，出隧道再抢位'],['perfect',5,'耐力赛分段冲刺，控制失误']
];
const skillData={clean:['连续无碰撞','longestClean','m'],boost:['氮气冲刺','boostMeters','m'],draft:['跟车尾流','draftMeters','m'],slide:['累计漂移','driftSum','m'],speed:['最高时速','max','km/h'],perfect:['完美漂移','perfectDrifts','次']};
function skillProgress(n,r){
 const [type,goal]=lessons[n],[,key,unit]=skillData[type],v=Math.floor(r[key]);
 return v>=goal?'已达成':v+' '+unit;
}
function targets(n,r=null){
 const limit=chapters[stageChapter(n)][4],id=itinerary[n],gold=goals[id][0];
 const req=limit===1?'夺得冠军':'进入前 '+limit+' 名';
 const [type,goal]=lessons[n],[name,key,unit]=skillData[type];
 const time=Math.ceil(gold*(1.21-.009*n));
 return [[req,r&&r.place<=limit],[limit>1?'夺得冠军':fmt(time)+' 内完赛',r&&(limit>1?r.place===1:r.time<=time)],[name+' '+goal+' '+unit,r&&r[key]>=goal]];
}
function starsHTML(n){return '<span class="starbar"><em>'+'★'.repeat(n)+'</em>'+'★'.repeat(3-n)+'</span>'}
function objectiveHTML(n,r){
 return '<div class="tasks">'+targets(n,r).map(([text,done],i)=>'<div class="'+(done?'won':'')+'"><span>★</span>'+text+(!i?'<small>晋级条件</small>':'')+'</div>').join('')+'</div>';
}
function mapTile(index){
 const r=new Road(index),nodes=r.nodes.filter((p,i)=>i%8===0),xs=nodes.map(p=>p.x),zs=nodes.map(p=>p.z);
 const minX=Math.min(...xs),minZ=Math.min(...zs),dx=Math.max(...xs)-minX,dz=Math.max(...zs)-minZ;
 const scale=Math.min(164/Math.max(dx,1),108/Math.max(dz,1));
 const p=nodes.map(pt=>[(90+(pt.x-minX-dx/2)*scale).toFixed(2),(64+(pt.z-minZ-dz/2)*scale).toFixed(2)]);
 return '<svg class="outline" viewBox="0 0 180 128"><polyline points="'+p.map(x=>x.join(',')).join(' ')+'" stroke="white" stroke-width="3" /><circle fill="#ff5316" stroke="white" cx="'+p[0][0]+'" cy="'+p[0][1]+'" r="5"/></svg>';
}
function preview(i){
 const r=routes[i];

 return '<div class="citypic"><div class="photo"></div><div class="citycopy"><small>'+r.country+'　/　'+dayNames[i]+'</small><b>'+r.name+'</b><strong>'+r.en+'　/　'+(r.len/1000).toFixed(1)+' KM</strong></div>'+mapTile(i)+'</div>';
}
function thumb(index){
 return '<i class="carIcon" style="background-position:'+((index%4)*100/3)+'% '+Math.floor(index/4)*10+'%"></i>';
}
function pilot(){
 const f=fleet[cfg.model];
 return '<button class="pilot" data-act="visit">'+thumb(cfg.model)+'<span>'+f.make+' '+f.name+'</span><small>更换车辆　›</small></button>';
}
function finishStage(){
 const n=cfg.stage,targetsNow=targets(n,run);
 run.cleared=targetsNow[0][1];run.stageStars=run.cleared?targetsNow.filter(t=>t[1]).length:0;
 const chap=stageChapter(n);
 run.unlock=run.cleared&&!qualified(n)&&chapters[chap][3]===n+1;
 cfg.stars[n]=Math.max(cfg.stars[n],run.stageStars);
}
let browsed=0,region='全部',freeID=4,carClass='全部',returnPanel='',saveTop=0;
function startTour(n){
 if(!openStage(n))return;
 duel=-1;cfg.stage=n;cfg.track=itinerary[n];cfg.solo=0;cfg.career=true;
 sync();prepare();
}
function startFree(){
 duel=-1;cfg.career=false;cfg.track=freeID;cfg.solo=cfg.freeSolo;sync();prepare();
}
function screen(type){
 const isTour=type==='tour',cars=type==='fleet';
 const article=$('overlay').querySelector('article');
 article.className=cars?'wide carsPanel':'wide';
 $('dismiss').hidden=false;
 $('headline').textContent=cars?'选择座驾':isTour?'世界巡回':'自由赛事';
 $('caption').textContent=cars?'CAR COLLECTION    /    44':isTour?'WORLD TOUR    /    '+passedTotal()+' · 19     ★ '+starTotal()+' / 57':'QUICK RACE    /    22';
 const tabs=(names,active,key)=>'<div class="tabs">'+names.map((s,i)=>'<button data-'+key+'="'+i+'" class="'+(i===active?'on':'')+'">'+s+'</button>').join('')+'</div>';
 const stage=browsed,chapter=stageChapter(stage),cp=chapters[chapter],id=isTour?itinerary[stage]:freeID;
 const regionList=['全部',...new Set(routes.map(r=>r.region))];
 const groups=['全部',...new Set(fleet.map(f=>f.family))];
 let html='';
 if(cars){
  html=tabs(groups,groups.indexOf(carClass),'family')+'<div class="showroom scrollbox">'+fleet.map((f,i)=>carClass==='全部'||f.family===carClass?'<button data-model="'+i+'" class="model '+(chosenModel===i?'selected':'')+'">'+thumb(i)+'<small>'+f.make+'</small><b>'+f.name+'</b></button>':'').join('')+'</div>';
 }else{
  const side=isTour?
   tabs(chapters.map((c,i)=>'0'+(i+1)+'　'+c[0]),chapter,'chapter')
   :tabs(regionList,regionList.indexOf(region),'region');
  const list=isTour?itinerary.map((i,n)=>n<cp[2]||n>=cp[3]?'':'<button class="round '+(n===stage?'active ':'')+(!openStage(n)?'locked':'')+'" data-stage="'+n+'"><span>'+pad(n+1)+'</span><b>'+routes[i].name+'<small>'+routes[i].country+'　·　'+(routes[i].len/1000).toFixed(1)+' KM</small></b>'+(openStage(n)?starsHTML(cfg.stars[n]):'<small>未解锁</small>')+'</button>').join('')
    :routes.map((r,i)=>region==='全部'||region===r.region?'<button class="round '+(i===id?'active':'')+'" data-free="'+i+'"><span>'+pad(i+1)+'</span><b>'+r.name+'<small>'+r.country+'　·　'+r.en+'</small></b><strong>'+(r.len/1000).toFixed(1)+' KM</strong></button>':'').join('');
  const footer=isTour?aceBand(chapter)+'<div class="prize"><i style="background:#'+cp[6].toString(16)+'"></i><span>'+(awardOpen(chapter)?'已获得':'章节奖励')+'　'+cp[5]+'车漆</span></div>':'';
  const record=cfg.records[id+'-'+cfg.freeSolo];
  let detail=preview(id)+'<div class="details">'+(isTour?'<span class="levelRank">难度 '+pad(stage+1)+'/19</span>'+lessons[stage][2]:routes[id].desc)+'</div>';
  if(isTour)detail+=objectiveHTML(stage,null);
  else detail+=row('模式',opt('freeSolo',['六车竞速','单人计时']))+(cfg.freeSolo?row('金牌目标',fmt(goals[id][0])):row('难度',opt('level',difficulty)))+row('天气',opt('weather',['随赛道','干地','雨天']))+row('个人最佳',record?fmt(record):'暂无纪录');
  detail+=pilot();
  if(!isTour)detail+=action('freeGo','开始比赛',true);
  else if(openStage(stage))detail+=action('tourGo',(qualified(stage)?'重赛':'挑战')+'　第 '+pad(stage+1)+' 关',true);
  else detail+='<button class="goto" data-stage="'+nextStage()+'">通过第 '+pad(stage)+' 关后解锁　·　回到当前关卡</button>';
  html=side+'<div class="rounds"><div class="leftPane"><div class="routeList scrollbox">'+list+'</div>'+footer+'</div><div class="rightPane">'+detail+'</div></div>';
 }
 $('sheet').innerHTML=html;$('overlay').hidden=false;
 if(!cars){
  const img=$('course'+id).cloneNode();
  img.removeAttribute('id');img.hidden=false;img.className='racePreview';
  $('sheet').querySelector('.photo').appendChild(img);
 }
 const selectedTab=$('sheet').querySelector('.tabs .on');
 if(selectedTab){
  const list=selectedTab.parentElement;
  list.scrollLeft=selectedTab.offsetLeft-list.offsetLeft-list.clientWidth/2+selectedTab.clientWidth/2;
 }
 let box=$('sheet').querySelector('.scrollbox');
 let selected=box.querySelector('.selected,.active');
 if(saveTop)box.scrollTop=saveTop;
 else if(selected)box.scrollTop=Math.max(0,selected.offsetTop-.34*box.clientHeight);
 saveTop=0;
}
function browse(d){
 const groups=['全部',...new Set(fleet.map(f=>f.family))];
 if('family' in d){carClass=groups[+d.family];popup('fleet');return true}
 if('model' in d){selectCar(+d.model);close();return true}
 if('stage' in d||'chapter' in d){
  if('stage' in d)browsed=+d.stage;
  else{let c=chapters[+d.chapter];browsed=clamp(nextStage(),c[2],c[3]-1)}
  popup('tour');return true;
 }
 if('region' in d){
  region=['全部',...new Set(routes.map(r=>r.region))][+d.region];
  if(region!=='全部'&&routes[freeID].region!==region)freeID=routes.findIndex(r=>r.region===region);
  popup('event');return true;
 }
 if('free' in d){
  saveTop=document.querySelector('.routeList').scrollTop;freeID=+d.free;popup('event');return true;
 }
 return false;
}
function selectCar(i){
 chosenModel=(i+fleet.length)%fleet.length;
 chosenPaint=cfg.paintBook[chosenModel]??-1;chosenTune=cfg.tuneBook[chosenModel]??0;
 world.angle=.83;garageControls();audio.sfx('click');
}
function palette(id){
 return [['专属色',fleet[id].paint],...paintList,...chapters.map((c,j)=>[(awardOpen(j)?'':'第'+(j+1)+'章通关 · ')+c[5],c[6]]),...aces.map((a,j)=>[(cfg.beaten[j]?'':'第'+(j+1)+'章对决 · ')+a.award,a.color])];
}
function paintColor(id,index){return palette(id)[index+1]?.[1]??fleet[id].paint}
function exitShowroom(){
 const dest=returnPanel;
 returnPanel='';home();if(dest)popup(dest);
}

