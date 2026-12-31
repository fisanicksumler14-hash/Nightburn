'use strict';
// NIGHTBURN • World tour. All texture and mesh data below is synthesized locally.
// 96 atlas cells keep the static environment to one opaque draw per 200 m sector.
const worldLocales=[
 // city, accent, secondary, daylight (0 night, 1 sunset, 2 day), district
 ['MONTE CARLO',0xf2463d,0xffce76,1,'harbour'],
 ['SINGAPORE',0x2feaff,0xff43be,0,'neon'],
 ['BAKU',0x12bbce,0xff7052,1,'stone'],
 ['JEDDAH',0x19eabd,0x8e8cff,0,'coast'],
 ['LAS VEGAS',0xff289b,0xffb84c,0,'vegas'],
 ['MACAU',0xffbb31,0xf22e42,0,'macau'],
 ['LONG BEACH',0x3caad5,0xff6438,1,'california'],
 ['NORISRING',0xf6c429,0xc62838,2,'stadium'],
 ['DETROIT',0xfd5f51,0x68ceff,1,'motor'],
 ['SHANGHAI',0xfb2a4f,0x4ae5ff,0,'shanghai'],
 ['MONZA',0xe6312c,0x168257,2,'royal'],
 ['SPA',0x37bea5,0xf8d224,2,'ardennes'],
 ['SILVERSTONE',0x4879cc,0xec3535,2,'airfield'],
 ['BARCELONA',0xf3a412,0xc94c2d,2,'iberia'],
 ['INTERLAGOS',0xfbd72d,0x32c98b,1,'paulista'],
 ['SUZUKA',0xff4265,0xffdec6,1,'sakura'],
 ['YAS MARINA',0x48eee8,0xb358ff,0,'yas'],
 ['MELBOURNE',0x2daf77,0xf8c032,2,'park'],
 ['NÜRBURGRING',0xe22334,0xf8f6e7,2,'eifel']
];
function worldAtlas(){
 const size=336,rand=seededRandom(39913),pick=a=>a[Math.floor(rand()*a.length)];
 const tex=createTex(size*8,size*12,(c)=>{
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const grad=(colors,across=false)=>{
   const g=c.createLinearGradient(0,0,across?512:0,across?0:512);
   colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
  };
  const hex=n=>'#'+n.toString(16).padStart(6,'0');
  const line=(x,y,X,Y,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
  const oval=(x,y,a,b,angle,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fill()};
  const text=(name,x,y,size,w,color,s=1)=>{
   c.save();c.translate(x,y);c.scale(1,s);c.font='italic 900 '+size+'px "Arial Black",Arial,"Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(name,0,0,w);c.restore();
  };
  function leaves(x,y,r,colors){
   for(let i=0;i<15;i++){
    const q=r*(.54+.54*rand()),a=rand()*6.28,b=rand()*r*.86;
    oval(x+Math.cos(a)*b,y+Math.sin(a)*b,q*.95,q*.72,rand()*3.1,colors[rand()>.5?0:1]);
   }
   for(let i=0;i<400;i++){
    const a=rand()*6.28,b=Math.pow(rand(),.56)*r*1.79;
    oval(x+Math.cos(a)*b,y+Math.sin(a)*b,1+r*rand()*.19,1.4+r*rand()*.12,a,colors[Math.floor(rand()*colors.length)]);
   }
  }

  // A different optical palette for each building type. Reflections are drawn
  // across several panes so that the windows read as one continuous facade.
  function glass(t){
   const [sky,haze,ground,frame,sheen,lamps]=({
    24:['#55768e','#cadde6','#324556','#8796a1','#bcd5dc',.06],
    25:['#0c1625','#1b293d','#08111b','#151d26','#3a526e',.56],
    26:['#46466c','#efab97','#242b3e','#1a2534','#ffcfa6',.27],
    27:['#0f2939','#136483','#0c1c31','#0c1824','#4fb4d4',.41],
    90:['#39233d','#9d5632','#221d2e','#31202a','#f8bd6c',.68],
    91:['#495c74','#ffce8d','#324653','#29394b','#e6c9af',.31],
    92:['#164351','#757b95','#152436','#0e1924','#5fe2ea',.22],
    93:['#231e36','#4d3454','#131526','#2e1d39','#c795e1',.52]
   })[t];
   const sunny=t===24||t===26||t===91,hotel=t===90||t===93;
   const cols=hotel?10:13,rows=hotel?7:8,ww=512/cols,hh=512/rows;
   rect(0,0,512,512,grad([sky,haze,ground,ground]));
   for(let i=0;i<22;i++){
    const x=rand()*512,y=148+rand()*220,w=rand()*57+6;
    rect(x,y,w,512,ground+'92');
    for(let z=y+3;z<500;z+=13)rect(x+1,z,rand()*w,3,sheen+'30');
   }
   for(let j=0;j<rows;j++){
    const y=j*hh,night=rand()<.17,warm=hotel||rand()<.58;
    const light=warm?['#ffdfaa','#cf8857','#f2c28e','#b67552']:['#c8eff2','#81d0ec','#89abc7','#4e719a'];
    for(let i=0;i<cols;i++){
     const x=i*ww,lit=!night&&rand()<lamps,curtain=rand()*.56*hh;
     if(lit){
      const c0=pick(light),g=c.createLinearGradient(0,y,0,y+hh);
      g.addColorStop(0,'#191e2a');g.addColorStop(.38,c0);g.addColorStop(1,ground);
      rect(x+1,y+7,ww-2,hh-8,g);
      rect(x+1,y+15,ww-5,2.3,'#fff9de');
      rect(x+2,y+7,ww-4,hh*.2,'#111a2838');
      for(let k=0;k<5;k++)rect(x+2+rand()*(ww-9),y+hh*(.51+rand()*.36),1+rand()*6,hh*.28,'#10162599');
      if(hotel)for(let k=0;k<3;k++)rect(x+3+k*3,y+10,2,hh-11,'#180f283f');
      else if(rand()<.44)rect(x+4,y+13,ww*.67,curtain,'#44364496');
     }else{
      rect(x,y,ww,hh,'rgba(4,13,27,'+(rand()*.41)+')');
      if(rand()<.26)rect(x+2,y+11,ww-3,curtain,sheen+'30');
     }
     rect(x,y,3.3,hh,frame);rect(x+3.3,y,1,hh,sheen+'8f');
     rect(x+ww*.52,y+8,1.6,hh-8,frame+'ca');
     rect(x,y+hh-6,ww,6,ground+'8d');
    }
    rect(0,y,512,hotel?14:9,frame);rect(0,y,512,1.7,sheen);
    rect(0,y+3,512,2,'#03051389');
    if(!sunny&&j%4===0)rect(0,y+5,512,1.5,sheen+'a0');
   }
   for(let x=0;x<500;x+=ww*(hotel?2:4)){
    rect(x,0,hotel?9:4,512,frame);
    rect(x+1,0,hotel?4:1.5,512,sheen);
    rect(x+5,0,5,512,'#080b1877');
   }
  }
  function shop(t){
   const [dark,lit,hot,metal]=[
    ['#181629','#996441','#fff4d6','#b79366'],['#251824','#ae4f30','#ffcf8f','#735745'],
    ['#071526','#167799','#9cffff','#558195'],['#191029','#942664','#ff8bce','#69436e'],
    ['#12203a','#485e74','#efefff','#768698'],['#291919','#805545','#ffb07e','#775547']
   ][t-64];
   rect(0,0,512,512,grad([dark,lit,dark]));
   // Coffer lights, back shelves, illuminated columns and door mullions.
   rect(0,60,512,23,dark);rect(0,86,512,6,hot);rect(0,113,512,3,hot);
   for(let x=10;x<512;x+=43){
    line(x,77,230+x/9,178,2,metal);
    oval(x,99,6,2.6,0,hot);
   }
   for(let x=0;x<512;x+=86){
    rect(x+2,150,81,231,dark+'bd');
    rect(x+6,151,2,228,lit);rect(x+10,151,3,225,hot);
    if(t===64||t===66||t===67){
     rect(x+22,209,48,124,lit);
     rect(x+28,218,36,108,dark+'ce');
     const decor=seededRandom(1853+x*31+t*43);
     if(t===64){
      // Foliage and hanging luminaires above the café counter.
      for(let k=0;k<22;k++){
       const px=x+27+decor()*42,y=281+decor()*36;
       oval(px,y,3+decor()*4,9+decor()*8,decor()*1.7-.86,decor()>.52?'#637353':'#2c4131');
      }
      line(x+47,158,x+47,236,2.1,dark);
      oval(x+47,245,16,8,0,metal);
      oval(x+47,251,11,5,0,hot);
     }else if(t===66){
      for(let k=0;k<6;k++){
       const col=decor()>.5?hot:metal;
       rect(x+26,218+17*k,16+decor()*20,2+decor()*4,col);
      }
      rect(x+29,320,36,6,hot);
     }else{
      for(let k=0;k<6;k++){
       const y=224+15*k;
       line(x+31,y,x+63,y+decor()*21,2.2+decor()*4,k%2?hot:lit);
      }
     }
    }else{
     for(let y=174;y<360;y+=39){
      for(let i=0;i<9;i++)rect(x+17+i*7,y+2+rand()*12,4+rand()*4,20,pick([lit,hot,metal]));
      rect(x+9,y+24,71,7,dark);rect(x+9,y+25,71,2,hot);
     }
    }
   }
   rect(0,368,512,99,grad([lit,dark,metal]));
   for(let x=0;x<512;x+=64){
    rect(x+3,380,55,59,lit+'70');
    rect(x+10,380,41,6,hot+'95');
    if(t===64||t===68){
     rect(x+6,326,47,80,dark);rect(x+6,324,47,4,hot);
     oval(x+29,308,9,15,.55,metal);
    }else if(t===65||t===69){
     rect(x+7,297,2,113,dark);rect(x-13,298,45,7,dark);
     rect(x+29,257,21,103,dark);rect(x+31,355,3,65,dark);rect(x+48,355,3,65,dark);
    }
   }
   for(let x=25;x<525;x+=64){
    line(x,69,x,171,2,dark);
    oval(x,171,8,11,0,hot);
    const light=c.createRadialGradient(x,172,1,x,172,98);
    light.addColorStop(0,hot+'a8');light.addColorStop(1,lit+'00');
    rect(x-98,74,196,196,light);
   }
   for(let x=0;x<512;x+=16){
    const height=rand()*173+30;
    rect(x,478-height,16,height,'#070d2250');
    if(rand()<.55)rect(x+4,296,4,115,hot+'33');
   }
   for(let x=0;x<=512;x+=64){
    rect(x-4,64,7,414,'#090f1b');rect(x-3,64,1.4,414,metal);
   }
   rect(0,0,512,53,metal);rect(0,6,512,42,dark);
   rect(0,474,512,39,dark);rect(0,436,512,11,'#080b13');
   rect(0,229,512,6,dark);rect(0,229,512,1.5,hot+'ae');
   for(let x=0;x<512;x+=72)line(x,96,x-88,429,6,'#aeeaff15');
   rect(0,469,512,3,metal);
  }
  // Fictional stores, theatre lightboxes and neon blades in local lettering.
  function marquee(t){
   let [brand,caption,bg,col]=[
    ['AZUR','PORT  •  MONACO','#122537','#f2d4a2'],
    ['ORBIT','MARINA  BAY','#041e2b','#65fff5'],
    ['SAHIL','BAKI   •   1956','#302028','#ffc47d'],
    ['NŪR','CORNICHE','#092733','#68ffe3'],
    ['STARDUST 77','LATE SHOW','#3c132d','#ffaa52'],
    ['金海岸','COSTA  DOURADA','#321423','#ffd078'],
    ['PACIFIC','MOTOR  INN','#15273c','#fea878'],
    ['FORGE','MOTOR  CITY','#2d2021','#ff7734'],
    ['AURA','HOTEL','#1c1932','#f6d3a5'],
    ['龍灣','MARINA','#122638','#69feff'],
    ['NOVA','CLUB','#271038','#e580ff'],
    ['SKY','SUITES','#411534','#ff5976'],
    ['星濠','HOTEL','#390f21','#ff5c3b'],
    ['麗金','LOUNGE','#301e2d','#ffd05d'],
    ['MOTEL','VACANCY','#112437','#84ebff'],
    ['RIVETS','GARAGE','#252033','#ff8152'],
    ['RUSH','77','#3b1e1f','#ffe270'],
    ['SILK','BAR','#21152f','#ef89ff']
   ][t-72];
   let blade=t>=80;
   rect(0,0,512,512,bg);
   for(let p of [14,24,488,498]){
    rect(15,p,482,3,col);rect(p,15,3,482,col);
   }
   if(t===76||t===82||t===84||t===88)for(let j=0;j<16;j++){
    let x=32+j*29;
    for(let y of [36,476]){oval(x,y,4,5,0,'#fffcc3');oval(y,x,6,4,0,'#fffcc3')}
   }
   function label(str,x,y,h,w,font='Arial'){
    c.save();c.translate(x,y);
    c.font='900 100px '+font+', "Microsoft YaHei", sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.scale(w/c.measureText(str).width,h/85);
    c.shadowColor=col;c.shadowBlur=16;c.fillStyle=col;
    c.fillText(str,0,0);c.fillStyle='#fffce0';c.shadowBlur=4;c.fillText(str,0,0);c.restore();
   }
   if(blade){
    let chars=Array.from(brand.replaceAll(' ','')),h=333/chars.length;
    for(let i=0;i<chars.length;i++)label(chars[i],256,50+h*(i+.55),h*.95,chars[i]==='I'?73:294);
    rect(58,393,398,68,col+'4a');
    label(caption,256,435,53,364);
   }else{
    label(brand,256,211,254,396,t===72||t===74?'Georgia':'Arial');
    label(caption,256,398,89,241);
   }
   for(let y=1;y<512;y+=7)rect(0,y,512,1.4,'#00040c3a');
  }

  for(let t=0;t<96;t++){
   c.save();c.translate(t%8*size,Math.floor(t/8)*size);c.scale(size/512,size/512);
   c.beginPath();c.rect(0,0,512,512);c.clip();
   if(t<22||t===58||t===59){
    const def=worldLocales[t],a=def?hex(def[1]):t===58?'#ffbb57':'#ff5117',b=def?hex(def[2]):'#fd6d27';
    const title=def?def[0]:({19:'FINISH',20:'NIGHTBURN',21:'APEX   //   GT',58:'LUCKY  7',59:'澳  門'})[t];
    rect(0,0,512,512,grad(t===58||t===59?['#951636','#340a27','#af2d37']:['#132031','#0e1727','#071426']));
    for(let i=-180;i<570;i+=16)line(i,0,i+150,512,5,'#ffffff06');
    for(let y of [20,481])rect(0,y,512,11,grad([a,b,a],true));
    if(t===19){
     for(let x=0;x<22;x++)for(let y=0;y<6;y++)if((x+y)%2===0&&(x<3||x>=19))rect(x*23,34+y*74,23,74,'#fff');
    }else{
     for(let x=0;x<36;x++){
      const l=x/36;rect(12+x*13.7,47,8,16,x%7===0?'#fff':a);
      rect(12+x*13.7,452,8,16,l<.5?b:a);
     }
    }
    if(t<19&&def[3]===0||t>=58){c.shadowColor=a;c.shadowBlur=21}
    text(title,254,266,124,t===19?332:457,t===20||t===58?a:'#fafdff',3.19);
   }else if(t===22){
    rect(0,0,512,512,'#ff4b09');
    for(let i=0;i<3;i++){
     const x=18+157*i;c.fillStyle='#fff6d2';c.beginPath();c.moveTo(x,48);c.lineTo(x+83,48);c.lineTo(x+162,256);c.lineTo(x+83,464);c.lineTo(x,464);c.lineTo(x+79,256);c.fill();
    }
   }else if(t===23){
    rect(0,0,512,512,grad(['#f8fcff','#cbd5db','#909dab']));
    for(let i=0;i<4500;i++)rect(rand()*512,rand()*512,rand()*6,rand()*10,'rgba(20,28,46,'+(rand()*.28)+')');
    for(let i=0;i<320;i++)rect(rand()*512,130+rand()*362,.75+rand()*5,rand()*65,'#21172519');
    for(let y of [368,435])for(let i=0;i<24;i++)line(rand()*230,y+rand()*35,220+rand()*290,y+rand()*35,rand()*6,'#19202412');
    for(let x of [34,478])for(let y of [112,386])oval(x,y,5,9,0,'#636f79');
    rect(9,2,3,511,'#737b83');
   }else if(t<=27||t>=90&&t<=93){
    glass(t);
   }else if(t>=64&&t<=69){
    shop(t);
   }else if(t===70){
    rect(0,0,512,512,grad(['#46151c','#991234','#4c1f27']));
    for(let j=0;j<4;j++)for(let i=0;i<32;i++){
     let x=16*i+6,y=58+j*131;
     oval(x,y,9,54,0,'#f8661e');oval(x,y,5,39,0,'#fffab8');
    }
   }else if(t===71){
    for(let x=0;x<512;x+=32){
     rect(x,0,32,512,grad(x%64?['#662222','#c9351d','#8f2119']:['#9c7654','#fff2de','#d8bb91']));
     rect(x,0,3,512,'#43201355');
    }
   }else if(t>=72&&t<=89){
    marquee(t);
   }else if(t===94){
    rect(0,0,512,512,grad(['#a3583e','#6c3831','#8d473c']));
    for(let j=0;j<90;j++)for(let i=-1;i<32;i++)rect(i*16+8*(j%2),j*5.7,15,4.75,rand()>.5?'#e5aa704a':'#2e111147');
    for(let j=0;j<5;j++)for(let i=0;i<6;i++){
     const x=i*85.3+11,y=j*102.4+15;
     rect(x-6,y-6,76,82,'#642e28');
     rect(x,y,64,77,'#1f2431');rect(x-5,y+77,74,5,'#c1987e');
     for(let u=0;u<4;u++)for(let v=0;v<4;v++){
      rect(x+3+u*15,y+3+v*18,12,16,pick(['#455367','#2a3841','#364554','#495365','#707078','#b48875']));
     }
    }
   }else if(t===95){
    rect(0,0,512,512,grad(['#2a323c','#141e31','#2d4666','#456783','#223248']));
    for(let i=0;i<7;i++){
     let x=i*72;
     rect(x,0,5,512,'#101e29');rect(x+6,0,2,512,'#b0c6d5');
     rect(x+9,14,60,71,rand()>.5?'#ffd48a':'#bfbca0');
     line(x+62,42,x+3,473,12,'#b9eeff2e');
    }
   }else if(t<=31){
    const warm=t===28||t===29;
    rect(0,0,512,512,grad(warm?['#ffefd8','#dfbfa0','#d7ae8c']:['#d7d7d5','#989896','#b8babc']));
    for(let iy=0;iy<6;iy++){
     const y=iy*85;
     rect(0,y,512,10,'#47343855');rect(0,y+3,512,6,warm?'#ffebd3':'#cdced1');
     for(let ix=0;ix<7;ix++){
      const x=ix*73+11;
      rect(x-3,y+14,54,61,warm?'#a3826d':'#8d8d8d');
      rect(x,y+17,48,57,warm?'#694e44':'#536172');
      let l=rand()>.73;
      rect(x+3,y+21,42,47,l?'#ffd79c':pick(['#516471','#304656','#32455c','#2c414c']));
      rect(x+4,y+23,40,13,l?'#fff1ce':'#6e7d8a');
      rect(x+23,y+18,3,54,'#323641');rect(x+2,y+37,44,3,'#282c33');
      if(t===28||t===31){
       rect(x-5,y+49,60,21,'#ced7d799');rect(x-5,y+50,60,2,'#303d4e');
       for(let k=0;k<9;k++)rect(x-5+k*7,y+49,2,25,'#455163');
       rect(x-6,y+72,62,5,'#fff4e7');
      }else{
       rect(x-4,y+12,56,4,'#f0e6dc');rect(x-4,y+71,56,4,'#f0e6dc');
      }
     }
    }
   }else if(t===32||t===34||t===52){
    const rock=t===52;
    rect(0,0,512,512,t===32?'#83624b':t===34?'#502e30':'#2a322e');
    for(let j=0;j<19;j++)for(let i=-1;i<9;i++){
     const x=i*66+(j%2)*33,y=j*27;
     rect(x,y,63,25,'hsl('+(t===32?31:t===34?11:45)+','+(rock?11:39)+'%,'+((t===32?54:t===34?30:20)+rand()*20)+'%)');
     rect(x,y,62,2,'#ffffff27');
    }
    for(let j=0;j<6000;j++)rect(rand()*512,rand()*512,rand()*(rock?18:4),rand()*(rock?32:5),rand()>.5?'#ffffff12':'#09142029');
   }else if(t===33||t===35||t===36||t===37){
    let night=t>=36;rect(0,0,512,512,grad(night?['#2e2949','#14263b','#050811']:['#c5d1d6','#415469','#768ba0']));
    if(t===33){
     for(let i=0;i<20;i++){rect(26*i,0,9,512,'#cdd7de');rect(26*i+9,0,6,512,'#728091')}
    }else{
     for(let i=0;i<4;i++){
      const x=i*128;rect(x+4,85,120,390,'#090f1c');rect(x+12,110,105,340,grad(night?['#593452','#c56461','#e6874b','#3b2536']:['#8696a4','#24415d','#172736']));
      rect(x+14,145,101,11,'#fcf6d1');
      for(let z=0;z<8;z++)rect(x+16+rand()*85,260+rand()*75,3+rand()*18,90+rand()*50,'#1b21369f');
      rect(x+10,243,108,9,'#0f2637');rect(x+62,110,7,345,'#2b2e3a');
     }
     if(t===37)for(let i=0;i<52;i++)for(let j=0;j<5;j++)oval(i*10,13+j*14,3.3,5,0,j%2?'#fff4ba':'#ff693a');
     else rect(0,38,512,12,night?'#f5e6c2':'#95b2cd');
    }
   }else if(t===39){
    // Seat-row cutout, crossed arms and caps silhouetted above the terrace.
    for(let j=0;j<24;j++){
     const x=11+j*21+rand()*4,y=127+rand()*108;
     if(rand()<.14)continue;
     const jacket=pick(['#362b32','#e94528','#d2d3cc','#413959','#dba33b','#34436e','#931a26','#316581']);
     const skin=pick(['#f3b683','#bc7c4e','#9f634a','#d9a686']);
     rect(x-7,y+49,14,244,jacket);
     oval(x,y+66,9,49,0,jacket);
     oval(x,y,5.1,39,0,skin);
     oval(x,y-22,6.7,24,0,pick(['#1d2334','#bd2415','#352734','#211b24']));
     rect(x-5,y+221,13,199,'#222639');
     if(rand()<.45)line(x-6,y+61,x-12,y-83,4,skin);
     if(rand()<.27)line(x+6,y+64,x+13,y-66,4,skin);
    }
   }else if(t===38){
    rect(0,0,512,512,'#172338');
    for(let j=0;j<15;j++){
     const y=j*34;rect(0,y+17,512,15,j%4===0?'#396886':'#364861');
     for(let i=0;i<28;i++){
      let x=18*i+rand()*6;
      if(rand()>(t===38?.87:.36))continue;
      rect(x,y+13,15,18,pick(['#d6e5f3','#d44730','#253348','#f2b742','#f7f8f4','#1f8792','#cc4072','#282938']));
      oval(x+7,y+11,5.8,9,0,pick(['#c78756','#f4d5b2','#92664e','#5b3428']));
      rect(x,y+2,13,5,pick(['#131628','#e83323','#302a26','#f8f8fc']));
     }
    }
    for(let x of [34,445]){rect(x,0,17,512,'#b3b6b8');for(let j=0;j<60;j++)rect(x,j*9,17,4,'#626970')}
   }else if(t<=45){
    const pine=t===40,floral=t===42;
    const colors=floral?['#9a5358','#e38e9a','#ffb8c2','#ffd3d4','#ffe4dc']:pine?['#132921','#1f372e','#375b45','#587955','#608363']:['#183321','#345632','#436b34','#649143','#8aa349'];
    if(t===43){
     for(let i=0;i<65;i++)rect(237+9*Math.sin(i/12)+i*.12,146+i*6,22+i*.15,8,i%2?'#765234':'#544132');
     for(let i=0;i<17;i++){
      const d=i%2?-1:1,w=d*(104+rand()*122),h=60+rand()*172,ay=rand()*159-70;
      for(let j=0;j<42;j++){
       const f=j/42,x=249+f*w,y=152+ay*f-h*Math.sin(f*2.15)*.56+f*f*125;
       line(x,y,x+d*6,y+2,4,'#163b22');
       const l=6+Math.sin(f*Math.PI)*45;
       line(x,y,x+d*(rand()*13+7),y+l,4,pick(colors));line(x,y,x+d*9,y-l*.36,4,pick(colors));
      }
     }
    }else if(pine){
     rect(251,48,11,470,'#44372a');
     for(let j=0;j<36;j++){
      const y=25+j*11,r=(j+1)*4.4;
      for(let d of [-1,1]){
       const w=r*(.57+rand()*.49);line(256,y,256+d*w,y+41,4,'#332c22');
       for(let k=0;k<62;k++){
        const x=rand()*w;oval(256+d*x,y+41*x/w+rand()*24,4+rand()*14,2+rand()*6,d*.86,colors[Math.floor(rand()*(j<12?5:4))]);
       }
      }
     }
    }else if(t===45){
     for(let i=0;i<16;i++)leaves(rand()*512,104+rand()*200,62,colors);
     rect(0,220,512,292,grad(['#32462e','#2b542b','#162619']));
     for(let i=0;i<5800;i++)rect(rand()*512,220+rand()*290,2+rand()*4,5,pick(colors));
    }else{
     rect(243,209,26,303,'#493729');rect(247,210,8,302,'#634934');
     for(let i=0;i<13;i++){
      const a=i*2.4,r=Math.sqrt(rand()),x=256+r*(t===44?29:154)*Math.cos(a),y=215+r*(t===44?144:99)*Math.sin(a);
      line(258,400-i*8,x,y,5+rand()*7,'#413226');
      leaves(x,y,t===44?34:54,colors);
     }
     leaves(256,117,t===44?45:58,colors);
    }
   }else if(t===46||t===54||t===57){
    if(t!==46)rect(0,0,512,512,grad(t===54?['#27245b','#583aa9','#371664']:['#52699c','#a3d8e9','#417397']));
    const w=t===46?2:5;
    const step=t===46?32:64;
    for(let i=-512;i<1024;i+=step){
     let color=t===46?'#91a1ab':t===54?'#dcaeff':'#e3f2fa';
     line(i,0,i+512,512,w,color);line(i,0,i-512,512,w,color);
    }
   }else if(t>=47&&t<=50){
    rect(0,0,512,512,'#fefefe');rect(18,18,476,476,'#222c3b');rect(30,30,452,452,'#f8f8fa');
    text(['50','100','150','PIT'][t-47],248,266,252,405,'#082139',1.48);
   }else if(t===53){
    rect(0,0,512,512,grad(['#7c95af','#365776','#203965','#456d8d','#6b93b7'],true));
    for(let j=0;j<8;j++){
     const y=rand()*512,r=5+rand()*34,col=pick(['#ffb85b70','#cfecff6b','#f5d2bc90','#cc88ce70','#2aeca974']);
     for(let i=0;i<320;i++){
      const x=rand()*512,dy=(rand()+rand()-1)*r;
      rect(x,y+dy,1+rand()*4,1+rand()*11,col);
     }
    }
    for(let j=0;j<16500;j++){
     const b=rand()>.48;
     rect(rand()*512,rand()*512,rand()*2+1,1+rand()*13,b?'#e9f4ff2a':'#06122356');
    }
   }else if(t===55){
    rect(0,0,512,512,grad(['#212946','#152034','#050918']));
    for(let i=0;i<3;i++){
     const x=80+164*i;
     c.fillStyle=i===1?'#f8dd68':'#ff336e';
     c.beginPath();c.moveTo(x,32);c.lineTo(x+78,256);c.lineTo(x,480);c.lineTo(x-78,256);c.fill();
     c.fillStyle='#201740';c.beginPath();c.moveTo(x,78);c.lineTo(x+59,256);c.lineTo(x,434);c.lineTo(x-59,256);c.fill();
     text('7',x-5,280,144,74,'#fff0ce',1.79);
    }
   }else if(t===51){
    rect(0,0,512,512,grad(['#36506a','#182635','#325170']));
    for(let y=14;y<510;y+=65)for(let x=18;x<512;x+=54){
     rect(x,y,42,45,t===51?'#b8ddff':t===53?'#485764':'#fff1be');
     rect(x+4,y+4,34,37,t===51?'#e9fdff':t===53?'#a4b6c7':'#fffeef');
    }
   }else if(t===56){
    rect(0,0,512,512,grad(['#ff3764','#83166e','#431654']));
    for(let i=0;i<80;i++){
     c.beginPath();c.strokeStyle='hsl('+(313+i*1.12)+',95%,'+(43+Math.sin(i*.33)*26)+'%)';c.lineWidth=7;
     for(let x=0;x<=512;x+=8)c.lineTo(x,i*8-60+42*Math.sin(x/99+i*.07));c.stroke();
    }
    for(let i=0;i<512;i+=4)rect(0,i,512,1,'#250a35a6');
   }else if(t===60){
    for(let x=0;x<8;x++)for(let y=0;y<4;y++)rect(x*64,y*128,64,128,(x+y)%2?'#fff':'#17202b');
   }else if(t===61||t===62){
    rect(0,188,512,324,grad(['#35452f','#152c25','#273829']));
    for(let n=0;n<3;n++)for(let i=0;i<60;i++){
     const x=rand()*512,y=85+n*135+rand()*92,h=160+rand()*65;
     c.fillStyle=pick(t===61?['#213d33','#354e37','#435534','#334533']:['#324831','#314f35','#4b633d','#224027']);
     c.beginPath();c.moveTo(x,y-51);c.lineTo(x-39,y+h);c.lineTo(x+39,y+h);c.fill();
     for(let j=0;j<45;j++){
      let f=rand();rect(x+(rand()-.5)*f*95,y-60+f*h,2+rand()*8,13+rand()*14,'#7c8c5438');
     }
    }
   }else rect(0,0,512,512,'#fff');
   if(t>=24&&t<=31||t>=64&&t<=69||t>=90){
    const patina=seededRandom(150+1897*t);
    for(let u=0;u<90;u++)rect(patina()*512,patina()*412,1+patina()*4,10+patina()*96,patina()<.53?'#0000030c':'#efddcb0c');
    for(let u=0;u<3800;u++)rect(patina()*512,patina()*512,1+patina()*3,1+patina()*3,patina()<.62?'#01081620':'#b6c9eb1c');
   }
   c.restore();
  }
 });
 tex.anisotropy=4;return tex;
}

function worldChunk(road,base,mat,flare){
 const id=road.index,[city,accent,second,light,style]=worldLocales[id],night=!light,dusk=light===1;
 const seed=(id+32)*90001+base+398,rand=seededRandom(seed),pick=a=>a[Math.floor(rand()*a.length)];
 const group=new T.Group(),mesh=new Batch(),halos=new Batch(),white=0xffffff,steel=night?0x57728b:0x8694a3,black=0x111c2b;
 const W=road.width,zone=road.zone(base+100),tunnel=zone==='tunnel',bridge=zone==='bridge',block=base/200,quay=road.quayBlock(base),port=road.quaySide;
 const urban=id<=8&&id!==7, water=[0,1,3,6,8,16,17].includes(id),forest=[10,11,18].includes(id);
 // Major landmarks have one fixed address. The larger skylines are placed in world coordinates.
 const palaceHere=block===({0:0,7:0,13:2})[id];
 const wheelHere=block===({1:2,4:2,15:0})[id];
 const iconHere=block===({3:4,6:3,11:6,12:10,14:0,16:1,17:8,18:15})[id];
 const tints=new Map(),pi=Math.PI,sin=Math.sin,cos=Math.cos;
 const clear=(s,x,r)=>!road.isClear||road.isClear(s,x,r);
 const P=(s,x,y)=>road.point(s,x,y);
 function q(a,b,c,d,col=white,t=63,fl=false,brightness=1){
  if(typeof CityLandscape!=='undefined'&&(t===61||t===62))return;
  let rgb=tints.get(col);
  if(!rgb){rgb=new T.Color(col);tints.set(col,rgb)}
  const g=t===-1?halos:mesh;
  const ix=g.v.length/3;
  g.v.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z);
  const r=rgb.r*brightness,v=rgb.g*brightness,h=rgb.b*brightness;
  // Baked contact shading and dusk highlights for the unlit, batched geometry.
  if(t!==-1&&t!==22&&t!==60&&t!==54&&t!==51&&t!==55&&t>21&&t<64){
   for(const p of [a,b,c,d]){
    const gain=p.y<.03?.47:p.y<1.5?.76:p.y>20?1.04:.94;
    g.c.push(r*gain,v*gain,h*gain);
   }
  }else g.c.push(r,v,h,r,v,h,r,v,h,r,v,h);
  let u=t%8/8+.0016,y=1-((t>>3)+1)/12+.0011,du=.1218,dv=.0811;
  if(fl){u+=du;du=-du}
  if(t===-1){u=0;y=0;du=1;dv=1}
  g.uv.push(u,y,u+du,y,u+du,y+dv,u,y+dv);
  g.ix.push(ix,ix+1,ix+2,ix,ix+2,ix+3);
 }
 const side=(s,n,x,y,h,col,t=63,flip=false)=>q(P(s,x,y),P(s+n,x,y),P(s+n,x,y+h),P(s,x,y+h),col,t,flip);
 const flat=(s,n,x,y,w,col,t=63)=>q(P(s,x,y),P(s,x+w,y),P(s+n,x+w,y),P(s+n,x,y),col,t);
 const front=(s,x,y,w,h,col,t=63,flip=false)=>q(P(s,x-w/2,y),P(s,x+w/2,y),P(s,x+w/2,y+h),P(s,x-w/2,y+h),col,t,flip);
 const halo=(s,x,y,w,h,c)=>front(s,x,y-h/2,w,h,c,-1);
 // Local frames keep larger props rigid even at hairpins.
 function frame(s,l){
  const p=P(s,l,0),a=road.at(s).a,X=cos(a),Z=sin(a);
  return (x,y,z)=>({x:p.x+x*X+z*Z,y,z:p.z+x*Z-z*X});
 }
 function box(f,x,y,z,w,h,d,color,t=63){
  let a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,m=y+h;
  const A=f(a,y,c),B=f(b,y,c),C=f(b,y,e),D=f(a,y,e),
        E=f(a,m,c),F=f(b,m,c),G=f(b,m,e),H=f(a,m,e);
  q(A,B,F,E,color,t);q(D,A,E,H,color,t,false,.76);q(B,C,G,F,color,t,false,.57);q(C,D,H,G,color,t,false,.68);
  q(E,F,G,H,color);if(y>1)q(A,B,C,D,color,63,false,.28);
 }
 function cord(a,b,c,w=.12){
  let u=w,v=w,z=0;
  if(Math.abs(b.y-a.y)>Math.hypot(b.x-a.x,b.z-a.z)){v=0;z=w*.32}
  q(a,b,{x:b.x+u,y:b.y+v,z:b.z+z},{x:a.x+u,y:a.y+v,z:a.z+z},c);
  if(!v)q(a,b,{x:b.x-w*.34,y:b.y,z:b.z+w},{x:a.x-w*.34,y:a.y,z:a.z+w},c);
 }
 function ring(f,x,y,z,r,R,h,c,n=10,t=63){
  for(let i=0;i<n;i++){
   const a=i*2*pi/n,b=(i+1)*2*pi/n;
   q(f(x+r*cos(a),y,z+r*sin(a)),f(x+r*cos(b),y,z+r*sin(b)),f(x+R*cos(b),y+h,z+R*sin(b)),f(x+R*cos(a),y+h,z+R*sin(a)),c,t,false,.77+.21*cos(a-1.1));
  }
 }
 function gantry(s,sign){
  const f=frame(s,0),gate=sign===id,h=gate?5.94:6.71,main=gate?.64:.35;
  for(let d of [-1,1]){
   let x=(W+.35)*d;
   box(f,x,0,0,main,h+2.12,.78,black);front(s-.43,x,0,.12,h+2.07,accent);
   if(gate){
    front(s-.46,d*(W*.77),h+.07,W*.41,2.02,white,60,d<0);
    for(let i=0;i<3;i++)front(s-.49,d*(W*.572+.18*i),h+.07,.092,2.02,i===0?white:accent);
   }
   for(let j=0;j<6;j++)cord(f(x-d*.27,j,-.33),f(x+d*.26,j+.89,-.33),steel,.065);
  }
  box(f,0,h,0,2*W+1.45,gate?2.3:1.88,.68,black);
  front(s-.4,0,h+.03,gate?W*1.13:W*1.23,gate?2.17:1.78,white,sign);
  for(let y of [h-.08,h+(gate?2.26:1.8)])front(s-.41,0,y,2*W+1.48,.085,accent);
  for(let j=-4;j<=4;j++){
   const x=j*W*.19;
   front(s-.26,x,h-.18,.75,.14,white);if(night||dusk)halo(s-.44,x,h-.18,2.7,1.6,0xffc6a6);
  }
 }
 if(base===0){
  gantry(0,19);
  // Clear sight lines from the coastal grid. Private circuits have a
  // secondary timing bridge, city starts use a cantilever sign at the curb.
  if(!urban||id===4||id===5)gantry(id===7?82:id===5?105:55,id);
  else{
   const pos=road.reverse?61:34+id%5*6,f=frame(pos,0),d=water?-port:1;
   box(f,d*(W+.69),0,0,.29,7.17,.29,steel);
   for(let y of [5.37,6.76])box(f,d*(W-3.01),y,0,8.09,.11,.28,steel);
   box(f,d*(W-3.03),5.25,0,7.77,1.68,.31,black);
   front(pos-.205,d*(W-3.03),5.31,7.63,1.57,white,id);
  }
  if(id===7){
   const f=frame(34,0);
   for(let side of [-1,1]){
    for(let k=-5;k<=5;k++){
     const z=6*k;
     box(f,side*(W+10),-.5,z,.51,9.52,.48,0x545763);
     cord(f(side*(W+10),9,z),f(side*(W+1.72),7.16,z),steel,.133);
     cord(f(side*(W+10),6.12,z),f(side*(W+1.72),7.16,z),steel,.122);
     if(k<5){
      q(f(side*(W+1.72),7.16,z),f(side*(W+10),6.12,z),f(side*(W+10),6.12,z+6),f(side*(W+1.72),7.16,z+6),0x8794a1);
      box(f,side*(W+1.72),7.11,z+3,.23,.48,6,k%2?0x293a51:0xe1ebf8);
     }
    }
   }
  }
 }
 if(!tunnel&&base>0&&base%1200===0&&base+200<road.len)gantry(base+82,20);
 for(let i=0;i<200;i+=5){
  const s=base+i,k=road.at(s+2.5).k;
  for(let d of [-1,1]){
   const x=W*d,near=x-.023*d;
   const tint=night?0x465376:dusk?0xa29394:0xc8cbd1;
   const deck=water&&d===port&&quay%3!==2,lip=deck?.68:.89;
   side(s,5,x,-.37,lip+.37,tint,23);
   flat(s,5,x,lip,.46*d,night?0x41516b:0xb7bfca);
   side(s,5,near,.065,.135,black);
   side(s,5,near,lip-.085,.078,i%10?accent:white);
   if((s+5*(d+1))%20===0&&!deck){
    const logo=[20,21,id,20,id,21][(Math.floor(s/20)+id+(d+1))%6];
    side(s,5,near,.205,.55,white,logo,d>0);
   }else{
    side(s+.04,.025,near,.03,lip-.145,0x252d3b);
    if(i%10)side(s+.24,.24,near,.55,.126,night?0xffc062:0xd3e3ec);
   }
   if(i%10===0&&(!deck||bridge)&&!tunnel&&(!urban||block%3===2)){
    side(s,10,x+.37*d,lip,1.78,night?0x616e84:0x9eacba,46);
    cord(P(s,x+.38*d,lip),P(s,x+.38*d,lip+1.86),steel,.09);
    side(s,10,x+.37*d,lip+1.78,.042,steel);
   }
   if(urban&&!deck&&!tunnel&&block%3!==2){
    side(s,5,x+d*.25,1.23,.088,steel);side(s,5,x+d*.24,1.33,.038,night?second:white);
    cord(P(s,x+d*.24,.6),P(s,x+d*.24,1.31),steel,.077);
   }
   if(!deck&&!bridge){
    flat(s,5,x+d*.19,-.22,d*28,urban?night?0x212b42:0x81808a:night?0x23302b:0x58723c);
    if(urban)flat(s,5,x+d*.66,-.15,d*4.52,night?0x697191:0xc4bfd0,23);
   }
   if(k*d<-.003&&i%15===0){
    cord(P(s,x+.18*d,.56),P(s,x+.18*d,1.26),steel,.081);
    front(s,x+d*.14,1.11,1.78,1.23,white,22,d>0);
    if(night)halo(s-.18,x,1.64,3.8,3.6,0xff5718);
   }
   if(!tunnel&&!bridge&&deck){
    // Mooring posts, rope and recessed promenade lamps.
    const xx=x+d*.56;
    flat(s,5,x,-.08,d*2.62,night?0x43495d:0xbaa789,23);
    side(s,5,x+d*2.61,-1.67,1.62,0x424652,33);
    if(i%10===0){
     const f=frame(s,xx);
     box(f,0,-.16,0,.2,1.34,.23,steel);
     box(f,0,1.18,0,.21,.11,.24,night?0x9effff:0xffc685);
     for(let n=0;n<4;n++){
      const rope=a=>P(s+a*2.5,xx,1.11-.18*sin(a*pi*.25));
      cord(rope(n),rope(n+1),steel,.041);
     }
     if(night)halo(s-.16,xx,1.23,1.65,1.26,0x145878);
    }
   }
   if(tunnel){
    const open=id===0&&d<0;
    if(open)box(frame(s,x+d*.87),0,0,0,1,7.3,.92,0x8f7063);
    else side(s,5,x+d*.91,0,7.6,id===0?0xbd947b:0x644876,33);
    side(s,5,x+d*.27,1.28,.24,accent);side(s,5,x+d*.56,1.78,.065,white);
    flat(s,4.5,d*W*.59,7.02,.57*d,0xfff4d3);
    if(i%10===0)halo(s,d*W*.59,7,5,2.3,second);
    if(!open){
     const f=frame(s,x+.7*d);
     box(f,0,0,0,.27,6.36,.29,steel);
     cord(f(0,5.96,0),f(-d*1.32,7.07,0),steel,.33);
     if(i%50===0){
      side(s+1.1,2.8,x+d*.7,2.22,1.6,white,22,d>0);
      front(s-.05,x-.58*d,4.13,.73,.73,0x52cfb6);front(s-.07,x-.58*d,4.26,.41,.45,white);
     }
    }
   }else if(i%40===0&&(night||dusk||urban||block%4===0)){
    let x2=x+d*.8,lamp=night||dusk||id===12;
    const f=frame(s,x2);
    box(f,0,0,0,.128,8.36,.13,steel);
    if(!urban&&night){
     box(f,0,7.85,0,2.03,1.34,.16,black);
     front(s-.13,x2,7.93,1.88,1.17,white,51);halo(s-.4,x2,8.42,8,6,0x88c6ff);
    }else{
     cord(f(0,7.9,0),f(-2.46*d,8.78,0),steel,.16);
     box(f,-2.72*d,8.61,0,1.25,.22,.48,steel);
     if(lamp){front(s-.27,x2-2.72*d,8.58,1.2,.14,white);halo(s-.49,x2-2.72*d,8.62,5.6,3.7,night?0x88d4ff:0xffcc78)}
    }
   }
  }
  if(tunnel){
   flat(s,5,-W-1.55,7.23,2*W+3.1,0x253242);
   front(s,0,7.06,W*2+2.27,.17,steel);
   if(i%50===0){
    front(s-.06,0,6.74,W*1.04,.39,steel);
    for(let x of [-W*.42,0,W*.42]){
     front(s-.12,x,6.01,1.18,.94,black);
     const f=frame(s-.15,x);
     for(let d of [-1,1])cord(f(.31*d,6.6,0),f(0,6.24,0),0x45ff87,.105);
     halo(s-.28,x,6.43,1.49,1.23,0x21af57);
    }
   }
   if(road.zone(s-2)!=='tunnel'){
    front(s-.04,0,7.21,W*2+8,5,0x97949c,33);
    front(s-.08,0,7.24,W*2+3,.26,accent);
    for(let d of [-1,1])front(s-.1,(W+2.2)*d,0,3.32,7.61,steel);
   }
  }
 }
 function tree(s,x,t,h){
  if(typeof CityLandscape!=='undefined'){(group.userData.plants ||= []).push([s,x,t,h]);return}
  const w=h*(t===44?.62:t===43?1.04:.91),f=frame(s,x);
  const col=night?0x617398:dusk?0xe6bcac:id===11||id===18?0xb0bfbd:white;
  if(!clear(s,x,1.06))return;
  for(let a of [-.54,.65]){
   let dx=.5*w*cos(a),dz=.5*w*sin(a);
   q(f(-dx,-.24,-dz),f(dx,-.24,dz),f(dx,h,dz),f(-dx,h,-dz),col,t);
  }
 }
 function pitLane(s,d,n){
  const x=(W+11.93)*d;
  if(!clear(s,x,10.22)||Math.abs(road.at(s).k)>.011)return;
  const f=frame(s,x),color=n%2===0?accent:second;
  // Three service bays, timing mezzanine, hospitality glass and a cantilevered roof.
  box(f,0,-.45,0,10.8,4.35,17.94,night?0x445476:0x8b959e,33);
  for(let j=-1;j<=1;j++){
   const z=5.75*j;
   box(f,-5.56*d,.01,z,.33,3.02,5.32,white,68);
   const pitFace=(a,b)=>f(-5.79*d,b,z+a);
   q(pitFace(-2.53,.32),pitFace(2.53,.32),pitFace(2.53,2.65),pitFace(-2.53,2.65),night?0xc8e3ff:0xb8bbbc,68);
   for(let off of [-1.41,1.41]){
    box(f,-6.86*d,.0,z+off,.62,1.1,.66,black);
    box(f,-6.86*d,.85,z+off,.66,.065,.68,white);
    box(f,-6.86*d,1.04,z+off,.72,.17,.72,color);
   }
   box(f,-6.07*d,3.13,z,1.52,.37,5.7,j===0?white:color);
   box(f,-7.27*d,.11,z-2,.82,.78,.9,black);
   box(f,-7.31*d,.84,z-2,.86,.16,.95,color);
   cord(f(-7.76*d,.12,z+2.6),f(-5.51*d,3.11,z+2.6),steel,.18);
  }
  box(f,0,3.77,0,12.4,.42,18,0x434c61);
  box(f,0,4.23,0,11.3,3.64,17.86,night?0x9ca5d9:0xf1f0f0,95);
  box(f,0,7.89,0,12.84,.34,18,night?0x7188a3:0xdee3e9);
  const sign=(u,v)=>f(-6.3*d,v,u);
  q(sign(-5.1,3.32),sign(5.1,3.32),sign(5.1,4.84),sign(-5.1,4.84),white,[20,21,id][n%3],d>0);
  for(let j=0;j<5;j++){
   const z=j*4.32-8.61;
   cord(f(-5.76*d,4.12,z),f(-5.76*d,8,z),steel,.15);
  }
  if(n%3===1){
   box(f,0,8.21,0,7.6,3.75,10.62,0xdae0e7,31);box(f,0,11.91,0,8.84,.29,11.97,color);
   cord(f(0,11,0),f(0,15.23,0),steel,.13);cord(f(-1.72,14,0),f(1.76,14,0),steel,.07);
  }
 }
 function grandstand(s,d){
  const x=(W+11)*d,f=frame(s,x);
  if(!clear(s,x,9.5)||Math.abs(road.at(s).k)>.012)return;
  const h=id===9?9.6:id===7?6.37:7.24;
  for(let i=-1;i<=1;i++){
   const z=i*10,seat=night?0x707391:dusk?0xac919e:0xaaaeb5;
   const A=f(-5*d,1.25,z-5),B=f(-5*d,1.25,z+5),C=f(5.5*d,h,z+5),D=f(5.5*d,h,z-5);
   q(A,B,C,D,seat,38);
   for(let row=0;row<7;row++){
    const ratio=(row+.47)/7,xx=(-5+10.5*ratio)*d,yy=1.15+(h-1.25)*ratio;
    q(f(xx,yy,z-5),f(xx,yy,z+5),f(xx,yy+1.52,z+5),f(xx,yy+1.52,z-5),night?0x9894bc:0xe0d8cb,39,row%2===1);
   }
   if(i===0){
    box(f,-5.23*d,1.19,0,.35,.74,28.8,black);
    for(let j=-1;j<=1;j++){
     const sig=(z,y)=>f(-5.44*d,y,z+9.6*j);
     q(sig(-4.65,1.22),sig(4.65,1.22),sig(4.65,1.89),sig(-4.65,1.89),white,[20,id,21][j+1],d>0);
    }
   }
   // Terrace end panels and rails close the wedge underneath the grandstand.
   if(i<0)q(A,D,f(5.5*d,0,z-5),f(-5*d,0,z-5),0x424a5c,33);
   if(i>0)q(B,C,f(5.5*d,0,z+5),f(-5*d,0,z+5),0x424a5c,33);
   q(D,C,f(5.5*d,0,z+5),f(5.5*d,0,z-5),steel,33);
   for(let j=1;j<7;j++){
    const a=j/7,u=(-5+a*10.5)*d,yy=1.27+(h-1.25)*a;
    q(f(u,yy,z-5),f(u,yy,z+5),f(u,yy+.105,z+5),f(u,yy+.105,z-5),j===4?accent:black);
   }
   box(f,0,0,z,10,1.25,9.98,steel);
   box(f,6*d,0,z-5,.33,h+2.41,.32,steel);
   cord(A,D,steel,.18);cord(B,C,steel,.18);
   if(id!==7){
    const tilt=id===12?2.85:.59;
    const a=f(-5.5*d,h+3.8+tilt*(i%2),z-5),b=f(-5.5*d,h+3.8-tilt*((i+1)%2),z+5),c=f(7*d,h+2.36,z+5),e=f(7*d,h+2.36,z-5);
    q(a,b,c,e,night?0x34445d:0x727e8b,33);
    q(a,b,{...b,y:b.y-.42},{...a,y:a.y-.42},accent);
    cord(a,e,black,.18);cord(a,f(6*d,h*.72,z-5),steel,.245);
    for(let j=0;j<5;j++){
     const u=(-5.15+2.28*j)*d,v=h+2.7-.16*j;
     cord(f(u,v,z-5),f(u,v,z+5),j%2===0?steel:0x49586a,.113);
    }
    if(night)cord(f(-5*d,h+2.62,z-5),f(-5*d,h+2.62,z+5),0xeeeeff,.18);
   }
  }
 }

 // A podium recessed behind a colonnade, with separate shopfronts and canopies.
 // Keep its details off the main layout RNG to avoid moving nearby landmarks.
 // The ground floor is set back from the column line. Each bay has a real
 // display recess, structural returns, a transom, weather seals and sill.
 function podium(f,d,R,H,build,kind,stone,trim,lobby,turn,shopRand){
  const old=build==='old',brick=build==='brick',arcade=id===4||id===5;
  const dark=0x111924,alum=night?0x49505d:0x6c7076;
  const bronze=night?0xb1824b:0xb18e65,pearl=night?0x495262:0x948675;
  const post=brick?0x886454:old?stone:kind%2===0?trim:alum;
  const pin=old||arcade?bronze:id===1||id===3?0x88aec0:0x878989;
  const led=night?arcade?0xffedbe:0xa4d6ea:0xd5cebf;
  const shops=old?[65,64,69,64,65]:brick?[68,65,68,69,65]:
   id===5?[65,64,67,69,64]:id===4?[67,64,68,65,67]:id===1||id===3?[66,68,68,64,66]:[68,65,64,68,69];
  const projection=kind===3||old?1.56:2.14;
  const sill=R-.2;
  const Q=(u,z,y,U,Z,Y,tile=63,c=white,l=1)=>q(f(u,y,z),f(U,y,Z),f(U,Y,Z),f(u,Y,z),c,tile,d>0,l);
  const front=(u,z,y,w,h,tile=63,c=white,l=1)=>Q(u,z,y,u,z+w,y+h,tile,c,l);
  const cap=(u,y,z,w,l,tint,brightness=1)=>q(f(u,y,z),f(u+w,y,z),f(u+w,y,z+l),f(u,y,z+l),tint,63,false,brightness);
  const lit=night?.82:.66;
  // Gravel plinth, canopy soffit and strip of recessed lighting.
  box(f,0,-.34,0,R*2+.45,.47,H*2+.43,pearl,23);
  box(f,0,.11,0,R*2-.91,lobby-.45,H*2-.78,dark);
  box(f,0,lobby-.42,0,R*2+.75,.55,H*2+.72,stone,23);
  const bays=H>9.7?4:3,span=H*2/bays,entrance=kind%bays;
  for(let j=0;j<bays;j++){
   let p=-H+span*j,t=p+span;
   const door=entrance===j,closed=!door&&kind===2&&j===1,shade=door?.54:closed?.33:lit;
   const g=door?sill-.21:sill;
   front(g,p,.12,span,lobby-.52,closed?33:shops[(turn+j)%5],white,shade);
   if(door){
    for(let k of [-1,1]){
     const z=p+span*(.5+k*.25);
     Q(R+.2,z,.15,g,z,lobby-.38,23,stone);
     box(f,g+.095,.17,z,.14,2.78,.12,pin);
     box(f,g+.18,.91,p+span*.5+k*.13,.084,.63,.046,bronze);
    }
    box(f,g+.105,.13,p+span*.5,.09,2.68,.083,dark);
    box(f,g+.19,2.82,p+span*.5,.35,.19,span*.52,pin);
    cap(g+.4,.141,p+span*.33,1.03,span*.34,dark);
   }else{
    // Metal display framing. Different depths keep mullions from sliding on the glass.
    for(let k=1;k<=3;k++){
     let z=p+span*k/4;
     Q(R+.01,z,.15,g,z,lobby-.39,63,alum);
     front(R+.02,z-.033,.15,.066,lobby-.53,63,pin);
    }
    front(R+.005,p,2.67,span,.084,63,dark);
    box(f,R+.11,.09,p+span*.5,.62,.39,span,post,brick?34:23);
    cap(sill,.486,p,.63,span,pin);
    if(!closed&&shopRand()<.7){
     for(let k=1;k<=3;k++){
      const z=p+span*k/4;
      front(R+.064,z-.28,.48,.55,.24+shopRand()*.32,63,dark);
      front(R+.073,z-.18,1.9,.36,.041,63,led);
     }
    }
   }
   cap(R+.35,lobby-.57,p+.39,.24,span-.78,led,1.3);
   if(old&&kind!==2){
    // Segmented canvas awnings with side gussets and paired iron supports.
    const w=R+projection;
    q(f(w,2.72,p+.22),f(w,2.72,t-.22),f(R+.18,3.58,t-.22),f(R+.18,3.58,p+.22),id===0?0xe8dbd7:0x61554e,id===0?71:63);
    front(w,p+.22,2.51,span-.44,.215,id===0?71:63,id===0?0xd8cdc1:0x47403c);
    for(let z of [p+.23,t-.23]){
     cord(f(w,2.69,z),f(R,2.1,z),dark,.053);
     q(f(w,2.73,z),f(R,2.73,z),f(R,3.58,z),f(w,2.73,z),id===0?0x873132:0x594438);
    }
   }
  }
  const entryZ=-H+(entrance+.5)*span;
  for(let j=0;j<=bays;j++){
   const z=-H+j*span;
   box(f,R+.09,.08,z,.74,lobby-.33,.43,post,brick?34:23);
   box(f,R+.12,.06,z,.87,.58,.62,stone,23);
   if(old||brick)box(f,R+.12,lobby-.96,z,.98,.31,.66,stone);
   if(kind===1||kind===4)front(R+.47,z-.031,.72,.062,2.85,63,pin);
  }
  // The return elevation has service doors as well as windows.
  for(let i=0;i<3;i++){
   const r=R*2/3,x=-R+i*r;
   q(f(x,.13,-H),f(x+r,.13,-H),f(x+r,lobby-.38,-H),f(x,lobby-.38,-H),white,i===0?33:shops[(turn+i+3)%5],false,.6);
   box(f,x,.15,-H,.35,lobby-.54,.42,post);
   box(f,x+r*.5,.13,-H-.03,r,.31,.15,stone);
  }
  const e=R+projection,soffit=lobby-.56;
  if(!old||kind===2){
   const big=kind===4||kind===3;
   const z0=big?-H:entryZ-span*.65,extent=big?H*2:span*1.3;
   box(f,R+projection*.45,soffit-.27,z0+extent*.5,projection*1.13,.25,extent,brick?alum:post);
   front(e+.06,z0,soffit-.29,extent,.24,63,pin);
   if(night)front(e+.061,z0,soffit-.36,extent,.064,63,led);
   if(!big)for(let k of [z0+.28,z0+extent-.28])cord(f(e-.02,soffit-.23,k),f(R+.13,soffit+.53,k),alum,.05);
   else for(let k=0;k<=bays;k++)box(f,e-.29,.12,-H+k*span,.27,soffit-.27,.29,alum);
  }
  // Avoid cloning a shop name down the entire street or across the road.
  if(turn%8===2||turn%8===7&&arcade){
   const label=[72,73,74,75,76,77,78,78,79][id];
   if(label!==undefined){
    const w=arcade?7.33:5.28;
    const z=Math.max(-H+.34,Math.min(H-w-.34,entryZ-w*.5));
    box(f,R+.49,lobby-.76,z+w*.5,.73,1.15,w+.23,dark);
    front(R+.87,z,lobby-.68,w,1,label,white,night?1.12:.72);
   }
  }
  const styles=[[80],[81,82,89],[],[82,89],[83,88,82,89],[84,85,82,84],[86,80],[],[87,86]];
  if(styles[id]?.length&&(arcade?turn%5===1||turn%5===4:turn%7===1)){
   const list=styles[id],tile=list[(Math.floor(turn/2)+kind)%list.length];
   const width=arcade?1.98:1.21,height=arcade?5.6+shopRand()*2:3.56+shopRand()*.86;
   const pos=R+1.34+width*.5,z=-H+.78+shopRand()*.81,y=lobby+.44;
   for(let h of [y+.39,y+height-.55])box(f,R+.78,h,z,2.58,.11,.12,alum);
   box(f,pos,y-.125,z,width+.16,height+.25,.37,dark);
   const panel=(a,b)=>f(pos+a*width*.5,y+b*height,z-.202);
   q(panel(-1,0),panel(1,0),panel(1,1),panel(-1,1),white,tile,d>0,night?1.29:.82);
   if(night){
    const k=(a,b)=>f(pos+a*width,y+height*b,z-.29);
    q(k(-1.5,-.38),k(1.5,-.38),k(1.5,1.38),k(-1.5,1.38),tile===81?0x033647:tile===85||tile===88?0x6a310e:0x54112f,-1);
   }
  }
 }
 // Commercial, industrial and residential massing. Floor heights are in
 // metres, so a low shop block and a tall hotel share a believable scale.
 function tower(s,d,far=0){
  const turn=Math.floor(s/25)+(d>0?2:5)+id*8;
  const local=seededRandom(144171+Math.floor(s)*7919+d*13513+id*971);
  const choose=a=>a[Math.floor(local()*a.length)];
  const kind=(turn+Math.floor(local()*3)+Math.floor(s/65))%6;
  const slope=id===5&&block%6>=2&&block%6<=4;
  const old=[0,2,13,7].includes(id)||slope||(id===6&&kind===5);
  const brick=id===8&&turn%4!==0,arcade=id===4||id===5;
  const build=old?'old':brick?'brick':'new';
  const atFeature=Math.abs(s-base-120)<34;
  if(!far&&atFeature&&((d<0&&(iconHere||wheelHere))||(d>0&&palaceHere)))return;
  const H=(far?9.:id===8?10.8:old?6.92:7.84)+local()*(far?4:3.34);
  const R=(old?6.24:far?10.8:7.53)+local()*2.35;
  const X=W+R+far+(old?6.19:6.84)+local()*3.2;
  if(!clear(s,X*d,Math.hypot(R+1.04,H+.73)))return;
  if(!far&&!clear(s,d*(X-R-2),H*.29))return;
  const basis=frame(s,X*d),f=(u,y,z)=>basis(-d*u,y,z);
  const hotel=!old&&!brick&&(arcade||kind===4&&night);
  const stone=old?(slope?choose([0xad9075,0xa97364,0x757675]):choose([0xd4b897,0xf4e5d1,0xb2977b,0xc09671,0xd5c2b3])):brick?0xb3836a:
   night?choose([0x474655,0x615564,0x393345,0x63575b,0x68636c]):choose([0xc1babc,0x8f929b,0x9e908b,0xd5c4b8]);
  const steel=night?0x334150:0x596474,trim=old?0xd8bf9e:brick?0xae8366:hotel?0xad8e71:night?0x61687a:0xa3a6ab;
  const shadow=night?0x181926:0x212b34,bright=night?0xacc6ca:0xe1d9c8;
  const tile=old?choose(id===0?[28,29,28,31]:[29,28,30]):brick?94:
    hotel?choose(id===5?[93,25,90,90]:[90,93,25,90]):night?choose([27,25,92,25]):dusk?choose([24,26,91,91]):24;
  const rows=old?3+turn%4:brick?4+turn%3:id===6?((kind+1)%3)+3:id===1?6+turn%5:id===4?6+turn%4:5+turn%4;
  const floor=old?3.1+local()*.45:brick?3.47:3.31+local()*.29;
  const bands=old||brick?1:far?1+Math.floor(local()*3):
   id===6||id===14||id===17?(kind%3===1?2:1):
   (kind===0||kind===2||kind===3||turn%4===3)?2:1;
  const lobby=far?-.42:(old?4.25:4.62)+local()*.53;
  const top=lobby+rows*floor*bands;
  const pot=(u,y,z,w)=>{
   box(f,u,y,z,.51,.34,w,0x774632);
   box(f,u,y+.33,z,.61,.42,w*1.06,night?0x607262:0x789353,45);
  };
  const wing=kind===3||kind===5;
  // Give each city's pavement a local rhythm. Galleries sit outside the retail
  // glazing, with solid soffits that catch light from below and shade the doors.
  if(!far&&clear(s,d*(X-R-1.48),2.08)){
   const face=R+2.42,len=H*2+.28;
   if(id===1&&kind!==2){
    for(let j=0;j<Math.min(3,bands+1);j++){
     const y=lobby+floor*(j*3+1);
     box(f,R+.85,y,0,2.44,.51,len,0xb0b7b8);
     box(f,R+2.11,y+.39,0,.42,.75,len,0x333f46);
     for(let i=-3;i<=3;i++){
      let p=i*H*.276;
      box(f,R+2.21,y+.82,p,.91,.63+.49*local(),1.75+local(),0x546b36,45);
      if((i+j)%2===0)box(f,R+2.41,y-.42,p,.52,1.32,1.64,0x3b623d,45);
     }
     box(f,R+2.06,y-.065,0,.06,.084,len,0xffdc91);
    }
   }else if(id===4){
    let wide=kind%2?4.06:2.77,end=R+wide;
    box(f,R+wide*.5,3.73,0,wide,.6,len,0x493140);
    for(let k of [3.74,4.07,4.43])box(f,end,k,0,.096,.108,len,kind%3?0xffb65c:0xff3778);
    for(let k=-6;k<=6;k++){
     box(f,end+.12,3.96,H*k/6,.146,.14,.146,0xffefd4);
     if(k%2===0)box(f,end-wide*.5,3.68,H*k/6,wide,.066,.082,0xffd786);
    }
    if(kind%2)for(let m of [-1,1]){
     box(f,end-.33,0,m*H*.87,.63,3.75,.64,0x916c47,33);
     for(let y of [.35,3.23])box(f,end-.33,y,m*H*.87,.85,.23,.87,0xf0bf69);
    }
   }else if(old||id===6){
    const col=id===6?0xedeae4:stone;
    box(f,R+1.17,lobby-.54,0,2.87,.48,len,col);
    for(let k=-2;k<=2;k++){
     const a=k*H*.47;
     box(f,face-.12,0,a,.48,lobby-.47,.58,col,34);
     box(f,face-.12,.02,a,.78,.47,.84,trim);
     box(f,face-.12,lobby-1.05,a,.79,.29,.89,trim);
     if(k<2){
      const span=H*.47;
      for(let i=0;i<8;i++){
       const q0=i*pi/8,q1=(i+1)*pi/8;
       const p=(ang,r)=>f(face+.17,lobby-1.75+r*1.17*sin(ang),a+span*(.5-.5*r*cos(ang)));
       q(p(q0,.8),p(q1,.8),p(q1,1.),p(q0,1.),col);
      }
     }
    }
   }else if(id===8){
    for(let j=1;j<5;j++){
     const y=lobby+j*floor;
     box(f,R+1.07,y,1,2.3,.17,5.7,steel);
     for(let a=0;a<6;a++)cord(f(R+2.18,y,-1.8+a*1.1),f(R+2.18,y+.94,-1.8+a*1.1),steel,.065);
     cord(f(R+2.18,y+.95,-1.8),f(R+2.18,y+.95,3.75),steel,.088);
     if(j>1)for(let i=0;i<9;i++)box(f,R+1.26,y-i*floor/9,3.41-i*.5,1.54,.085,.48,steel);
    }
   }
  }
  if(!far)podium(f,d,R,H,build,kind,stone,trim,lobby,turn,local);
  else box(f,0,-6,0,R*2,5.62,H*2,steel,33);
  let r=R,h=H;
  for(let i=0;i<bands;i++){
   const y=lobby+i*rows*floor,Y=y+rows*floor;
   if(i>0){r-=wing?1.45:.66;h-=kind===0?1.79:.49}
   // Chamfer the glass corners. Shared sun-facing and shaded elevations meet on a bevel.
   const bevel=old||brick?.13:kind===0?1.76:kind===1?.6:kind===4?2.26:.37;
   const outline=[[r,-h+bevel],[r,h-bevel],[r-bevel,h],[-r+bevel,h],[-r,h-bevel],[-r,-h+bevel],[-r+bevel,-h],[r-bevel,-h]];
   const facade=old?stone:brick?0xddc7bb:night?choose([0xcad8ea,0xe0cfbf,0xbbc3db,0xf2e9d6]):choose([0xd1c3bd,0xb5b6c3,0xd9d8dc]);
   for(let j=0;j<8;j++){
    const [x1,z1]=outline[j],[x2,z2]=outline[(j+1)%8],c=j%2;
    q(f(x1,y,z1),f(x2,y,z2),f(x2,Y,z2),f(x1,Y,z1),c?trim:facade,c?63:tile,i%2===1,[.91,.88,.68,.56,.61,.72,.84,.68][j]);
    q(f(x1,Y,z1),f(x2,Y,z2),f(0,Y,.001),f(0,Y,0),steel);
   }
   if(far){
    box(f,0,Y-.47,0,r*2+.09,.49,h*2+.09,steel);
    continue;
   }
   if(i&&wing){
    box(f,0,y-.84,0,r*2+2.9,.55,h*2+1.23,trim);
    for(let k=-1;k<=1;k++)pot(r+.71,y-.14,k*h*.62,2.91);
   }
   const fins=old?4:brick?6:kind===1||kind===5?7:kind===0?4:3;
   for(let j=0;j<=fins;j++){
    const z=(h-bevel)*(j*2/fins-1);
    const bw=brick?.58:old?.37:kind===0?.44:.22;
    box(f,r+.13,y,z,.51,Y-y,bw,brick?0xb39785:old?stone:trim,brick?34:23);
    if(!old&&!brick&&j%3===0)cord(f(r+.414,y,z+.041),f(r+.414,Y,z+.041),hotel?0xd29d57:bright,.055);
   }
   // Deep vertical pilasters on the side return and a recessed lift core.
   for(let k=-2;k<=2;k++){
    const x=(r-bevel)*k*.49;
    box(f,x,y,-h-.1,brick?.61:.29,Y-y,.39,old?stone:trim,brick?34:23);
   }
   if(!old&&!brick&&wing){
    box(f,-r*.47,y,-h-.18,3.01,Y-y+.86,.95,steel,33);
    for(let k of [-1,1])box(f,-r*.47+k*1.54,y,-h-.43,.24,Y-y+1.02,.92,trim);
   }
   for(let j=0;j<=rows;j++){
    const level=y+floor*j;
    const band=j===rows||kind===0&&j%3===0||old&&j%2===0;
    const z=h-bevel,step=band?.43:.17,deep=band?.86:.43;
    if(j!==0){
     box(f,r+.09,level-step,0,deep,step,z*2+.25,band?trim:steel);
     const reveal=r+.037;
     q(f(reveal,level-step-.29,-z),f(reveal,level-step-.29,z),f(reveal,level-step,z),f(reveal,level-step,-z),shadow,63,false,.52);
     if(band)box(f,0,level-step,-h-.11,(r-bevel)*2+.34,step,deep,trim);
    }
    if(j===rows)break;
    // Cantilevered balconies. Railings, return posts, plants and balcony
    // ceilings belong to the same opaque batch as the window behind them.
    if(old||!brick&&kind===4&&j<6){
     const width=z*(kind%2?.78:1.55),origin=kind%2?(j%2?1:-1)*z*.49:0;
     const edge=r+1.52;
     box(f,r+.72,level-.1,origin,1.76,.22,width+.21,trim);
     for(let k of [.36,.96])cord(f(edge,level+k,origin-width*.5),f(edge,level+k,origin+width*.5),shadow,.053);
     const count=kind%2?5:9;
     for(let k=0;k<=count;k++)cord(f(edge,level+.09,origin+width*(k/count-.5)),f(edge,level+.98,origin+width*(k/count-.5)),shadow,.051);
     for(let k of [-1,1])cord(f(edge,level+.96,origin+k*width*.5),f(r,level+.96,origin+k*width*.5),shadow,.054);
     if(local()>.28)pot(edge-.41,level+.12,origin+(local()-.5)*width*.57,1.79);
    }else if(brick&&j>0&&kind!==4){
     const start=j%2?1:-1;
     const z0=h*.39*start;
     box(f,r+.76,level-.12,z0,1.54,.23,3.3,steel);
     cord(f(r+1.52,level+.88,z0-1.63),f(r+1.52,level+.88,z0+1.63),shadow,.068);
     for(let k=-2;k<=2;k++)cord(f(r+1.52,level,z0+k*.81),f(r+1.52,level+.88,z0+k*.81),shadow,.061);
     if(j>1){
      const t=z0-start*1.55;
      for(let x of [r+.43,r+1.44]){
       cord(f(x,level,t),f(x,level-floor,-t),steel,.18);
       cord(f(x,level+.88,t),f(x,level+.88-floor,-t),shadow,.085);
      }
      for(let k=0;k<13;k++){
       const z=t*(1-k/6.5),y=level-floor*k/13;
       q(f(r+.43,y,z),f(r+1.44,y,z),f(r+1.44,y,z-t/6.5),f(r+.43,y,z-t/6.5),steel);
       if(k%3===0)cord(f(r+1.44,y,z),f(r+1.44,y+.89,z),shadow,.052);
      }
     }
    }else if(kind===1&&j<=3){
     for(let k=0;k<3;k++)box(f,r+.26,level+floor-.54-k*.23,0,.94,.081,z*2,steel);
    }
   }
   if(arcade&&kind===2&&!i){
    box(f,r*.18,y+.72,-h-.48,5.84,8,.66,shadow);
    const X=r*.18;
    q(f(X-2.76,y+.9,-h-.84),f(X+2.76,y+.9,-h-.84),f(X+2.76,y+8.55,-h-.84),f(X-2.76,y+8.55,-h-.84),white,id===4?55:56);
   }
   if(hotel&&kind%2===1)for(let k of [-1,1])cord(f(r+.53,y,(h-bevel)*k),f(r+.53,Y,(h-bevel)*k),kind===3?second:0xf4b273,.108);
  }
  // Roof parapets, chimney pots, mechanical plant and slender mast silhouettes.
  if(old){
   const clay=kind%2===0?0x884735:0xb86443;
   for(let k of [-1,1]){
    q(f(k*r,top,-h),f(k*r,top,h),f(0,top+2.67,h),f(0,top+2.67,-h),clay,33);
    q(f(-r,top,k*h),f(r,top,k*h),f(0,top+2.67,k*h),f(.001,top+2.67,k*h),0xd5ae90,32);
    box(f,r*.42,top+.1,k*h*.62,.86,2.92,.83,0xbba08e);
    box(f,r*.42,top+2.9,k*h*.62,1.06,.24,1.01,trim);
   }
  }else{
   box(f,0,top-.11,0,2*r+.68,.67,2*h+.58,trim);
   box(f,-r*.23,top+.51,0,r*.78,2.16,h*.91,steel,33);
   if(!far){
    for(let j=-1;j<=1;j++)box(f,r*.48,top+.53,h*.57*j,2.1,1.22,2.94,0x848a8e,33);
    if(brick&&kind%2===0){
     ring(f,-r*.26,top+.54,-h*.61,.94,.6,7.31,0xab735e,10,34);
     ring(f,-r*.26,top+7.65,-h*.61,.65,.65,.39,steel,10);
    }else if(local()>.46){
     const tip=top+6+local()*7;
     box(f,0,top,0,.18,tip-top,.2,steel);
     for(let k of [-1,1])cord(f(0,tip-1,0),f(0,top,3*k),steel,.055);
     if(night)box(f,0,tip,0,.28,.23,.26,0xe43e27);
    }
   }
  }
 }
 const palms=[0,1,3,4,5,6,13,14,16].includes(id),green=forest||id===15||id===17;
 if(!tunnel&&!bridge)for(let d of [-1,1]){
  const open=water&&d===port&&quay%3!==2;
  const pit=!block&&d>0&&[7,9,10,11,12,17].includes(id);
  const stands=(!block||block%4===1||id===7&&block%2===0)&&!urban&&id!==14&&id!==15&&id!==18&&id!==11&&!(id===17&&d<0)&&!(id===13&&block===0&&d===1);
  if(open)continue;
  if((forest&&block%3===2||id===5&&block%4===3)&&d===(block%2===0?-1:1)){
   // A jagged raised rock bank behind the barriers.
   for(let j=0;j<200;j+=5){
    const s=base+j,t=s+5,flank=u=>3.74+1.65*sin(.06*u)+.43*cos(u*.31);
    const a=P(s,d*(W+1.87),-.15),b=P(t,d*(W+1.87),-.15);
    const c=P(t,d*(W+6.21),flank(t)),g=P(s,d*(W+6.21),flank(s));
    q(a,b,c,g,id===5?0x64779a:0xa2ab99,52);q(g,c,P(t,d*(W+8.2),flank(t)+.96),P(s,d*(W+8.2),flank(s)+.96),id===5?0x586686:0xa2b39a,45);
   }
  }
  if(urban||id===14||id===13&&block%4===2||id===17&&block%5===2){
   const plots=seededRandom(2984+block*839+d*33+id*984);
   for(let x=11+plots()*4,j=0;x<193;j++){
    const site=base+Math.round(x);
    if(j===0||plots()>(id===6?.27:id===8?.19:.08))tower(site,d);
    if(j%2===0)tower(site+1,d,34+plots()*16);
    x+=id===8?27+plots()*9:22.5+plots()*5.6;
    if(plots()<.14)x+=7.3;
   }
  }else{
   if(pit){for(let j=0;j<10;j++)pitLane(base+12+j*18,d,j)}
   else if(stands)for(let j=0;j<5;j++)grandstand(base+19+38*j,d);
   if(green){
    for(let j=0;j<8;j++){
     let s=base+25*j+12.5,x=(W+22+rand()*9)*d;
     if(clear(s,x,13)){
      let h=(forest?22:13)+rand()*7;
      front(s,x,-4,26,h,light===1?0xd6b2a0:0xadbeab,61);
      side(s-12.5,25,x,-3,h,light===1?0xd6b2a0:0xd3dbcb,62);
     }
    }
   }
  }
  for(let j=0;j<(green?28:10);j++){
   let n=green?28:10,s=base+(j+.15+rand()*.7)*200/n;
   let t=palms?43:id===15?42:forest&&id!==10?40:id===2?44:41;
   let h=green?7+rand()*13:6.2+rand()*5.8;
   if(!green&&urban&&rand()<.23)continue;
   if(stands||pit){tree(s,(W+22+rand()*7)*d,t,h);continue}
   if((iconHere||wheelHere)&&d<0&&s-base>57&&s-base<159&&[15,18,11].includes(id))continue;
   tree(s,(W+3.3+rand()*(green?11:4))*d,t,h);
  }
 }
 // Distinct roadside silhouettes. Each frame is expressed in local lateral,
 // vertical and forward metres; no camera-locked buildings.
 function ship(s,d,variant,reach=20,scale=1){
  const x=d*(W+reach);
  if(!clear(s,x,12.6*scale))return;
  const basis=frame(s,x),yaw=.11*sin(s*.21),a=cos(yaw),b=sin(yaw);
  const f=(x,y,z)=>basis(scale*(a*x+b*z),(y+1.68)*scale-1.68,scale*(a*z-b*x));
  const tint=night?0x91a3ba:0xeadfce;
  const hull=[[-9,3],[-8.8,-3],[6,-3],[9.7,-1.9],[12,0],[9.7,1.9],[6,3]];
  for(let j=0;j<hull.length;j++){
   const [z,a]=hull[j],[k,b]=hull[(j+1)%hull.length];
   q(f(a*.71,-1.86,z*.87),f(b*.71,-1.86,k*.87),f(b,.85,k),f(a,.85,z),tint,63,false,.76+.2*sin(j));
   cord(f(a,.62,z),f(b,.62,k),black,.14);cord(f(a,1.28,z),f(b,1.28,k),tint,.042);
   q(f(a,.85,z),f(b,.85,k),f(.01,.85,0),f(0,.85,0),tint);
   cord(f(a,.79,z),f(a,1.28,z),tint,.052);
   cord(f(a*.75,-1.27,z*.899),f(b*.75,-1.27,k*.899),0x173953,.162);
  }
  for(let e of [-1,1])for(let j=0;j<7;j++){
   const z=j*1.84-7.1;box(f,2.79*e,.02,z,.09,.28,.76,0x213651);
   cord(f(3.01*e,.87,z),f(3.01*e,1.3,z),tint,.038);
  }
  for(let n=0;n<7;n++){
   const z=-7.9+n*2.42;
   box(f,0,-1.59,z,5.42+rand()*1.84,.04,2.1,0x162331);
  }
  if(variant){
   box(f,0,.83,0,4.65,1.2,5.6,tint);
   box(f,0,1.42,0,4.71,.44,5.74,white,95);
   box(f,0,2.04,0,5,.11,6.31,tint);
   for(let n of [-1,1]){
    cord(f(0,12.11,0),f(n*2.84,.88,4.76),tint,.037);
    cord(f(0,12.11,0),f(n*2.84,.88,-4.76),tint,.037);
    cord(f(0,8.44,0),f(n*1.85,8.44,0),tint,.048);
   }
   if(night||dusk)halo(s-.18,x,18.65*scale-1.68,1.4,1.4,0xe43219);
   box(f,0,2,0,.135,15,.135,0xe1e2d9);
   q(f(0,2.1,0),f(-.15,2.3,8),f(-.08,9,4.5),f(0,17,0),tint);
   q(f(0,2.1,-.2),f(.16,2.4,-7.8),f(.17,6.9,-4.6),f(0,16,-.2),accent);
   cord(f(0,17,0),f(0,.8,-8.2),tint,.035);
   cord(f(0,17,0),f(0,.8,11.27),tint,.035);
   cord(f(0,6,0),f(0,.85,-8.41),black,.046);
   for(let j=0;j<6;j++)cord(f(.03,2.1+2*j,0),f(-.13,2.19+2*j,8-j*1.12),0x998277,.033);
  }else{
   for(let n=0;n<3;n++){
    let y=.86+n*1.72,w=5.3-.84*n,z=11-n*2.45;
    box(f,0,y,-1,w,1.5,z,tint);box(f,0,y+.52,-1,w+.18,.75,z+.2,0xc2e4f9,95);
    box(f,0,y+1.49,-1,w+.7,.22,z+1.3,tint);
    box(f,0,y+1.39,-1,w+.52,.067,z+1.18,night?0xffbf58:0xe59447);
    for(let j of [-1,1])box(f,j*w*.41,y+1.64,-1.28-z*.47,.52,.31,1.28,0x4b5f72);
    for(let j=0;j<5;j++)cord(f(w*.53,y+.43,z*(j/5-.5)-.55),f(w*.53,y+1.29,z*(j/5-.5)-.55),0xffdb88,.09);
    for(let e of [-1,1]){
     const eX=e*(.5*w+.32);
     cord(f(eX,y+2.12,-1.5-z*.5),f(eX,y+2.12,z*.5-.4),tint,.044);
     for(let j=0;j<=4;j++)cord(f(eX,y+1.6,-1.5-z*.5+j*(z+1)*.25),f(eX,y+2.12,-1.5-z*.5+j*(z+1)*.25),tint,.04);
    }
   }
   ring(f,0,6.43,-.9,.58,.42,.76,tint,8);ring(f,0,7.18,-.9,.42,.03,.19,tint,8);
   cord(f(0,6,-.6),f(0,9.7,-1.4),tint,.18);cord(f(-1.5,7,-.93),f(1.5,7,-.93),tint,.17);
   if(night||dusk)halo(s-1.3,x,11.33*scale-1.68,1.7,1.7,0xff5438);
  }
 }
 function wheel(s,d,r){
  let x=d*(W+r+8);
  if(!clear(s,x,r+2))return;
  const f=frame(s,x),h=r+4;
  box(f,0,-2.1,0,r*1.44,2.35,10.7,steel);
  const seat=(a,R,z)=>f(R*cos(a),h+R*sin(a),z+R*cos(a)*.29);
  for(let z of [-1.3,1.3]){
   for(let e of [-1,1])cord(f(0,h,z),f(e*r*.42,0,e*2+z),0xe1d6c8,.92);
   for(let j=0;j<48;j++){
    let a=j*pi/24,b=(j+1)*pi/24;
    cord(seat(a,r,z),seat(b,r,z),night?0xf078ff:0xe54d45,.34);
    cord(seat(a,r-1.7,z),seat(b,r-1.7,z),0xf2ddd8,.19);
    cord(seat(a,r,z),seat(b,r-1.7,z),0xb8bbc7,.135);
    if(j%2===0)cord(seat(a,r-1.7,z),f(0,h,z),night?0xffb2d4:0x786e70,.09);
    if(z>0&&j%2===0){
     const dx=r*cos(a);box(f,dx,h+r*sin(a)-1,dx*.29,1.8,2.3,3.55,j%4===0?accent:second);
     box(f,dx,h+r*sin(a)-.55,dx*.29,1.89,1.16,3.62,night?0xafffff:0x2e3c59);
     if(night)halo(s+dx*.29-2,x+dx,h+sin(a)*r,4,4,j%4===0?accent:second);
    }
   }
  }
  box(f,0,h-1.54,0,3.1,3.08,4.12,accent);
 }
 function palace(s,d,kind){
  let x=d*(W+19);
  if(!clear(s,x,16.5))return;
  let f=frame(s,x),classic=kind===0,civic=kind===7;
  let paint=classic?0xffdbac:civic?0xded8c8:0xecbe82;
  box(f,0,-1,0,14,13,26,paint,classic?28:29);
  for(let z=-11;z<=11;z+=2){
   box(f,-d*7.96,0,z,.68,11.7,.7,paint);
   box(f,-d*7.96,10.6,z,1,.32,1,paint);
  }
  box(f,0,11,0,17.6,.82,27.5,paint);
  box(f,0,12,0,16,1.12,26,classic?0x8b5d4a:0x965042);
  for(let z of [-10,10]){
   if(civic)break;
   box(f,-d*4,11,z,5.5,5.23,5.46,0xffe2c2,29);
   ring(f,-d*4,16.2,z,4,classic?1:0,4.8,classic?0x556169:0x973b26);
   box(f,-d*4,20.8,z,.18,2,.18,accent);
  }
  if(civic)for(let i=0;i<8;i++)box(f,0,12+i*.37,0,15-i,1,25-i*2.25,0xccc8bd);
 }
 function landmark(s,d){
  let x=d*(W+23);
  if(!clear(s,x,17)){d=-d;x=-x}
  if(!clear(s,x,17))return;
  const f=frame(s,x);
  // Insulated quay beneath the landmark removes an apparent gap at water level.
  box(f,0,-6,0,30,6.2,32,night?0x182339:0x675b59,33);
  box(f,0,.2,0,30.25,.31,32.6,steel);
  if(id===3||id===16){ // illuminated dome and slender lantern towers
   const c=night?0x9facc6:0xead8c5;
   box(f,0,-1,0,22,10,22,c,29);ring(f,0,9,0,9,9,2,c);
   for(let k=0;k<8;k++)ring(f,0,11+k,0,8.3*cos(k*pi/16),8.3*cos((k+1)*pi/16),1,0x68d6d7,16);
   ring(f,0,18.7,0,.63,0,4,0xffcd59);
   for(let z of [-11,11]){
    ring(f,-9*d,0,z,1.97,1.08,28,c);ring(f,-9*d,28,z,1.37,.02,5,0x4cd5d8);
    for(let h of [17,23,27]){
     ring(f,-9*d,h,z,2.07,2.05,.78,0xf4e1be);halo(s+z-1.9,x-9*d,h+.5,4,3,accent);
    }
   }
  }else if(id===6){
   for(let j=-1;j<=1;j++){
    box(f,j*5.8,0,-4,1.13,23,1.47,0xcc6550);box(f,j*5.8,0,5,1.13,23,1.47,0xcc6550);
    cord(f(j*5.8,20,-4),f(j*5.8,34,3),0xe25f3e,.99);
    cord(f(j*5.8,34,3),f(j*5.8,24,23),0x874344,.13);
   }
   box(f,0,22,4,14,2.4,39,0xdb7048);box(f,0,20,-9,12,4,6,0xced8db,24);
   for(let k=0;k<3;k++)for(let j=0;j<3;j++)box(f,-8+6*j,k*3.3,-11,5.92,3.23,5.13,pick([0xb83c27,0x265786,0x4f7554,0xe99b33]),33);
  }else if(id===12){
   ring(f,0,-1,0,3.82,3.4,12,0xb1b8c2);ring(f,0,11,0,5.32,6,3,0xc4cfde,10,24);
   ring(f,0,14,0,6.3,5.8,1.26,0xe4e8ef);ring(f,0,15,0,.34,.21,8,steel);
   cord(f(-3,17,0),f(3,17,0),steel,.31);
  }else if(id===14){
   for(let k=0;k<5;k++)for(let j=0;j<5;j++){
    const h=(4+rand()*4)*(k+1);
    box(f,(k-2)*6*d,0,(j-2)*6,6.15,h,6.1,pick([0xff8172,0xffb173,0xc9c6af,0xffd7bc,0xbbdef9]),29);
    box(f,(k-2)*6*d,h,(j-2)*6,6.43,.45,6.36,0x814938);
   }
  }else if(id===17){
   for(let k=-1;k<2;k++){
    const p=f(0,24+7*k,7*k);
    for(let j=0;j<12;j++){
     const a=j*pi/6,b=(j+1)*pi/6;
     q(f(10*cos(a),0,7*k+5*sin(a)),f(10*cos(b),0,7*k+5*sin(b)),p,p,0xf5f8fa,63,false,.87+.1*sin(a));
    }
   }
  }else if(id===18||id===11){
   const stone=0xb19b89;box(f,0,-1,0,30,8,26,0x666353,52);
   box(f,0,7,0,16,11,18,stone,32);
   for(let z of [-7,7]){
    ring(f,-d*7,6,z,4,3.7,16,stone,9,32);ring(f,-d*7,22,z,4.38,.12,9,0x39434a,9);
   }
   ring(f,3*d,13,2,4.4,4,15,stone,9,32);ring(f,3*d,28,2,4.26,.1,11,0x424958,9);
  }
 }

 function glory(s,type){
  const f=frame(s,0),arch=type==='torii',hotel=type==='yas',glass=type==='glass';
  const col=arch?0xe03521:hotel?0x9662dc:glass?0xa7c5de:0xa59d88;
  const z=hotel?17:glass?8.5:1.67;
  const w=W+1.2;
  for(let d of [-1,1]){
   if(arch){
    ring(f,d*w,0,0,.7,.44,10.9,col);
    ring(f,d*w,0,0,.77,.77,1.7,black);
   }else{
    box(f,w*d,0,0,1.35,8,z,col);
    cord(f(w*d,4,0),f((w-4)*d,8,0),col,.71);
   }
  }
  if(arch){
   box(f,0,7.15,0,w*2+3.6,.74,.75,col);
   box(f,0,9.66,0,w*2+7.72,.97,1.45,col);
   box(f,0,10.65,0,w*2+8,.53,1.74,0x332c34);
   box(f,0,7.82,0,1.72,2,1,col);
  }else if(glass||hotel){
   box(f,0,7.96,0,2*W+14,4.27,z,white,hotel?54:27);
   box(f,0,7.82,0,2*W+15,.18,z+1,second);
   for(let j=-2;j<=2;j++){
    const a=j*z*.188;box(f,0,7.73,a,2*W,.11,.22,0xefffff);
   }
   if(hotel){
    for(let j=-5;j<5;j++){
     const p=a=>f((W+7)*sin(a),12+8*cos(a),-z*.5+1.8*sin(a));
     const u=j*pi/10,v=(j+1)*pi/10;
     let a=p(u),b=p(v);q(a,b,{...b,z:b.z+z*cos(road.at(s).a),x:b.x-z*sin(road.at(s).a)},{...a,z:a.z+z*cos(road.at(s).a),x:a.x-z*sin(road.at(s).a)},white,54);
    }
   }
  }else{
   box(f,0,7,0,2*W+5,2.9,2.16,col,32);
   for(let d=-1;d<=1;d++)front(s-1.13,d*W*.64,7,.64*W,.45,[0x17995b,white,0xe72b2f][d+1]);
   front(s-1.16,0,7.63,W*1.22,2.1,white,id);
  }
 }
 if(!tunnel&&water&&quay%3!==2){
  for(let j=0;j<200;j+=10){
   let s=base+j;
   flat(s,10,port*W,-1.67,port*42,night?0x677dc2:dusk?0xd8bdc8:0x9fd9ff,53);
   for(let i=0;i<6;i++){
    let z=s+rand()*10,xx=port*(W+rand()*37);
    flat(z,.18+rand()*.28,xx,-1.65,.2+rand()*2.42,pick([0x69899e,0x32597b,night?0x435391:0xb3b5b1,night?0x1e364c:0x476980]));
   }
  }
  // Distinct moorings rather than an endless line of identical boats.
  const harbor={
   0:[[31,19,.78,0],[82,30,.86,1],[145,21,.87,0]],
   1:[[48,24,.68,0],[141,27,.62,1]],
   3:[[32,17,.99,0],[112,30,.89,0]],
   6:[[55,29,.69,1],[110,20,.75,0]],
   16:[[21,16,1.06,0],[68,23,.94,0],[149,17,1.1,0]],
   17:[[62,25,.66,1],[112,29,.52,1]]
  }[id];
  if(harbor){
   if(!block||block===[6,10,0,16,0,0,9,0,0,0,0,0,0,0,0,0,15,19][id]){
    for(const [t,r,size,sail] of harbor)ship(base+(block?185-t:t),port,sail,r,size);
   }else if((block+id)%4===1)ship(base+51+rand()*60,port,id===17||block%5===0,17+rand()*12,.72+rand()*.25);
  }
 }
 if(bridge){
  for(let v of [43,145])for(let d of [-1,1]){
   const s=base+v;
   box(frame(s,(W+1.5)*d),0,0,0,1.6,30,1.8,steel);
   front(s-1,(W+1.17)*d,0,.16,30,accent);
   box(frame(s,(W+1.5)*d),0,-2,0,2.3,6,2.32,steel,33);
   box(frame(s,(W+1.5)*d),0,29.98,0,1.62,.44,1.86,second);
   halo(s-1.1,(W+1.5)*d,30.14,6.2,5.3,0xeb1734);
   for(let j=-3;j<=3;j++)side(s+j*11,10.82,(W+.17)*d,1.16,.074,accent);
   cord(P(s,d*(W+1.5),24),P(s,0,28),steel,.84);
   for(let j=-4;j<=4;j++)if(j!==0)cord(P(s,d*(W+1.36),27.4),P(s+j*8,d*(W+.67),.68),second,.12);
  }
 }else if(!tunnel){
  if(palaceHere)palace(base+119,1,id);
  if(wheelHere)wheel(base+(id===1?128:id===4?118:133),-1,id===1?20.5:id===4?20.7:19.5);
  if(iconHere)landmark(base+121,-1);
  if((id===5||id===4)&&block%4===1){
   const d=block%3===1?1:-1;
   const s=base+31+rand()*39;
   const x=d*(W+3.48),f=frame(s,x),wide=id===4?5.26:3.21,height=id===4?2.83:3.7;
   box(f,0,0,0,.38,8,.35,black);
   box(f,0,5.77,0,wide+.33,height+.36,.54,black);
   const badge=block%3===0?(id===4?58:59):block%3===1?21:id===4?55:20;
   front(s-.38,x,5.94,wide,height,white,badge);
   for(let j of [-1,1])front(s-.39,x+j*(wide/2+.09),5.8,.096,height+.28,j===1?accent:second);
   halo(s-.51,x,6.04+height*.44,wide*1.9,height*2.3,0x711834);
  }
  if(id===5&&[1,10,19].includes(block)){
   for(let j=0;j<3;j++){
    const h=8.48,s=base+j*31+24,f=frame(s,0);
    for(let d of [-1,1])box(f,d*(W+1),0,0,.18,h+.74,.18,steel);
    for(let k=-4;k<=4;k++){
     const x=(W+1)*k*.25,dy=h-1.47*(1-k*k/16);
     if(k<4)cord(f(x,dy,0),f(x+(W+1)*.25,h-1.47*(1-(k+1)**2/16),0),steel,.054);
     ring(f,x,dy-.66,0,.21,.42,.36,0xff5318,8);ring(f,x,dy-.3,0,.42,.21,.3,0xff7431,8);
     box(f,x,dy-.82,0,.23,.16,.22,0xffce40);
     halo(s-.5,x,dy-.33,2.55,1.86,0xe12903);
    }
   }
  }
  if(id===2&&[4,5,6,7,8,11,12].includes(block)){
   for(let j=0;j<40;j++){
    let s=base+j*5,d=W+3.15;
    side(s,5,d,0,7.75,0xd8bfac,32);
    for(let v of [0,2.5])side(s+v,1.56,d,7.74,.72,0xcdb491,32);
    if(j%10===0&&clear(s,d+1.36,3.17)){
     const f=frame(s,d+1.36);ring(f,0,0,0,3.51,3,12,0xd9c1ac,11,32);ring(f,0,11.93,0,3.33,3.33,1,0xb89c7f,11);
    }
   }
  }
  if(id===10&&block===0)glory(base+161,'monza');
  if(id===15&&block===5)glory(base+139,'torii');
  if(id===16&&block===0)glory(base+144,'yas');
  if(id===9&&block===0)glory(base+153,'glass');
  if(id===9||id===16||id===3||id===1){
   for(let d of [-1,1])for(let j=0;j<4;j++){
    const s=base+12+j*51,x=d*(W+5.11);
    if(!clear(s,x,3.73))continue;
    if((id===9&&[0,9,23].includes(block)||id===1&&[1,7,18].includes(block))&&j!==1){
     const f=frame(s,x);
     box(f,0,-2,0,4.9,2.1,4.9,steel);
     ring(f,0,0,0,1.3,.72,8,steel);
     ring(f,0,8,0,.68,4.9,3,id===9?0xb7dceb:0xae4cae,12);
     ring(f,0,10.97,0,5.08,5.08,.34,id===9?0x85e8ff:0xff74ff,12);
     halo(s-5.1,x,11,11,3,second);
    }
   }
  }
  // Signal lights, wind pennants and station-specific braking boards.
  if(!urban||[0,2,6,8].includes(id)){
   for(let j=0;j<7;j++){
    let s=base+9+j*29,d=block%2===0?-1:1,x=d*(W+1.75);
    const f=frame(s,x);
    cord(f(0,0,0),f(0,5.56,0),steel,.081);
    q(f(0,4.24,0),f(d*2.3,3.92,.52),f(d*2.3,5.17,.52),f(0,5.56,0),j%3===0?white:j%3===1?accent:second,j===0?60:63,d<0);
   }
  }
  if(road.cues)for(const turn of road.cues)if(Math.abs(turn.d)>.67)for(let j=1;j<=3;j++){
   const s=turn.s-j*50;
   if(s>=base&&s<base+200){
    const d=turn.d>0?-1:1;
    front(s,(W+.29)*d,1.64,1.54,1.2,white,46+j);
    cord(P(s+.19,(W+.33)*d,.6),P(s+.19,(W+.33)*d,1.84),steel,.125);
   }
  }
 }

 group.add(mesh.mesh(mat));if(halos.v.length)group.add(halos.mesh(flare));
 return group;
}

