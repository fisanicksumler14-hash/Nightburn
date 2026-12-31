'use strict';
// Street furniture in metres. Shared texture atlas, one solid batch per 200 m section.
class StreetLife {
 constructor(world){
  const rnd=seededRandom(582919),sz=2048,uv=this.uv=Object.create(null);
  const map=createTex(sz,sz,c=>{
   const tile=(name,x,y,w,h,fn)=>{
    // 3 px gutter avoids bleeding against distant mips.
    uv[name]=[(x+3)/sz,1-(y+h-3)/sz,(w-6)/sz,(h-6)/sz];
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn(w,h);c.restore();
   };
   const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
   const line=(col,x,y,X,Y,s)=>{c.strokeStyle=col;c.lineWidth=s;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
   const dot=(col,x,y,r)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,6.284);c.fill()};
   const grad=(a,w,h,along=false)=>{
    const g=c.createLinearGradient(0,0,along?w:0,along?0:h);
    a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));fill(g,0,0,w,h);
   };
   const grit=(w,h,count,scale=1)=>{
    for(let j=0;j<count;j++){
     const d=rnd()**4*scale;
     fill(rnd()<.53?'#eff6fc3a':'#281d1950',rnd()*w,rnd()*h,.6+1.8*d,.8+d);
    }
   };
   const text=(a,x,y,h,w,col='#eee',weight=700)=>{
    c.font=weight+' '+h+'px Arial,"Microsoft YaHei",sans-serif';c.fillStyle=col;c.fillText(a,x,y,w);
   };
   const bolt=(x,y,s)=>{
    dot('#27292e85',x+1,y+1,s*1.38);dot('#565760',x,y,s*1.14);
    dot('#d7d6ce',x,y-.48,s*.85);dot('#8d8f95',x,y+.4,s*.71);dot('#383d47',x,y,s*.25);
   };
   for(let i=0;i<4;i++)tile('wall'+i,i*512,0,512,128,(w,h)=>{
    grad(['#7b7d81','#ceccc5','#b7b4ae','#b3afa4','#a59e97','#757571','#343339'],w,h);
    for(let j=0;j<62;j++){
     const x=rnd()*w,dy=12+rnd()**2*99;
     const g=c.createLinearGradient(x,0,x,dy);g.addColorStop(0,'#4c34313b');g.addColorStop(1,'#4a321a00');
     fill(g,x,0,.7+10*rnd()**3,dy);
    }
    for(let j=0;j<60;j++){
     let x=rnd()*w,y=54+rnd()*49;
     line('#261d1633',x,y,x+15+rnd()**2*103,y+(rnd()-.6)*9,rnd()*2);
    }
    for(let j=0;j<3;j++){
     let x=rnd()*w,y=10;
     for(let k=0;k<8;k++){
      const a=x+(rnd()-.4)*15,b=y+6*rnd();
      line('#3c352a6a',x,y,a,b,.85);x=a;y=b;
     }
    }
    grit(w,h,5200);
    for(let x of [8,504]){
     fill('#191d29ae',x-1,0,2,h);fill('#fcf4dc85',x+1,0,1,h);
     for(let y of [29,88])bolt(x<100?x+11:x-11,y,3.4);
    }
    if(i===1)text('S-08',36,39,14,55,'#47414178');
    if(i===2)fill('#d9d5c03d',396,22,68,24);
   });
   tile('rail',0,128,512,128,(w,h)=>{
    grad(['#787f87','#e6e7e7','#7c858e','#4a5160','#96999d','#dddfe1','#40454a'],w,h);
    for(let i=0;i<42;i++)fill('#292c302f',rnd()*w,rnd()*h,rnd()*250,1);
    for(let i=0;i<8;i++){
     const x=rnd()*w;line('#935e44a3',x,76,x+5,89+34*rnd(),1.7);
    }
    for(let x of [19,251,501])for(let y of [26,78])bolt(x,y,4);
    grit(w,h,2300);
   });
   tile('cap',512,128,512,128,(w,h)=>{
    grad(['#414854','#c2c0b9','#d0cfcc','#90929a','#31343d'],w,h);
    for(let i=0;i<27;i++){
     const x=rnd()*w,y=rnd()*h;
     line('#2724224b',x,y,x+96*rnd(),y-6,2);
    }
    grit(w,h,5700,1.8);
    for(let x of [9,505])fill('#1816117b',x,0,3,h);
   });
   tile('drain',1024,128,512,128,(w,h)=>{
    grad(['#242325','#94989c','#636770','#414550','#141922'],w,h);
    fill('#46484b',11,12,w-22,h-24);
    for(let i=0;i<21;i++)for(let y of [16,69]){
     const x=27+i*22.1;
     fill('#8d8d90',x,y+2,13,44);fill('#151517',x,y,13,43);fill('#07080b',x,y,4,39);
    }
    grit(w,h,4900);for(let x of [16,496])for(let y of [18,110])bolt(x,y,5);
   });
   tile('paving',1536,128,512,128,(w,h)=>{
    grad(['#747475','#9d9c99','#aaaca7','#9a9795','#727678'],w,h);
    for(let j=0;j<8;j++){const x=4+j*63;fill('#454649',x,0,2,h);fill('#c3c2bf',x+2,0,1,h)}
    grit(w,h,3400,1.5);
   });
   tile('cover',0,256,256,256,(w,h)=>{
    dot('#151514',128,128,125);dot('#5c5753',128,128,118);dot('#9b9894',128,127,113);dot('#232326',128,128,110);dot('#504e51',128,128,106);
    c.save();c.beginPath();c.arc(128,128,104,0,6.3);c.clip();
    for(let j=-6;j<=6;j++)for(let k=-6;k<=6;k++){
     const x=128+20*j,y=128+20*k,s=(j+k)%2?-7:7;
     line('#252527',x-6,y-s+3,x+6,y+s+3,5);line('#9c9a97',x-6,y-s,x+6,y+s,4);
    }
    grit(w,h,6500);c.restore();
    dot('#363438',128,128,43);dot('#a0a0a0',128,128,39);dot('#504f54',128,128,36);
    text('CITY',101,136,23,54,'#a9abac');
    for(let k=0;k<8;k++)bolt(128+115*Math.cos(k*Math.PI/4),128+115*Math.sin(k*Math.PI/4),5);
   });
   tile('pole',256,256,256,256,(w,h)=>{
    grad(['#515359','#a7adb9','#e3e3de','#838c99','#555863','#2c3039'],w,h,true);
    for(let i=0;i<95;i++)fill('#33343b26',rnd()*w,rnd()*h,rnd()*2,86*rnd());
    grit(w,h,2200);
   });
   tile('panel',512,256,256,256,(w,h)=>{
    grad(['#adaeb2','#d3d7df','#a6b0be','#888993'],w,h);
    fill('#343b42',10,8,237,238);fill('#b1b9bf',12,10,232,233);
    for(let j=0;j<7;j++){
     fill('#576072',24,24+j*9,194,3);fill('#e8e8e5',24,27+j*9,194,2);
    }
    fill('#4d5156',201,119,12,48);fill('#f0ebda',22,119,70,40);fill('#272122',22,119,70,13);fill('#fabd24',22,122,70,6);
    text('HV • 230',25,152,18,60,'#413a35');
    for(let k=0;k<16;k++)fill('#46313819',rnd()*236,205+21*rnd(),rnd()*4,57);
    grit(w,h,1800);
   });
   tile('fins',768,256,256,256,(w,h)=>{
    grad(['#a6a29a','#6e6f72','#30343b'],w,h);
    for(let y=10;y<h;y+=13){fill('#1d222a',9,y,238,6);fill('#a8adba',9,y+6,238,3)}
    for(let x of [9,90,163,246])fill('#878e94',x,0,4,h);grit(w,h,1100);
   });
   tile('signal',1024,256,256,256,(w,h)=>{
    dot('#131922',128,128,125);dot('#4c535b',128,128,119);
    const g=c.createRadialGradient(118,106,5,128,128,116);
    g.addColorStop(0,'white');g.addColorStop(.74,'#f9fafa');g.addColorStop(1,'#91969c');
    dot(g,128,128,112);
    for(let i=0;i<26;i++)for(let j=0;j<26;j++){
     if((i-12.5)**2+(j-12.5)**2<124)dot('#193a4638',9*i+15,9*j+15,3);
    }
   });
   tile('notice',1280,256,256,256,(w,h)=>{
    grad(['#cedeeb','#b6c4d4','#b3b7be'],w,h);
    fill('#113859',0,0,256,41);text('TRANSIT',14,31,26,192);
    for(let i=0;i<20;i++)fill('#6567776b',8,55+i*9,236,1.4);
    for(let n=0;n<4;n++){
     let x=15+n*28;
     for(let k=0;k<6;k++){
      let y=63+27*k;
      let next=22+29*n+rnd()*90;
      line(['#126f9f','#cd7123','#973459','#129471'][n],x,y,next,y+27,4);
      dot('#1a3652',x,y,6);dot('white',x,y,4);x=next;
     }
    }
   });
   tile('hazard',1536,256,256,256,(w,h)=>{
    grad(['#282a2f','#1e2029','#34363b'],w,h);
    for(let i=-3;i<6;i++)line('#f4be43',i*68,0,i*68+143,h,27);
    grit(w,h,1500);
   });
   tile('bare',1792,256,256,256,(w,h)=>fill('#fff',0,0,w,h));
   const names=[
    ['Port Hercule','Monaco','A8'],['滨海湾','Marina Bay','ECP'],['İçərişəhər','Old Town','M1'],
    ['الكورنيش','Corniche','5'],['Downtown','Las Vegas Blvd','15'],['東望洋','Guia','MO'],
    ['Ocean Blvd','Long Beach','710'],['Zentrum','Nürnberg','A9'],['Downtown','Jefferson Ave','75'],
    ['上海','Shanghai','G15'],['Autodromo','Monza','A4'],['Francorchamps','Stavelot','E42'],
    ['Silverstone','Towcester','A43'],['Circuit','Montmeló','C33'],['Interlagos','São Paulo','SP'],
    ['鈴鹿市','Suzuka','23'],['جزيرة ياس','Yas Island','E12'],['Albert Park','Melbourne','M1'],['Nürburg','Eifel','B258']
   ];
   names.forEach(([local,latin,tag],i)=>tile('city'+i,(i%4)*512,512+(i>>2)*192,512,192,(w,h)=>{
    const green=[1,2,4,6,8,9,10,14,15,17].includes(i);
    fill('#c7d4d4',0,0,w,h);fill(green?'#135148':'#0f3460',9,9,w-18,h-18);
    fill('#e2e4e4',23,28,97,64);fill(green?'#1c6157':'#175683',27,32,89,56);
    text(tag,34,74,42,76,'#ffffff');
    text(local,143,82,i===9?64:58,338,'#fff');text(latin,144,151,46,335,'#e7e9e8',500);
    line('#fff',72,161,72,113,9);line('#fff',48,135,72,109,9);line('#fff',96,135,72,109,9);
    for(let x of [18,w-18])for(let y of [18,h-18])bolt(x,y,3.7);
    grit(w,h,600);
   }));
   tile('transit',1536,1280,512,192,(w,h)=>{
    grad(['#344c66','#101c31','#0a1523'],w,h);
    fill('#ee8246',11,13,11,h-26);
    text('T',37,144,140,83,'#c8ebff');
    text('CITY TRANSIT',141,90,54,343);text('BUS   /   LOCAL',145,143,32,321,'#76d3ed');
   });
   tile('board',0,1472,512,256,(w,h)=>{
    grad(['#e6d7b2','#c8d2e1','#7f8a9e','#334460'],w,h);
    for(let k=0;k<24;k++){
     let x=rnd()*w,y=94+53*rnd();
     fill('#2d364d',x,y,17+rnd()*41,184);fill('#ffffff45',x,y,2,135);
     for(let j=0;j<6;j++)fill('#ffefc2',x+4,y+7+j*9,rnd()*20,2);
    }
    text('AFTER HOURS',19,66,61,458,'#26374d',800);
    text('NIGHT SESSIONS    /    21:00',24,224,22,386,'#fff');
   });
   tile('rally',512,1472,512,256,(w,h)=>{
    fill('#111d2e',0,0,w,h);
    text('PIT  •  LANE',21,79,78,462,'#ced9e6');line('#cfd1d3',22,104,487,104,5);
    for(let i=0;i<3;i++){
     text(['P1   01:27.26','P2      +0.540','P3      +1.078'][i],24,151+i*41,37,373,'#ffaf47');
     fill(i===0?'#5ee591':'#9764c1',416,127+i*41,61,26);
    }
    for(let y=0;y<h;y+=3)fill('#0215355a',0,y,w,1);
   });
   tile('seat',1024,1472,512,256,(w,h)=>{
    grad(['#755541','#af8f70','#855c45'],w,h);
    for(let i=0;i<6;i++){fill('#181715',0,7+41*i,w,3);fill('#f4ddae',0,10+41*i,w,2)}
    grit(w,h,3100,1.6);
   });
   tile('blink',1536,1472,512,256,(w,h)=>{
    grad(['#545d62','#b0b4b5','#ededdb','#76786d'],w,h);
    for(let k=0;k<38;k++)line('#07080c49',k*16,0,k*16-104,h,5);
   });
  });
  map.anisotropy=Math.min(4,world.renderer.capabilities.getMaxAnisotropy());
  this.material=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true,alphaTest:.35});
  world.citySun?.atmosphere?.(this.material,true);
 }
 enrich(group,road,base){
  const id=road.index;
  if(id<0||id>=19)return;
  const [name,accent,alt,lighting]=worldLocales[id],night=lighting===0,dusk=lighting===1;
  const urban=id<9&&id!==7,water=[0,1,3,6,8,16,17].includes(id),block=base/200;
  const W=road.width,zone=road.zone(base+100),bridge=zone==='bridge',tunnel=zone==='tunnel';
  const steel=night?0x526381:dusk?0x77767a:0x8d9499,dark=night?0x151a25:0x242933;
  const concrete=night?0x7a87ac:dusk?0xcbbab0:0xe7edf3;
  const nickel=night?0x859bb6:dusk?0xd6c3b7:0xe4e9ee;
  const white=0xffffff,plants=group.userData.plants||[],atlas=this.uv;
  const random=seededRandom(id*6174+33*base+456),bat=new Batch(),colorCache=new Map();
  const st=(s,x,y)=>road.point(s,x,y);
  const frame=(s,x=0)=>{
   const p=st(s,x,0),sn=Math.sin(p.a),cs=Math.cos(p.a);
   return (u,y,v)=>({x:p.x+cs*u+sn*v,y,z:p.z+sn*u-cs*v});
  };
  function face(a,b,c,d,rgb=white,map='bare',light=1,flip=false){
   const k=bat.v.length/3;
   let color=colorCache.get(rgb);
   if(!color){color=new T.Color(rgb);colorCache.set(rgb,color)}
   bat.v.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z);
   const r=color.r*light,g=color.g*light,v=color.b*light;
   bat.c.push(r,g,v,r,g,v,r,g,v,r,g,v);
   let [u,y,du,dv]=atlas[map];
   if(flip){u+=du;du=-du}
   bat.uv.push(u,y,u+du,y,u+du,y+dv,u,y+dv);
   bat.ix.push(k,k+1,k+2,k,k+2,k+3);
  }
  function panel(f,x,y,z,w,h,rgb,map='bare',light=1){
   face(f(x-w/2,y,z),f(x+w/2,y,z),f(x+w/2,y+h,z),f(x-w/2,y+h,z),rgb,map,light);
  }
  function slab(f,x,y,z,w,h,l,col,map='bare'){
   const a=x-w*.5,b=x+w*.5,c=z-l*.5,d=z+l*.5,t=y+h;
   const A=f(a,y,c),B=f(b,y,c),C=f(b,y,d),D=f(a,y,d),M=f(a,t,c),N=f(b,t,c),O=f(b,t,d),P=f(a,t,d);
   face(A,B,N,M,col,map);face(B,C,O,N,col,'bare',.63);face(C,D,P,O,col,'bare',.52);face(D,A,M,P,col,'bare',.81);
   face(M,N,O,P,col,'bare',1.27);if(y>.1)face(A,B,C,D,col,'bare',.38);
  }
  function wire(a,b,rad,col){
   const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,length=Math.hypot(x,z)||.0001;
   const dx=-rad*z/length,dz=rad*x/length,yy=rad*Math.min(1,length/(Math.abs(y)+.01));
   const shift=(p,sign)=>({x:p.x+dx*sign,y:p.y+yy*sign,z:p.z+dz*sign});
   face(shift(a,1),shift(a,-1),shift(b,-1),shift(b,1),col);
  }
  // Cast shoulder, drainage slots and studs. Follow exactly the five-metre
  // chords of the existing wall, including the short chords in tight corners.
  for(let d of [-1,1]){
   const quay=water&&d===road.quaySide&&road.quayBlock(base)%3!==2,top=quay?.68:.89;
   const curb=d*W;
   const p=(s,x,y)=>st(s,curb+x*d,y);
   const fence=(!quay||bridge)&&!tunnel&&(!urban||block%3===2);
   for(let i=0;i<200;i+=5){
    const s=base+i,end=s+5;
    const poster=!quay&&(s+5*(d+1))%20===0;
    const a=p(s,-.052,.185),b=p(end,-.052,.185),c=p(end,-.052,top-.077),e=p(s,-.052,top-.077);
    const A=p(s,-.227,.034),B=p(end,-.227,.034);
    const tint=concrete,section='wall'+Math.floor(random()*4);
    face(p(s,-.28,-.015),p(end,-.28,-.015),B,A,dark);
    face(A,B,b,a,tint,'paving',.72);
    if(!poster)face(a,b,c,e,tint,section,1.0,d>0);
    const C=p(end,.008,top+.013),E=p(s,.008,top+.013);
    // The old racing stripe remains visible as a thin paint line below the cap.
    face(p(s,-.04,top-.032),p(end,-.04,top-.032),C,E,nickel,'rail',.89);
    face(E,C,p(end,.46,top+.013),p(s,.46,top+.013),nickel,'cap',.71);
    if(fence&&i%10===0){
     const k=frame(s,curb+.38*d);
     slab(k,0,top-.04,0,.158,1.84,.13,steel,'pole');
     slab(k,-.043*d,top+.11,0,.14,.23,.19,dark);
    }
    if(i%15===5){
     const f=frame(s+2,curb);
     slab(f,-.057*d,top-.174,0,.058,.112,.148,dark);
     panel(f,-.057*d,top-.155,-.078,.05,.074,night?(d<0?0xfac975:0xf4ffff):0xffbf55,'blink',night?2.45:1.16);
    }
    // Drain grates sit in the gutter, clear of the tyre envelope.
    if((s+5*(d+1))%25===5&&!bridge){
     const mid=s+3;
     face(p(mid,-.59,.015),p(mid+.94,-.59,.015),p(mid+.94,-.29,.015),p(mid,-.29,.015),nickel,'drain',.78);
    }
    if(urban&&!tunnel&&!bridge&&!quay){
     face(p(s,.52,-.118),p(end,.52,-.118),p(end,3.71,-.118),p(s,3.71,-.118),concrete,'paving',.73);
    }
    if(urban&&i%10===0){
     const f=frame(s,d*(W-1.07));
     face(f(-.055,.019,-.075),f(.055,.019,-.075),f(.055,.019,.075),f(-.055,.019,.075),night?0xd3dbd8:0xc2ac89);
     panel(f,0,.008,-.078,.114,.026,night?0xffe888:0x675d41,'bare',night?2:1);
    }
   }
  }
  // Service covers on city streets. The moisture sheen shares the city lighting.
  if(urban&&!bridge&&!tunnel){
   for(let j=0;j<3;j++){
    const s=base+4.4+j*68+random()*11;
    const x=(j%2?1:-1)*(W-1.92-random()*1.87);
    const f=frame(s,x),t=.42;
    face(f(-t,.009,-t),f(t,.009,-t),f(t,.009,t),f(-t,.009,t),night?0x8898ae:0xe5e3d6,'cover',night?.54:.83);
   }
  }
  const free=(s,x,r=.75)=>road.isClear(s,x,r)&&!plants.some(t=>Math.abs(t[0]-s)<r+1.17&&Math.abs(t[1]-x)<r+.88);
  const poleTint=night?0x454f63:0x5b5e65;
  function junction(s,d){
   if(Math.abs(road.at(s).k)>.009)return;
   const f=frame(s,d*(W+.91));
   const h=6.81,span=Math.min(4.83,W*.56),tone=[4,6,8].includes(id)?0xd89a3b:dark;
   slab(f,0,-.18,0,.39,.64,.4,steel,'pole');
   slab(f,0,.42,0,.185,h-.12,.18,poleTint,'pole');
   for(let k of [.49,1.42,h-.27,h+.12])slab(f,0,k,0,.24,.075,.23,nickel,'pole');
   slab(f,-d*span*.5,h,0,span,.161,.147,poleTint);
   wire(f(0,h+.15,0),f(-d*2.25,h-.028,.02),.072,steel);
   wire(f(0,h-.81,0),f(-d*.96,h+.032,.02),.065,poleTint);
   // Signal housings have individual lenses and projecting sun visors.
   for(let k=0;k<2;k++){
    const x=k===0?-span*d*.966:-.27*d,y=k===0?h-1.68:3.06;
    slab(f,x,y,-.133,.54,1.56,.38,dark);
    panel(f,x,y+.017,-.33,.52,1.52,tone);
    for(let n=0;n<3;n++){
     const b=y+.121+n*.481;
     panel(f,x,b,-.35,.356,.356,n===0?0x12f7aa:n===1?0x413728:0x42262c,'signal',n===0?2.16:1);
     slab(f,x,b+.354,-.452,.411,.041,.26,dark);
    }
    if(!k)slab(f,x,h-.15,-.125,.094,.18,.1,steel);
   }
   const x=-span*.49*d;
   slab(f,x,h-1.08,-.114,2.54,.99,.156,dark);
   panel(f,x,h-1.058,-.196,2.47,.935,white,'city'+id,night?.85:.98);
   for(let s of [-1,1])slab(f,x+s*.79,h-.134,-.08,.08,.16,.1,steel);
   slab(f,.14*d,1.52,-.022,.33,.51,.38,steel,'panel');
   panel(f,0,1.47,-.103,.165,.35,white,'hazard',.72);
  }
  function cabinet(s,d){
   const x=d*(W+2.21);
   if(!free(s,x,.63))return;
   const f=frame(s,x);
   slab(f,0,-.17,0,1.16,.22,.72,dark);
   slab(f,0,.05,0,.99,1.52,.65,nickel,'panel');
   slab(f,0,1.57,0,1.051,.052,.725,steel);
   const a=-.506*d;
   face(f(a,.71,-.257),f(a,.71,.257),f(a,1.46,.257),f(a,1.46,-.257),nickel,'fins');
  }
  function shelter(s,d){
   const x=d*(W+2.12);
   if(Math.abs(road.at(s).k)>.007||[-2.1,0,2.1].some(z=>!free(s+z,x,.65)))return false;
   const f=frame(s,x);
   const side=(u,y,z,h,w,map,rgb=white,g=1)=>face(f(u*d,y,z),f(u*d,y,z+w),f(u*d,y+h,z+w),f(u*d,y+h,z),rgb,map,g,d>0);
   slab(f,0,-.19,0,1.47,.109,5.9,steel);
   const tint=night?0x7b9dba:0xe5e6e8;
   for(let k of [-2.68,0,2.68])slab(f,d*.57,-.13,k,.117,2.81,.124,dark);
   for(let k of [-2.67,2.67])slab(f,-d*.61,-.13,k,.094,2.77,.092,steel);
   slab(f,0,2.565,0,1.66,.167,5.73,dark);
   slab(f,0,2.726,0,1.74,.052,5.85,nickel);
   slab(f,-d*.62,2.49,0,.11,.07,5.19,night?0xf0ffff:0x98abbd);
   slab(f,0,-.081,-2.62,1.37,2.61,.147,dark);
   panel(f,0,.365,-2.706,1.17,1.68,white,'notice',night?1.18:.86);
   panel(f,0,2.087,-2.708,1.18,.395,white,'transit',night?1.6:.79);
   slab(f,d*.56,.45,-1.36,.103,1.8,2.48,dark);
   side(.495,.51,-2.52,1.64,2.34,'board',white,night?1.3:.87);
   side(-.85,2.228,-2.7,.483,2.26,'transit',white,night?1.5:1.03);
   side(-.85,2.228,-.44,.483,3.13,'city'+id,tint,1.1);
   slab(f,.23*d,.345,.47,.58,.089,3.79,0x9d805b);
   for(let v of [-.98,1.95])slab(f,d*.23,-.09,v,.47,.44,.106,dark);
   side(.47,.564,-1.35,.35,3.67,'seat',tint);
   return true;
  }
  function fixture(s,d){
   const x=d*(W+2.1);
   if(!free(s,x,.61))return;
   const f=frame(s,x);
   slab(f,0,-.145,0,.59,1.22,.72,steel,'fins');
   slab(f,0,1.06,0,.64,.058,.74,dark);
   slab(f,0,1.119,0,.56,.14,.65,steel);
   panel(f,0,1.126,-.335,.386,.105,0x141c25);
   panel(f,0,.62,-.371,.36,.15,night?0x2e4752:0x467569);
  }
  function powerlines(d){
   const supports=[];
   for(let k=0;k<4;k++){
    const s=base+8+k*55,x=(W+2)*d;
    if(!road.isClear(s,x,.37))continue;
    const f=frame(s,x),h=8.15+random()*1.68;
    supports.push({f,h});
    slab(f,0,-.15,0,.208,h+.48,.2,id===8?0x62554b:steel,'pole');
    slab(f,0,h-.18,0,1.84,.131,.091,dark);
    slab(f,d*.56,h-1.46,0,.61,.92,.5,steel,'panel');
    for(let v of [-.74,0,.74])slab(f,v,h-.092,0,.088,.29,.113,dark);
   }
   for(let k=1;k<supports.length;k++){
    const a=supports[k-1],b=supports[k];
    for(let offset of [-.74,0,.74]){
     const A=a.f(offset,a.h+.16,0),B=b.f(offset,b.h+.16,0);
     let last=A;
     for(let j=1;j<=7;j++){
      const t=j/7;
      const next={x:A.x+(B.x-A.x)*t,y:A.y+(B.y-A.y)*t-.87*Math.sin(t*Math.PI),z:A.z+(B.z-A.z)*t};
      wire(last,next,.026,0x252831);last=next;
     }
    }
   }
  }
  function timingCabin(s,d){
   const x=d*(W+2.19);
   if(!free(s,x,.66))return;
   const f=frame(s,x);
   slab(f,0,-.22,0,.48,.46,.59,dark);
   slab(f,0,.2,0,.19,4.63,.19,steel,'pole');
   slab(f,0,2.71,0,1.68,1.22,.19,0x1a242f);
   panel(f,0,2.88,-.105,1.57,.88,white,'rally',.83);
   slab(f,0,3.91,0,1.73,.062,.35,steel);
   slab(f,0,4.92,0,.56,.18,.41,dark);
   panel(f,0,4.951,-.21,.48,.121,night?0x6dffd6:accent,'blink');
  }
  if(!bridge&&!tunnel){
   if(urban){
    const d=water?-road.quaySide:block%2===0?1:-1;
    if(block%2===0)junction(base+(block===0?[14,18,12,16,15,17,18,16,16][id]:63),d);
    if(!water&&block%3===1)junction(base+131,-d);
    if([8,5,6,2].includes(id)&&block%3!==2)powerlines(d);
    for(let side of [-1,1]){
     if(side===road.quaySide&&water&&road.quayBlock(base)%3!==2)continue;
     if(side===d||block%3===0){
      const start=side===d?(block===0?26:14):84;
      for(let z of [start,start+48,start+102])if(shelter(base+z,side))break;
     }
     for(let z of [38,109,168])cabinet(base+z,side);
     for(let z of [32,55,98,144,181])fixture(base+z,side);
    }
   }else if(block%4===0)timingCabin(base+27,1);
  }
  const m=bat.mesh(this.material);m.name='Street furniture';group.add(m);
 }
}
