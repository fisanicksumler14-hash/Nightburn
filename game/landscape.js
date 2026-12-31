'use strict';
// Terrain, tree nursery and grade-separated crossings for the circuit stages.
// Geometry lives in track coordinates, including all branch and leaf clusters.
// One persistent atlas and one indexed mesh per populated sector.
class CityLandscape {
 constructor(world) {
  const seed=seededRandom(185576),R=(a,b)=>a+seed()*(b-a),pick=a=>a[seed()*a.length|0];
  const tex=createTex(2048,2048,c=>{
   const line=(x,y,u,v,w,h)=>{
    c.strokeStyle=h;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
   };
   const rgb=(col,a)=>'rgb('+col.map(v=>Math.min(255,v*a|0)).join(',')+')';
   for(let t=0;t<16;t++){
    c.save();c.translate(t%4*512,(t>>2)*512);
    c.beginPath();c.rect(0,0,512,512);c.clip();
    if(t<4||t===6||t===7||t===13){
     // Branch silhouettes with irregular outer edges, gaps, occlusion under
     // neighbouring branches and sunlit tips. Flowers use the same structure.
     const cherry=t===6||t===7,hedge=t===13;
     const tones=[[86,106,47],[94,115,45],[61,98,57],[121,130,53]];
     const palette=cherry?[[92,52,63],[165,93,112],[217,126,153],[255,178,196],[255,218,212],[255,235,224]]:
      [[17,32,36],[28,49,29],[43,65,32],tones[t%4],tones[t%4].map(q=>q*1.22),[164,174,64]];
     const shades=palette.flatMap(p=>[rgb(p,.89),rgb(p,1)]);
     let knots=[];
     for(let j=0;j<18;j++){
      const a=j*2.4,r=R(.3,1),x=256+Math.cos(a)*170*r,y=212+Math.sin(a)*140*r;
      const mid=256+(x-256)*R(.15,.72);
      line(256,415,mid,y+(496-y)*.5,R(1.5,4),'#3e392b');
      line(mid,y+(496-y)*.5,x,y,R(2,5),'#3f3828');
      for(let k=0;k<9;k++){
       let u=x+R(-49,49),v=y+R(-42,42);
       line(x,y,u,v,1.45,'#413934');knots.push([u,v,R(20,54)]);
      }
     }
     for(const [u,v,r] of knots){
      const l=R(2.3,5.5)+(270-v)*.009;
      for(let j=0;j<83;j++){
       const a=seed()*6.28,dis=Math.sqrt(seed())*r,x=u+Math.cos(a)*dis,y=v+Math.sin(a)*dis*.82;
       let light=l+(v-y)/r*3+(u-x)/r+R(-2.7,2.7);
       if(hedge&&seed()<.079)c.fillStyle=pick(['#ff8e88','#df474d','#ffe686']);
       else c.fillStyle=shades[clamp(light|0,0,11)];
       c.beginPath();c.ellipse(x,y,R(3.6,8.2),R(1.8,4.9),R(-1.25,1.25),0,Math.PI*2);c.fill();
      }
     }
    }else if(t===4||t===5){
     // Fir and spruce silhouettes. Each spray sags towards its outside edge.
     const dark=t===4?'#142a27':'#192e20';
     line(256,31,256,511,9,'#3d3528');
     for(let j=0;j<57;j++){
      const f=1-j/57,y=f*345+19,sgn=j%2?1:-1;
      const w=(27+f*200)*R(.45,1)*sgn,l=R(4,14)+f*R(25,69);
      const g=y+l;line(256,y,256+w,g,3,dark);
      for(let i=0;i<45;i++){
       const a=seed(),x=256+w*a,v=y+l*a+Math.sin(a*3.14)*7;
       const endx=x+sgn*R(3,17),endy=v-(.9-f)*11+R(-8,15);
       const col=pick(t===4?['#1b3228','#263d30','#445c3b','#273c31']:['#293d27','#4b5a30','#334629','#3a4b24']);
       line(x,v,endx,endy+4,3.6,dark);
       for(let k=0;k<5;k++){
        const e=k/5;
        line(x*(1-e)+endx*e,v*(1-e)+endy*e,endx+R(-9,9),endy+R(-4,19),R(1.1,3.6),k>2?col:dark);
       }
       if(seed()<.42)line(x,v,x+5,v-13,1.8,pick(['#648053','#828956','#4f6542']));
      }
     }
    }else if(t===8){
     // Frond straightened along V. Its curved spine is fitted later in 3D.
     for(let d of [-1,1])for(let j=0;j<56;j++){
      const f=j/56,y=468-f*457,len=(31+180*Math.sin(f**.74*Math.PI))*R(.59,1.04);
      const x=256+len*d,dy=R(31,102)*Math.min(1,1.9*(1-f));
      const pal=pick(['#617538','#425322','#586a29','#95a33d','#768437','#5f6e31','#354926','#858b35']);
      if(j%9===0&&d===1)continue;
      const mid=256+d*len*.61;
      c.fillStyle=pal;c.beginPath();c.moveTo(256,y+5);c.quadraticCurveTo(mid,y+10,x,y-dy);c.quadraticCurveTo(mid,y+1,256,y-5);c.fill();
      c.strokeStyle=j%2?'#c0cd7b':'#142821';c.lineWidth=1.45;c.beginPath();c.moveTo(256,y);c.quadraticCurveTo(mid,y+4,x,y-dy);c.stroke();
     }
     line(256,512,256,11,5,'#a89d45');line(254,512,255,25,2,'#62602a');
    }else if(t===14){
     for(let i=0;i<1300;i++){
      let x=seed()*512,y=R(39,480);
      line(x,512,x+R(-78,78),y,R(1.6,6.4),pick(['#79793c','#525d34','#94985e','#344226','#4c5723']));
     }
    }else if(t!==15){
     c.fillStyle=['#786454','#615346','#a9abb0','#63743d'][t-9];c.fillRect(0,0,512,512);
     for(let i=0;i<12500;i++){
      const x=seed()*512,y=seed()*512,w=t===9?R(4,65):t===10?R(1,5):R(.6,11);
      c.fillStyle=pick(['#0e132228','#1a140b26','#fff6c621','#111a2312']);
      c.fillRect(x,y,w,t===10?R(1,65):t===9?R(1.8,11):R(2,9));
     }
     if(t===9)for(let y=0;y<512;y+=12){
      line(0,y,512,y+3,2.6,'#40302599');line(0,y+3,512,y+6,2,'#c6ad83aa');
     }
     if(t===11)for(let j=0;j<4;j++){
      line(128*j,0,128*j,512,2,'#18192270');line(128*j+2,0,128*j+2,512,2,'#ffffff44');
     }
    }else{c.fillStyle='#fff';c.fillRect(0,0,512,512)}
    c.restore();
   }
  });
  tex.anisotropy=2;
  this.material=new T.MeshBasicMaterial({side:T.DoubleSide,map:tex,vertexColors:true,alphaTest:.38});
 }
 enrich(group,road,base){
  const id=road.index,B=base/200,W=road.width;
  if(!road.closed||road.zone(base+100)!=='city')return;
  const rand=seededRandom(16163+id*1301+base*911),R=(a,b)=>a+(b-a)*rand(),pick=a=>a[rand()*a.length|0];
  const [,accent,second,light]=worldLocales[id],dusk=light===1,night=!light;
  const forest=id===11||id===18,park=id===10||id===17||id===15,water=[0,1,3,6,8,16,17].includes(id)&&road.quayBlock(base)%3!==2;
  const {cos,sin,PI}=Math,bat=new Batch(),tints=new Map(),white=0xffffff;
  const air=new T.Color(night?0x7b93ba:dusk?0xffd2bf:forest?0xd1e4eb:0xffffff);
  function quad(a,b,c,d,t=15,col=white,gain=1,lo=0,hi=1,fade=1,start=0,end=1){
   const i=bat.v.length/3;
   if(!tints.has(col))tints.set(col,new T.Color(col).multiply(air));
   const clr=tints.get(col),r=clr.r*gain,g=clr.g*gain,h=clr.b*gain;
   bat.v.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z);
   bat.c.push(r*fade,g*fade,h*fade,r*fade,g*fade,h*fade,r,g,h,r,g,h);
   const u=(t%4)*.25+.001,v=1-((t>>2)+1)*.25+.001,y=v+.248*lo,z=v+.248*hi;
   const l=u+.248*start,border=u+.248*end;
   bat.uv.push(l,y,border,y,border,z,l,z);
   bat.ix.push(i,i+1,i+2,i,i+2,i+3);
  }
  const p=(x,y,z)=>({x,y,z}),add=(o,x,y,z)=>p(o.x+x,o.y+y,o.z+z);
  const radial=(o,a,r,y)=>add(o,cos(a)*r,y,sin(a)*r);
  function pole(a,b,baseR,tipR,t,col=white,n=5){
   for(let i=0;i<n;i++){
    const u=i*2*PI/n,v=(i+1)*2*PI/n;
    quad(radial(a,u,baseR,0),radial(a,v,baseR,0),radial(b,v,tipR,0),radial(b,u,tipR,0),t,col,.7+.35*cos(u),0,1,.57);
   }
  }
  function spray(o,a,w,h,t,intensity,lean=0,col=white){
   const top=radial(o,a+PI*.5,lean,h);
   quad(radial(o,a,-w*.5,0),radial(o,a,w*.5,0),radial(top,a,w*.5,0),radial(top,a,-w*.5,0),t,col,intensity,0,1,.47);
  }
  function palm(o,h,a){
   const mid=radial(o,a,h*.019,h*.45),top=radial(o,a,h*.069,h);
   pole(o,mid,.27,.18,9);pole(mid,top,.18,.156,9);
   pole(add(top,0,-1.06,0),top,.21,.39,10,0xc6af65);
   // Golden-angle phyllotaxis. Lower fronds droop, the newest shoots point up.
   for(let j=0;j<17;j++){
    const u=a+j*2.39996,f=j/17,r=R(.92,1.16)*Math.min(5.45,h*.51)*(1-.74*f*f);
    const lift=R(.86,1.08)*(-2.36+5.34*f),w=1.02-.31*f;
    let edge=(q,d)=>{
     const pt=radial(top,u,r*q,lift*q+4*q*(1-q)*(1.36-.53*f));
     return radial(pt,u+PI*.5,w*d,-Math.abs(d)*w*(.38+.26*d*sin(u+q*2.2)));
    };
    let i0=edge(0,-1),i1=edge(0,1),spine=top;
    const green=j<2?0xdfab72:dusk?0xd1ffdc:0xedffe4;
    for(let k=1;k<=3;k++){
     const right=edge(k/3,1),left=edge(k/3,-1),hub=edge(k/3,0);
     const lit=(.63+f*.65)*(.94+.46*sin(u))*(night?2.8:1.44);
     quad(i0,spine,hub,left,8,green,lit*(1+.34*cos(u)),(k-1)/3,k/3,k===1?.38:1,0,.5);
     quad(spine,i1,right,hub,8,green,lit*(1-.34*cos(u)),(k-1)/3,k/3,k===1?.38:1,.5,1);
     i0=left;i1=right;spine=hub;
    }
   }
  }
  function spruce(o,h,a,far=false){
   const w=h*R(.31,.56),tone=R(.88,1.47);
   if(!far)pole(o,add(o,0,h*.76,0),.22,.07,10,white,4);
   for(let j=0;j<(far?2:3);j++){
    spray(o,a+PI*j/(far?2:3),w,h,rand()<.29?5:4,tone,h*.018);
   }
   if(!far)for(let j=0;j<10;j++){
    const angle=a+j*2.4,f=j/10,extent=w*(.3-f*.21);
    spray(radial(o,angle,extent,h*(.145+f*.575)),angle+1.57,extent*1.35,h*.24,4,tone*1.48,-extent*.4);
   }
  }
  function crown(o,h,a,t,far=false){
   const cherry=t===42,slim=t===44,r=h*(cherry?.35:slim?.143:.298),tilt=R(.018,.061);
   const branch=radial(o,a,h*tilt,h*(cherry?.27:.37));
   const tip=add(branch,0,.43*h,0),tile=cherry?6:pick([0,1,2,3]);
   const gain=cherry?R(1.05,1.65):R(.94,1.43);
   pole(o,branch,h*.025,h*.017,10,white,far?3:5);
   pole(branch,tip,h*.017,h*.004,10,white,3);
   const n=far?4:8;
   for(let i=0;i<n;i++){
    const u=a+2.4*i,f=i/n,spread=r*R(.56,1.17)*(1-.51*f);
    const knot=radial(branch,u,spread,h*(.101+.315*f+R(-.036,.028)));
    const bud=radial(knot,u,spread*.21,h*.086);
    {
     const base=add(branch,0,f*h*.21,0);
     const end=radial(bud,u,.047,0);
     quad(radial(base,u,.125,0),radial(base,u,-.125,0),radial(bud,u,-.047,0),end,10);
     quad(radial(base,u+1.57,.124,0),radial(base,u+1.57,-.124,0),radial(bud,u+1.57,-.047,0),radial(bud,u+1.57,.047,0),10);
    }
    const h0=h*(cherry?.39:.46),w0=r*R(1.37,2.27);
    for(let j=0;j<2;j++)spray(knot,u+j*1.53,w0,h0,cherry?pick([6,7]):tile,gain*(.78+.32*f),R(-.2,.2)*h);
   }
  }
  // Each elevated structure has its own rigid frame. Reject columns whose
  // foundations would overlap the far side of a switchback or crossover.
  let crossing=null;
  function overpass(s,kind){
   const skew=kind===0?.38:kind===1?.09:0;
   const urban=kind!==0,steel=kind===1;
   const left=(urban?W+4:W+8.5),half=urban?2.2:5.1;
   
   const axis=road.at(s),dx=cos(axis.a),dz=sin(axis.a);
   const f=(x,y,z)=>p(axis.x+x*dx+(z+skew*x)*dz,y,axis.z+x*dz-(z+skew*x)*dx);
   for(const sign of [-1,1]){
    const station=s+sign*left*skew,target=f(sign*left,0,0),point=road.point(station,sign*left);
    const error=Math.hypot(point.x-target.x,point.z-target.z);
    if(!road.isClear(station,sign*left,(urban?2.2:5.5)+error))return;
   }
   const h=urban?R(7.6,11):R(14.5,21),span=urban?left+3:133;
   const dark=steel?0x302c2c:0x454d60,tint=steel?0x95422a:0xa9b3bb;
   const box=(x,y,z,w,t,d,col,tile=15)=>{
    let a=f(x-w/2,y,z-d/2),b=f(x+w/2,y,z-d/2),c=f(x+w/2,y,z+d/2),e=f(x-w/2,y,z+d/2);
    const up=o=>add(o,0,t,0);
    quad(a,b,up(b),up(a),tile,col,.98);
    quad(c,e,up(e),up(c),tile,col,.72);
    quad(e,a,up(a),up(e),tile,col,.56);
    quad(b,c,up(c),up(b),tile,col,.66);
    quad(a,b,c,e,tile,col,.33);
   };
   const beam=(x,y,X,Y,z,w,col)=>{
    const l=Math.hypot(X-x,Y-y),r=(Y-y)*w/l,b=(x-X)*w/l;
    quad(f(x-r,y-b,z),f(X-r,Y-b,z),f(X+r,Y+b,z),f(x+r,y+b,z),15,col);
   };
   for(const side of [-1,1]){
    const x=left*side;
    box(x,-1,0,urban?1.65:2.9,h+1,urban?3.4:8,steel?tint:white,11);
    box(x,h-1.1,0,urban?2.38:4.2,1.1,half*1.83,tint,11);
    box(x,-1,0,urban?2.2:3.8,2,half*1.63,dark);
    if(urban&&!steel){
     box(x,0,0,2.53,h+5.24,3.43,0x506a86,11);
     for(let deck=1;deck<h+4;deck+=2.3)box(x,deck,-1.73,2.25,.18,.1,second);
     box(x,h+5.28,0,2.76,.21,4.12,accent);
    }
    if(!urban)for(let j=1;j<=3;j++){
     const off=x+j*34*side;
     const near=road.point(s+off*skew,off),goal=f(off,0,0);
     if(Math.hypot(near.x-goal.x,near.z-goal.z)<1.5&&road.isClear(s+off*skew,off,7))
      box(off,-1,0,2.6,h+1,7.8,white,11);
    }
   }
   for(let j=0;j<6;j++)box(0,h,-half+(j+.5)*half/3,span*2,urban?.66:1.73,half*.28,dark);
   const deck=h+(urban?.68:1.66);
   box(0,deck,0,span*2,.54,half*2,white,11);
   for(const side of [-1,1]){
    const z=side*half,y=deck+.54,H=urban?3.55:1.26;
    box(0,y+H,z,span*2,.22,.19,tint);
    box(0,y,z,span*2,.23,.23,dark);
    if(urban&&!steel){
     box(0,y+.24,z,span*2,H-.25,.104,0x244360);
     box(0,y+H-.38,z+side*.094,span*2,.15,.105,second);
     for(let i=-10;i<10;i++){
      let x=i*span/10;
      box(x,y,z+side*.084,.126,H,.12,tint);
      if(i%3!==1)box(x+span/20,y+.55,z+side*.06,span*.08,1.47,.05,pick([0xffd293,0x719ba4,0x4a6d8a]));
     }
    }else{
     for(let i=-12;i<12;i++){
      let x=i*span/12;
      box(x,y,z,.135,H,.14,tint);
      if(steel){
       beam(x,y,x+span/12,y+H,z+side*.09,.124,tint);
       beam(x,y+H,x+span/12,y,z+side*.09,.106,tint);
      }
     }
     if(!steel)box(0,y+.71,z,span*2,.08,.12,tint);
    }
    if(urban)box(0,y-.27,z+side*.16,span*2,.11,.08,steel?0xd0a062:accent);
   }
   if(urban){
    box(0,deck+4.25,0,span*2,.35,half*2+.28,dark);
    for(let k=-4;k<=4;k++)box(k*2.51,h-.07,0,.62,.074,3.73,night?0xa6faff:0xcad2da);
   }
   crossing=s;
  }
  if(B>0&&B%5!==0&&B%6!==0){
   if([11,18,14,10,13,12,15,17].includes(id)&&B%7===2)overpass(base+66,0);
   else if([8,7,2].includes(id)&&B%4===2)overpass(base+77,1);
   else if([1,3,4,5,6,9,16].includes(id)&&B%3===2)overpass(base+148,2);
  }
  // Track-indexed overlapping knolls keep the wooded horizon coherent
  // through turns. All footprints use a conservative disk clearance test.
  const hill=forest||[0,5,10,13,15,17,14].includes(id);
  for(const side of [-1,1]){
   if(water&&side===road.quaySide)continue;
   if(hill)for(let j=0;j<5;j++){
    const s=base+j*40+20,r=R(28,36),x=side*(W+r+(forest?5:19)+R(0,8));
    if(!road.isClear(s,x,r+2.5))continue;
    const h=(forest?15:park?6:10)*(1+.38*sin(s*.019))+R(2,6);
    const o=road.point(s,x),node=(u,q)=>radial(o,u,r*q,(1-q*q)*h*(1+q*(.088*sin(u*3+s)+.059*cos(u*5+s)))-1.4);
    for(let k=0;k<20;k++){
     const u=k*PI/10,v=(k+1)*PI/10;
     for(let row=0;row<6;row++){
      const f=row/6,q=f+1/6;
      quad(node(u,q),node(v,q),node(v,f),node(u,f),12,forest?0x9ab7ac:0xcaca98,.83+.23*sin(u));
     }
    }
    for(let k=0;k<35;k++){
     const a=k*2.399,scrub=node(a,.64+.32*(.5+.5*sin(k*71.+s)));
     scrub.y-=1.13;
     spray(scrub,a+1.57,5.+sin(k+s),2.98+cos(a*1.34),k%2===0?2:14,.76);
    }
    for(let k=0;k<(forest?18:9);k++){
     const u=rand()*2*PI,q=Math.sqrt(rand())*.88,spot=node(u,q),ht=R(9,17);
     spot.y-=1.38;
     if(forest||id===0||id===5)spruce(spot,ht,u,true);
     else{
      const col=id===13?0xf3d49f:0xd0dfcd;
      spray(spot,u,ht*.93,ht,pick([0,1,2]),1.1,.25,col);
      spray(spot,u+1.57,ht*.93,ht,pick([0,1,2]),.92,-.42,col);
     }
    }
   }
   if(forest||park||id===12)for(let k=0;k<34;k++){
    const s=base+(k+rand())*200/34,x=side*R(W+3,W+6);
    if(!road.isClear(s,x,1.56))continue;
    const o=road.point(s,x,-.26);
    spray(o,o.a+1.57,5.8,R(.96,1.86),14,1);
    if(k%3===1)spray(o,o.a+.93,3.7,R(1.7,3.9),id===15?13:2,.86);
   }
  }
  for(const [s,x,t,h] of group.userData.plants||[]){
   if(crossing!==null&&Math.abs(s-crossing)<(forest?19:8))continue;
   if(!road.isClear(s,x,1.52))continue;
   const o=road.point(s,x,-.3),a=R(0,PI*2),start=bat.v.length;
   if(t===43)palm(o,h*(id===6?1.23:id===4?1.12:1),a);
   else if(t===40&&rand()<.89)spruce(o,h*1.22,a);
   else crown(o,h*(id===15?.78:1),a,t,Math.abs(x)>W+20);
   if(Math.abs(x)<W+7){
    for(let j=0;j<3;j++)spray(radial(o,j*2.4,.45,0),a+j*1.79,2.16,R(1.55,2.42),park||t===43?13:2,.84);
   }
   // Trim the low canopy to a safe planting disk, including alpha-cutout
   // corners and adjacent hairpins. Taller branches can extend over the verge.
   let radius=0;
   for(let i=start;i<bat.v.length;i+=3){
    if(bat.v[i+1]<4.6)radius=Math.max(radius,(bat.v[i]-o.x)**2+(bat.v[i+2]-o.z)**2);
   }
   radius=Math.sqrt(radius);
   if(radius>1.52&&!road.isClear(s,x,radius)){
    let lo=1.52,hi=radius;
    for(let j=0;j<5;j++){
     const test=(lo+hi)*.5;
     if(road.isClear(s,x,test))lo=test;
     else hi=test;
    }
    for(let i=start;i<bat.v.length;i+=3){
     const dx=bat.v[i]-o.x,dz=bat.v[i+2]-o.z;
     const maxR=lo+Math.max(0,bat.v[i+1]-4.6)*.82;
     if(dx*dx+dz*dz>maxR*maxR){
      const factor=maxR/Math.sqrt(dx*dx+dz*dz);
      bat.v[i]=o.x+dx*factor;bat.v[i+2]=o.z+dz*factor;
     }
    }
   }
  }
  if(bat.v.length)group.add(bat.mesh(this.material));
  delete group.userData.plants;
 }
}
