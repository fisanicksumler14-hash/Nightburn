'use strict';
const T=THREE;
function createTex(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(canvas);
 tex.colorSpace=T.SRGBColorSpace;
 return tex;
}
// Radiance strips and the night skyline reflected in the clear coat.
function studio(renderer){
 const w=512,h=256,data=new Float32Array(w*h*4),rand=seededRandom(781);
 for(let i=0;i<w;i++){
  const tower=20+Math.sin(i*.14)*12+Math.sin(i*.5)*5,lit=rand()>.4;
  for(let j=0;j<h;j++){
   const a=(j-128)/128,idx=(j*w+i)*4;
   let c=[.043,.051,.072],t=i%128;
   if(a>0)c=[.31,.46,.87];
   if(j>118&&j<128+tower)c=lit&&j%4<2?[.3,.56,.66]:[.014,.027,.05];
   if(a>.66)c=[.11,.18,.27];
   if((a>.33&&a<.39&&t<78)||(a>.62&&a<.703&&t>38))c=[5.4,6.1,7];
   if(a>-.12&&a<.53&&(t<5||t>120))c=[2.2,4.6,8];
   if(a>-.11&&a<.22&&t>34&&t<45)c=[7,1.6,.43];
   if(a>-.2&&a<.25&&t>87&&t<90)c=[1,6,9];
   if(a>-.17&&a<-.14)c=[.6,.98,1.7];
   data.set([...c,1],idx);
  }
 }
 const env=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
 const gen=new T.PMREMGenerator(renderer),content=gen.fromEquirectangular(env);
 gen.dispose();env.dispose();return content.texture;
}
function makeAsphalt(){
 const w=512,rnd=seededRandom(430),data=new Uint8Array(w*w*4);
 for(let i=0;i<w*w;i++){
  const r=rnd();data.set([255*r,255*rnd(),255*rnd(),255],i*4);
 }
 const t=new T.DataTexture(data,w,w,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
function pavement(rt){
 return new T.ShaderMaterial({side:T.DoubleSide,
  uniforms:{rain:{value:0},elapsed:{value:0},tube:{value:0},urban:{value:0},refl:{value:rt.texture},noiseMap:{value:makeAsphalt()},res:{value:new T.Vector2()},beam:{value:new T.Vector3()},rot:{value:0},width:{value:10.8},damp:{value:1},circuit:{value:0},skyTone:{value:new T.Color()},curb:{value:new T.Color()},day:{value:0},lengthM:{value:4800},brake:{value:1},others:{value:Array.from({length:5},()=>new T.Vector2())}},
  vertexShader:`
   varying vec3 wp;varying vec2 road;
   void main(){
    wp=position;road=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:`
   uniform sampler2D refl,noiseMap;
   uniform vec2 res;
   uniform vec3 beam;
   uniform vec2 others[5];
   uniform float rain,elapsed,tube,urban,rot,lengthM, brake, width, damp, circuit, day;
   uniform vec3 skyTone, curb;
   varying vec3 wp; varying vec2 road;
   float stripe(float v,float width,float aa){return 1.-smoothstep(width-aa,width+aa,abs(v));}
   void main(){
    vec3 cameraRay=cameraPosition-wp;
    float dist=length(cameraRay),x=abs(road.x),s=road.y;
    vec2 st=gl_FragCoord.xy/res;
    st.y=1.-st.y;
    vec2 uv=vec2(road.x,s);
    float aa=clamp(fwidth(road.x)*.65,.008,.16);
    // Independent scales for surface aggregate, wheel polishing, repairs and standing water.
    vec3 g=texture2D(noiseMap,uv*vec2(.207,.139)).rgb-.5;
    vec3 n=texture2D(noiseMap,uv*vec2(.049,.071)).rgb-.5;
    vec3 chips=texture2D(noiseMap,uv*vec2(.012,.016)).rgb-.5;
    vec3 small=texture2D(noiseMap,uv*vec2(.0041,.0074)).rgb-.5;
    vec3 large=texture2D(noiseMap,uv*vec2(.00065,.00035)).rgb-.5;
    vec3 wear=texture2D(noiseMap,uv*vec2(.023,.00053)).rgb-.5;
    float grime=small.b*.29+large.x*.68+chips.b*.13+wear.b*.26;
    float rough=clamp(.46+g.g*.9+n.r*.66+chips.g*.44+grime*.32,0.,1.);
    float tyre=stripe(mod(road.x+2.4,4.8)-2.4,1.62,.41);
    float path=road.x+3.42*sin(s*.020)+.61*sin(s*.097);
    float rub=stripe(abs(path)-.84,.173,.09+aa)*smoothstep(-.28,.24,large.z+wear.r*.56);
    float seam=stripe(mod(s+8.+small.r*.048,16.)-8.,.015,.012+aa);
    float crack=stripe(abs(road.x+1.47*sin(s*.045)+.08*sin(s*1.2)+.05*small.b+.037*chips.r)-3.7,.013,.014+aa)*smoothstep(-.23,.12,large.b);
    float grooves=stripe(abs(mod(road.x+2.4,4.8)-2.4)-1.5,.26,.21+aa);
    float tread=mix(1.,.28,grooves*smoothstep(-.4,.4,large.x+small.r));
    float wet=mix(damp,1.,rain)*(1.-tube*.58);
    float pool=smoothstep(.18,.5,grime+.27*wet+.14*smoothstep(width-2.,width-.6,x))*tread;
    float dry=clamp((1.-pool)*(.86-.19*wet)+rough*.38,.016,1.);
    float splash=sin(65.*length(fract(uv*2.)-.5)-elapsed*27.)*rain*.058*small.b;
    vec2 offset=(n.xy*.51+g.xy*.62+chips.rg*.52+small.rg*.29+vec2(splash))*vec2(.016,.093)*dry;
    vec2 p=clamp(st+offset,vec2(.001),vec2(.999));
    vec3 ref=texture2D(refl,p).rgb*.48;
    ref+=texture2D(refl,p+vec2(.001,.025*dry)).rgb*.26+texture2D(refl,p-vec2(.001,.025*dry)).rgb*.26;
    float grazing=1.-clamp(cameraRay.y/dist,0.,1.);
    float bright=smoothstep(.09,.45,day)*(1.-rain*.86)*(1.-tube);
    float lit=cityShadow(wp);
    vec3 tint=mix(vec3(.012,.016,.024),vec3(.093,.094,.107),day);
    vec3 asphalt=tint*clamp(.54+rough*.79+grime*.27+wear.r*.39+n.b*.53+g.r*.78,.26,2.36);
    asphalt*=.81+.16*tyre;
    asphalt*=1.-.39*rub-.52*crack-.44*seam;
    asphalt*=1.-pool*.39;
    float lamp=pow(max(0.,1.-length(vec2((x-width+2.)*.101,(mod(s+20.,40.)-20.)*.081))),1.63);
    float warmLight=step(.5,fract(floor((s+20.)/40.)*.381+.17));
    asphalt+=mix(vec3(.035,.069,.094),vec3(.119,.068,.029),warmLight)*lamp*(1.-bright)*(.46+rough);
    // Light reflected from floodlights across polished vehicle tracks.
    float curbSplash=exp(-max(0.,width-x)*.36)*(.22+.78*lamp);
    asphalt+=curbSplash*mix(skyTone*.32,vec3(.02,.028,.032),day)*(.62+.8*rough);
    // Wet streets carry streaks of reflected light. Dry tarmac retains a grazing highlight.
    vec3 color=asphalt*(1.-tube*.54);
    float fres=.155+.84*pow(grazing,3.);
    float reflWeight=(.10+.89*wet)*(.34+fres*.7)*(.74-.54*dry+.41*pool);
    color+=ref*reflWeight*(1.-.48*day);
    vec2 streak=vec2(n.r*.005,.051*dry+rain*.019);
    vec3 trail=(texture2D(refl,p+streak).rgb+texture2D(refl,p-streak).rgb+
      texture2D(refl,p+streak*1.96).rgb+texture2D(refl,p-streak*1.96).rgb)*.25;
    color+=max(vec3(0.),trail-.106)*wet*mix(.24,.54,grazing)*(1.23-dry*.67)*(.38+rough);
    color*=1.-.081*grooves;
    vec2 delta=wp.xz-beam.xz;
    float f=-(delta.x*sin(rot)+delta.y*cos(rot)),l=abs(delta.x*cos(rot)-delta.y*sin(rot));
    float head=smoothstep(1.55,5.,f)*(1.-smoothstep(5.,31.,f))*(1.-smoothstep(.38,3.3+.12*f,abs(l-1.34)));
    float red=smoothstep(1.55,2.55,-f)*(1.-smoothstep(2.4,6.6,-f))*(1.-smoothstep(.15,1.24,abs(l-.67)));
    float dash=stripe(mod(road.x+2.4,4.8)-2.4,.075,aa)*step(mod(s+2.,11.),4.8)*step(x,width-1.7);
    float line=stripe(abs(x-.134),.055,aa);
    float lane=mix(1.,.62*urban,circuit)*smoothstep(27.,40.,s);
    float edge=stripe(x-width+1.12,.105,aa)+stripe(x-width+.15,.042,aa);
    float boxes=stripe(abs(mod(s+7.,11.)-5.5)-2.,.076,.03)*step(abs(x-3.6),1.45)*step(0.,s)*step(s,34.);
    float finish=min(abs(s-38.*(1.-circuit)),abs(s-lengthM));
    float flag=step(finish,1.05)*(.1+.90*mod(floor((s+.35)*1.42857)+floor(road.x*1.42857),2.));
    float scuff=clamp(.79+n.g*.47+chips.g*.38+small.g*.27+wear.y*.31,.06,1.);
    vec3 paint=vec3(.67,.72,.75)*(dash*step(.6,x)*lane+flag+boxes)+mix(vec3(.97,.66,.25),vec3(.69,.7,.69),urban)*edge+vec3(.97,.58,.15)*line*lane*.87;
    float border=smoothstep(width-.99-aa,width-.99+aa,x);
    vec3 kerb=mix(vec3(.87,.9,.92),curb,step(1.55,mod(s,3.1)));
    kerb*=.91+.09*sin(s*9.)-.21*stripe(mod(s,1.55),.055,.035);
    color=mix(color,kerb*(rough*.24+.22+.31*day)+ref*wet*.15,border*circuit*scuff*(1.-urban*.94));
    color+=paint*(.27+rough*.53+head*.41)*scuff;
    // Coarse aggregate, small tar repairs and the dark back edge of a patch.
    vec2 repair=abs(vec2(mod(road.x+2.1,6.8)-3.4,mod(s+15.+floor((road.x+2.1)/6.8)*12.,38.)-19.));
    float edgeRepair=max(repair.x-1.16,repair.y-2.62)+chips.g*.024+small.b*.043;
    float repaved=1.-smoothstep(-aa,aa,edgeRepair);
    color*=1.-repaved*.139-.39*stripe(edgeRepair,.018,aa);
    color*=1.+(n.r*.27+g.g*.31+chips.b*.142+wear.x*.078)*(1.-pool*.8);
    float edgeAO=smoothstep(width-1.1,width+.16,x);
    color*=mix(vec3(.34,.445,.61),vec3(1.23,1.074,.92),lit)*bright+vec3(1.-bright);
    vec3 R=reflect(-cameraRay/dist,normalize(vec3((g.x+n.x)*.068*dry,1.,(n.y+chips.y)*.063*dry)));
    float spec=pow(max(0.,dot(R,cityLightDir)),32.+(1.-dry)*82.);
    color+=vec3(1.,.657,.38)*bright*lit*spec*(.12+.8*wet)*(.48+rough);
    color*=1.-edgeAO*.74;
    color*=1.-.5*stripe(l-.847,.147,.128)*stripe(abs(f)-1.34,.27,.28);
    color+=vec3(.089,.137,.176)*head*(rough+.35)*(1.-bright*.86);
    color+=vec3(1.,.012,.008)*red*(rough+.3)*(.087+.093*wet)*brake;
    for(int i=0;i<5;i++){
     vec2 xy=uv-others[i];
     color*=1.-.962*(1.-smoothstep(1.97,3.22,length(xy*vec2(1.77,1.))));
     color*=1.-.6*stripe(abs(xy.x)-.839,.149,.096)*stripe(abs(xy.y)-1.33,.295,.27);
     color+=vec3(.18,.002,.004)*(1.-smoothstep(.28,1.7,length((xy+vec2(0.,2.92))*vec2(1.1,.61))))*(.32+rough);
    }
    color*=1.-.985*(1.-smoothstep(1.97,3.22,length(vec2(l*1.83,f))));
    color=mix(color,skyTone*.64,smoothstep(82.-rain*31.,385.-rain*111.,dist));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`});
}
function glowTex(){
 return createTex(128,128,(ctx,w,h)=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [p,alpha] of [[0,1],[.07,.87],[.16,.44],[.37,.158],[.68,.043],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+alpha+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 });
}
function atlas(){
 const rand=seededRandom(876);
 const t=createTex(2048,2048,(ctx,w,h)=>{
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){
   ctx.save();ctx.translate(i%4*512,Math.floor(i/4)*512);
   if(i<6){
    const hue=[204,216,189,225,205,217][i];
    ctx.fillStyle='hsl('+hue+',46%,'+(i%3+7)+'%)';ctx.fillRect(0,0,512,512);
    for(let j=0;j<32;j++){
     let dark=rand()<.42,warm=rand()<.22;
     for(let k=0;k<16;k++){
      const lit=!dark&&rand()>.49;
      const h=warm&&lit?31:hue;
      ctx.fillStyle='hsl('+h+','+(35+rand()*33)+'%,'+(lit?(rand()*53+25):6+rand()*12)+'%)';
      ctx.fillRect(32*k+1,j*16+1,29,i%2===0?10:13);
      ctx.fillStyle='#020a1877';ctx.fillRect(32*k+15,j*16,2,15);
      if(rand()<.4)ctx.fillRect(32*k+2,j*16,29,5);
     }
     if(i%2&&j%4===0){ctx.fillStyle='#7898c03f';ctx.fillRect(0,j*16,512,2)}
    }
   }else if(i<12){
    let bg=['#ff4907','#123043','#001323','#0b1724','#131b28','#233147'][i-6];
    ctx.fillStyle=bg;ctx.fillRect(0,0,512,512);
    ctx.fillStyle=i===7?'#43ebff':'#fff';
    if(i<8){
     ctx.translate(40,0);
     for(let k=0;k<3;k++){
      let x=145*k;
      ctx.beginPath();ctx.moveTo(x,65);ctx.lineTo(x+77,65);ctx.lineTo(x+155,256);ctx.lineTo(x+77,447);ctx.lineTo(x,447);ctx.lineTo(x+78,256);ctx.fill();
     }
    }else{
     let name=['NIGHTBURN','FINISH','APEX   //   GT','夜  燃'][i-8];
     ctx.fillStyle=['#ff5920','#faffee','#20d4ff','#ffdad2'][i-8];
     ctx.fillRect(0,8,512,13);ctx.fillRect(0,490,512,13);
     ctx.font='italic 1000 163px Arial, Microsoft YaHei';ctx.textAlign='center';
     ctx.save();ctx.translate(256,256);ctx.scale(1,2.25);ctx.fillText(name,0,60,465);ctx.restore();
     for(let x=6;x<495;x+=17){ctx.fillRect(x,35,11,26);ctx.fillRect(x,451,11,26)}
    }
   }else if(i<=14){
    ctx.fillStyle='#0f2136';ctx.fillRect(0,0,512,512);
    ctx.fillStyle='#365165';ctx.fillRect(0,0,512,7);
    for(let j=0;j<8;j++){
     ctx.fillStyle=j%2?'#0d2737':'#13303e';ctx.fillRect(0,j*64+7,512,56);
     ctx.fillStyle=i===12?'#36bcdf':i===13?'#ff6711':'#ff3555';ctx.fillRect(0,j*64+50,512,3);
    }
   }
   ctx.restore();
  }
 });t.anisotropy=4;return t;
}
// A single opaque atlas pass per 200 metres keeps the number of draw calls low.
class Batch {
 constructor(){this.v=[];this.uv=[];this.c=[];this.ix=[]}
 quad(a,b,c,d,col=0xffffff,t=15,flip=false,lit=1){
  let start=this.v.length/3,clr=new T.Color(col).multiplyScalar(lit);
  for(let p of [a,b,c,d]){this.v.push(p.x,p.y,p.z);this.c.push(clr.r,clr.g,clr.b)}
  let u=t%4/4+.001,v=1-(1+Math.floor(t/4))/4+.001,du=.248;
  if(flip){u+=du;du=-du}
  this.uv.push(u,v,u+du,v,u+du,v+.248,u,v+.248);
  this.ix.push(start,start+1,start+2,start,start+2,start+3);
 }
 mesh(material){
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.v,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setIndex(this.ix);
  return new T.Mesh(g,material);
 }
}
function cityChunk(road,base,mat,flare){
 const batch=new Batch(),group=new T.Group(),rand=seededRandom(base+2381);
 const P=(s,x,y)=>road.point(s,x,y),Q=(...args)=>batch.quad(...args);
 const zone=road.zone(base),theme=road.index-19;
 const cyan=[0x4deaff,0xff4156,0x4bf6ff][theme],gold=[0xff5b13,0xff970c,0x904cff][theme];
 const low=0x101f32,med=0x2a4157,hi=0x647286;
 function post(s,x,y,w,h,color,depth=w){
  const a=P(s-depth/2,x-w/2,y),b=P(s-depth/2,x+w/2,y),c=P(s+depth/2,x+w/2,y),d=P(s+depth/2,x-w/2,y);
  const top=p=>({...p,y:y+h});
  Q(a,b,top(b),top(a),color);Q(b,c,top(c),top(b),color,15,false,.51);Q(d,a,top(a),top(d),color,15,false,.71);
  Q(c,d,top(d),top(c),color);Q(top(a),top(b),top(c),top(d),color);
 }
 function front(s,x,y,w,h,color,t=15,flip=false){
  Q(P(s,x-w/2,y),P(s,x+w/2,y),P(s,x+w/2,y+h),P(s,x-w/2,y+h),color,t,flip);
 }
 function side(s,l,x,y,h,color,t=15){
  Q(P(s,x,y),P(s+l,x,y),P(s+l,x,y+h),P(s,x,y+h),color,t);
 }
 function flat(s,l,y,x,w,color){
  Q(P(s,x,y),P(s,x+w,y),P(s+l,x+w,y),P(s+l,x,y),color);
 }
 function wire(a,b,width,color){
  Q(a,b,{...b,x:b.x+width,y:b.y+width},{...a,x:a.x+width,y:a.y+width},color);
 }
 function halo(s,x,y,w,h,color){
  const a=P(s,x-w/2,y-h/2),b=P(s,x+w/2,y-h/2);
  glows.quad(a,b,{...b,y:b.y+h},{...a,y:a.y+h},color);
  glows.uv.splice(-8,8,0,0,1,0,1,1,0,1);
 }
 let glows=new Batch();
 const start=base===0?38:base===road.len?base:null;
 if(start!==null){
  for(let d of [-1,1]){
   post(start,d*10.91,0,1.15,9.4,low,.9);
   front(start-.5,d*10.91,0,.23,9.2,gold);
   front(start-.52,d*10.46,0,.07,9.2,0xffffff);
   front(start-.52,d*7.5,6.4,4.1,2.6,0xffffff,6,d<0);
  }
  post(start,0,6,23,3.4,low,.85);
  front(start-.54,0,6.22,10.7,2.96,0xffffff,start===38?8:9);
  for(let y of [6.05,9.25])front(start-.5,0,y,22.5,.085,cyan);
  for(let j=-4;j<=4;j++){front(start-.55,j*2,5.84,1.5,.17,0xeeffff);halo(start-.7,j*2,5.85,5,2,cyan)}
 }
 for(let i=0;i<200;i+=10){
  let s=base+i;
  const k=road.at(s).k,accent=zone==='tunnel'?gold:cyan;
  for(let d of [-1,1]){
   let x=d*10.8;
   side(s,10,x,-.5,1.22,med);
   side(s,10,x-d*.02,.045,.1,low);
   side(s,10,x-d*.03,.33,.07,i%20===0?hi:low);
   side(s,10,x-d*.05,.61,.078,i%20?0xbacbdd:accent);
   flat(s,10,.73,x,.65*d,hi);
   side(s,10,x+d*.13,1.02,.105,hi);
   side(s,10,x+d*.11,1.05,.033,0xc8eaff);
   for(let j=0;j<10;j+=5){
    post(s+j,x,.71,.095,.4,med,.18);
    front(s+j-.1,x,.75,.13,.21,d<0?0xff6316:0xf5fcff);
   }
   if(Math.abs(k)>.0028&&k*d<0&&i%20===0){
    front(s,x,1.2,1.94,1.27,0xffffff,6,d>0);halo(s-.1,x,1.7,4.5,3.5,0xff4900);
   }
   if(zone==='tunnel'){
    side(s,10,12*d,0,9,0xadb8c5,12+theme);
    post(s,11.76*d,0,.4,9,med,.5);
    side(s,10,11.38*d,1.58,.3,accent);
    side(s,10,11.38*d,1.98,.06,0xfffbce);
    side(s,10,11.4*d,5,.12,cyan);
    flat(s,8.9,8.41,d*5,d*.62,0xe2fbff);
    flat(s,10,8.4,d*9.3,d*.18,accent);
    front(s,7.1*d,7.75,9.8,.69,med);
    front(s-.04,7.1*d,7.76,9.8,.09,accent);
    halo(s-.2,7*d,7.72,11,3,accent);
   }else{
    if(i%40===0){
     post(s,11.6*d,0,.16,8.67,hi);
     front(s-.12,11.6*d,1.52,.09,6,accent);
     wire(P(s,11.48*d,8.57),P(s,9.36*d,9.13),.15,hi);
     post(s,8.36*d,9.1,2.42,.16,hi,.6);
     front(s-.32,8.3*d,8.97,2.25,.16,0xe9ffff);
     halo(s-.4,8.3*d,9,10,6.8,d>0?0x68abff:0x70dfff);
     halo(s-.42,8.3*d,9,6,1.1,0xffffff);
    }
    if(zone==='bridge'){
     side(s,10,x+d*.48,1.13,.145,accent);
     let span=i<100?50:150;
     if(i===span){
      post(s,13.5*d,-4,2.12,44,med,2.8);
      front(s-1.5,13.3*d,0,.32,40,accent);
      front(s-1.53,12.53*d,0,.12,40,0xc4fcff);
      post(s,0,30,28,1.6,hi);
      front(s-1.1,0,30,26,.28,accent);
      wire(P(s,13*d,13),P(s,4*d,30),.69,med);
      halo(s-1.6,13.45*d,40,5,5,0xff2233);
     }else{
      wire(P(s,11.85*d,.41),P(base+span,13.5*d,38),.14,0x6890a9);
      wire(P(s,11.65*d,.43),P(base+span,13.16*d,38),.052,cyan);
     }
    }
   }
  }
  if(zone==='tunnel'){
   flat(s,10,8.56,-12,24,0x101f2a);
   if(i===0){
    front(s-.05,0,8.6,38,5,med);front(s-.12,0,8.6,26,.31,gold);
    for(let d of [-1,1])front(s-.2,15.4*d,0,6.8,9,med);
   }
  }
 }
 if(zone==='city'){
  for(let d of [-1,1]){
   let open=theme!==1&&d===(base%800===0?-1:1);
   for(let row=0;row<2;row++){
    if(open)continue;
    for(let j=0;j<196;j+=row===0?32:48){
     let s=base+j+rand()*7,width=17+rand()*13,depth=21+rand()*8;
     let x=d*(18+rand()*12+row*43),h=12+rand()*rand()*86+row*30;
     let col=rand()<.5?gold:cyan;
     // Quay walls below the viaduct continue to the waterline.
     front(s-.04,x+d*width/2,-110,width,110,0x101e32);
     front(s-.07,x+d*width/2,-.57,width,.23,0x3a586f);
     side(s,depth,x-.02*d,-110,110,0x0b1b30);
     side(s,depth,x-.04*d,-.67,.16,cyan);
     let far=x+width*d,levelCount=Math.max(1,Math.round(h/35));
     for(let f=0;f<levelCount;f++){
      let bot=-3+(h+3)*f/levelCount,top=-3+(h+3)*(f+1)/levelCount;
      let tile=Math.floor(rand()*6);
      front(s,(x+far)*.5,bot,width,top-bot,0xffffff,tile);
      side(s,depth,x,bot,top-bot,0xaabeda,tile);
     }
     front(s-.05,(x+far)*.5,h-.47,width,.24,col);side(s,depth,x-d*.09,h-.47,.24,col);
     if(rand()<.59){
      front(s-.18,x,1,.21,h-1,col);front(s-.19,x+1.4*d,1,.085,h-1,col);
      halo(s-.26,x,h-.5,8,9,col);
     }
     if(row===0){
      if(j%64===0){
       front(s-.34,x+6*d,3,14,4.8,0xffffff,[8,10,11][(j/64+base/200+12)%3]);
       halo(s-.39,x+5*d,3.1,19,5,col);
      }
      side(s,depth,x-.21*d,-.4,2.96,0xffffff,12+theme);
      side(s,depth,x-.32*d,2.6,.17,col);
      for(let k=0;k<3;k++)side(s,depth,x-.35*d,8+k*.6,.14,col);
     }
    }
   }
  }
  if(base>0&&base%600===0&&base<road.len){
   let s=base+123;
   for(let d of [-1,1])post(s,14*d,-4,2,13,med,6);
   post(s,0,8,98,2,low,9);front(s-4.55,0,9.45,98,.2,hi);
   front(s-4.55,0,8.14,98,.15,gold);flat(s-4.5,9,8,-44,88,low);
   for(let i=-1;i<=1;i++)front(s-4.61,i*8,7,5.5,2.84,0xffffff,i===0?10:7,i>0);
  }
 }
 group.add(batch.mesh(mat));if(glows.v.length)group.add(glows.mesh(flare));
 return group;
}
function roadSurface(road,mat,start,end){
 let v=[],uv=[],ix=[];
 for(let s=start;s<=end;s+=1){
  let i=v.length/3;
  for(let l of [-road.width-.16,road.width+.16]){
   const p=road.point(s,l);v.push(p.x,0,p.z);uv.push(l,s);
  }
  if(i>0)ix.push(i-2,i-1,i,i,i-1,i+1);
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
 const mesh=new T.Mesh(g,mat);return mesh;
}
const climates=[
// Fog, reflected sky light, road wetness, curbs and time of day.
 [0xdd978c,0xffbb91,.54,0xe71916,.44],[0x2f6899,0x28cdff,1,0xee1726,0],
 [0xc58c67,0xffba71,.29,0x1469f4,.69],[0x72588b,0x56adfc,.51,0x0cd5ae,.13],
 [0x503353,0xff53c6,1,0xfe1c58,0],[0x523f53,0xf88031,.93,0xffcb10,0],
 [0xd68074,0xff9144,.5,0xe44014,.49],[0x9cbfe3,0xf7d499,.2,0xe51617,1],
 [0x936780,0xfc798e,.65,0x1678ee,.24],[0x244c79,0x21cfff,.92,0xe51b32,0],
 [0xcaafa1,0xffbb67,.24,0x168545,.94],[0x8d9ea9,0x8ed4e8,.64,0xff3d1a,.63],
 [0x788293,0x8ac8ff,.4,0x16171d,.54],[0x9fbde3,0xffc87a,.18,0xed2025,.98],
 [0xda8796,0xff9797,.44,0xf7c900,.52],[0xd48894,0xff88af,.42,0xe71c2d,.48],
 [0x4e3e7f,0x9c7aff,.95,0x20c7ec,0],[0x9fbdcf,0x92dcff,.25,0x239f61,1],
 [0x99b2ca,0xffcca1,.46,0xe92712,.74],[0x234869,0x62baff,1,0xff4f15,0],
 [0x562941,0xf62e55,.9,0xf9530a,0],[0x184867,0x52eaff,.93,0x43deff,0]
];
function skyDome(){
 return new T.Mesh(new T.SphereGeometry(888,72,40),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   uniforms:{haze:{value:new T.Color()},storm:{value:0}},
   vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 dir;
    void main(){
     vec3 ray=normalize(dir);
     vec3 col=vec3(0.);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
    }`
 }));
}
function disposeVehicle(root,glow){
 const mats=new Set(),geo=new Set();
 root.traverse(o=>{if(o.isMesh)geo.add(o.geometry);if(o.material)mats.add(o.material)});
 for(let g of geo)g.dispose();
 for(let m of mats){if(m.map&&m.map!==glow)m.map.dispose();m.dispose()}
 root.removeFromParent();
}
// Keep the display platform clear of track barriers even in portrait.
// A single instanced set of structural steel, wall panels and luminous fixtures.
// The showroom opens onto the actual 3D district, not a cylindrical photo.
function installPaddock(deck){
 const boxes=[],matrix=new T.Matrix4(),q=new T.Quaternion(),point=new T.Vector3(),scale=new T.Vector3();
 const box=(x,y,z,w,h,d,color,angle=0,boost=1)=>{
  q.setFromAxisAngle(new T.Vector3(0,1,0),angle);
  matrix.compose(point.set(x,y,z),q,scale.set(w,h,d));
  boxes.push([matrix.clone(),new T.Color(color).multiplyScalar(boost)]);
 };
 const strut=(a,b,width,color)=>{
  const dir=new T.Vector3().subVectors(b,a);
  q.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
  matrix.compose(point.copy(a).lerp(b,.5),q,scale.set(width,dir.length(),width));
  boxes.push([matrix.clone(),new T.Color(color)]);
 };
 const graphite=0x26303a,rail=0x495565,orange=0xff561a,ice=0xd1f2ff;
 for(let k=0;k<4;k++){
  const a=k*Math.PI/2,co=Math.cos(a),si=Math.sin(a);
  const put=(u,v,y,w,h,d,c,b=1)=>box(co*u+si*v,y,-si*u+co*v,w,h,d,c,a,b);
  const p=(u,v,y)=>new T.Vector3(co*u+si*v,y,-si*u+co*v);
  put(0,12.23,5.83,24.52,.49,1.2,graphite);
  put(0,12.13,.22,24.33,.44,.63,graphite);
  for(let i=-4;i<4;i++){
   let x=i*3;
   put(x,12,2.9,.105,5.8,.14,rail);
   put(x,11.97,1.08,.09,1.47,.22,0x637380);
   put(x+1.5,11.91,.64,2.94,.044,.079,rail);
   put(x+1.5,11.91,1.12,2.95,.069,.092,0x9aadb0);
   put(x+1.5,11.84,.431,2.96,.046,.031,i%4===0?orange:ice,1.9);
   if(i%2===0){
    put(x,11.82,2.98,.49,5.96,.4,graphite);
    put(x,11.59,2.98,.21,5.82,.085,rail);
    put(x,11.535,2.98,.046,5.27,.041,k%2?ice:orange,1.9);
    put(x,11.61,.44,.62,.88,.67,graphite);
    strut(p(x,11.6,3.55),p(x,9.5,5.82),.21,rail);
    if(i===-4||i===2){
     strut(p(x+.08,11.96,.5),p(x+5.96,11.96,5.61),.124,rail);
     strut(p(x+.08,11.96,5.61),p(x+5.96,11.96,.5),.124,rail);
    }
   }
   if(k<2){
    put(x+1.5,12.1,3.1,2.87,5.84,.35,0x101820);
    for(let n=0;n<20;n++)put(x+1.5,11.86,1.63+.18*n,2.82,.128,.064,n%4===0?0x273341:0x1d2733);
    put(x+1.5,11.66,1.11,2.8,1.18,.81,i%2?0x392022:0x252932);
    for(let r=0;r<4;r++)put(x+1.5,11.23,.83+.224*r,2.72,.031,.059,rail);
    put(x+1.5,11.67,1.76,2.88,.088,.96,0x606977);
    put(x+1.5,11.63,3.89,2.62,.052,.078,0xf7e2c8,2.47);
   }
  }
 }
 for(let j=-4;j<=4;j++){
  const x=j*3;
  box(x,5.88,0,.24,.48,24.7,graphite);
  box(x,5.62,0,.35,.072,24.6,rail);
  for(let z of [-7,0,7]){
   box(x+.63,5.7,z,.52,.22,5.75,graphite);
   box(x+.63,5.566,z,.27,.047,5.47,ice,0,3.47);
  }
 }
 box(0,6.14,0,25,.11,25,0x121923);
 // Rectangular soft boxes are captured by the car's cube camera.
 for(let side of [-1,1]){
  box(side*2.31,4.02,0,.281,.14,7.7,ice,0,3.3);
  box(0,4.02,side*3.7,4.53,.14,.29,ice,0,3.3);
  box(side*2.31,4.125,0,.51,.097,7.87,graphite);
  for(let z of [-3.4,3.4])box(side*2.31,5,z,.05,1.91,.05,rail);
 }
 const steel=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),boxes.length);
 steel.material.onBeforeCompile=s=>{
  s.fragmentShader='varying float facet;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=facet;\n#include <opaque_fragment>');
  s.vertexShader='varying float facet;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n facet=.42+.58*abs(dot(normalize(mat3(instanceMatrix)*normal),normalize(vec3(.61,.78,.3))));');
 };
 boxes.forEach(([m,c],i)=>{steel.setMatrixAt(i,m);steel.setColorAt(i,c)});
 steel.layers.enable(1);deck.add(steel);
 const mark=createTex(1024,128,g=>{
  g.fillStyle='#0e131b';g.fillRect(0,0,1024,128);
  g.fillStyle='#ff5518';for(let i=0;i<4;i++)g.fillRect(i*18+19,18,11,92);
  g.fillStyle='#f1fbff';g.textAlign='center';g.font='italic 900 92px Race,Arial';g.fillText('NIGHTBURN    /    MOTORSPORT',545,98,873);
 });
 for(let k=0;k<4;k++){
  let a=k*Math.PI/2;
  let panel=new T.Mesh(new T.PlaneGeometry(8.48,1.06),new T.MeshBasicMaterial({map:mark,fog:false}));
  panel.rotation.y=a+Math.PI;panel.position.set(11.49*Math.sin(a),4.69,11.49*Math.cos(a));
  panel.layers.enable(1);deck.add(panel);
 }
}
function roofDeck(rt,res){
 const mat=new T.ShaderMaterial({
  uniforms:{refl:{value:rt.texture},res:{value:res},noiseMap:{value:makeAsphalt()}},
  vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;
   uniform sampler2D refl,noiseMap;
   uniform vec2 res;
   void main(){
    float r=length(p);vec2 st=gl_FragCoord.xy/res;st.y=1.-st.y;
    vec2 n=texture2D(noiseMap,p*vec2(.164,.055)).rg-.5;
    vec3 reflected=texture2D(refl,st+n*.009).rgb;
    float deck=1.-smoothstep(3.63,3.657,r);
    float grid=step(.019,min(abs(mod(p.x+1.,2.)-1.),abs(mod(p.y+1.,2.)-1.)));
    float grain=.85+.45*n.r;
    vec3 color=(.16+.22*deck)*reflected*grain;
    color+=vec3(.064,.084,.116)*(deck+.31*grid)*grain;
    float aa=clamp(fwidth(r),.005,.055);
    float trim=1.-smoothstep(.018,.018+aa,abs(r-3.61));
    float tape=1.-smoothstep(.013,.013+aa,abs(r-3.72));
    float ticks=step(.50,fract(atan(p.y,p.x)*16.55));
    color+=vec3(1.,.12,.028)*(trim+(.12+.27*ticks)*exp(-abs(r-3.6)*8.));
    color+=vec3(.75,.9,1.)*(tape*.74+ticks*.48*step(abs(r-3.88),.07));
    color+=vec3(.16,.38,.68)*exp(-abs(r-9.)*2.);
    color*=.16+.84*smoothstep(1.42,2.85,length(p*vec2(1.9,1.)));
    color+=vec3(.32,.007,.008)*exp(-2.2*length(vec2((abs(p.x)-.7)*1.7,p.y-2.75)));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`});
 const g=new T.Group();
 g.floor=new T.Mesh(new T.CircleGeometry(26,144).rotateX(-Math.PI/2),mat);
 g.add(g.floor);
 for(let [h,rad,hex,y] of [[.48,25,0x0b1524,.23],[.064,24.96,0x5ddaff,.47],[.018,24.96,0xe1faff,.38]]){
  let band=new T.Mesh(new T.CylinderGeometry(rad,rad,h,144,1,true),new T.MeshBasicMaterial({color:hex,side:T.DoubleSide}));
  band.position.y=y;g.add(band);
 }
 installPaddock(g);g.visible=false;return g;
}
class NightWorld {
 constructor(canvas){
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const S=this.scene=new T.Scene();
  S.background=new T.Color(0x06112a);S.fog=new T.FogExp2(0x234869,.00475);
  this.camera=new T.PerspectiveCamera(56,1,.13,2650);this.mirror=this.camera.clone();
  this.rt=new T.WebGLRenderTarget(640,360,{depthBuffer:true});this.rt.texture.colorSpace=T.SRGBColorSpace;
  this.mat=pavement(this.rt);
  this.deck=roofDeck(this.rt,this.mat.uniforms.res.value);S.add(this.deck);
  this.glow=glowTex();
  this.cityMat=new T.MeshBasicMaterial({map:atlas(),vertexColors:true,side:T.DoubleSide});
  this.flares=new T.MeshBasicMaterial({map:this.glow,vertexColors:true,side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,forceSinglePass:true});
  S.environment=studio(this.renderer);
  this.sky=skyDome();this.sky.renderOrder=-10;S.add(this.sky);
  this.tourMat=new T.MeshBasicMaterial({map:worldAtlas(),vertexColors:true,side:T.DoubleSide,alphaTest:.48});
  this.ambient=new T.HemisphereLight(0xb0dcff,0x5d526e,1.17);S.add(this.ambient);
  this.sun=new T.DirectionalLight(0xffe1c7,1.63);this.sun.position.set(4,8,2);S.add(this.sun);
  this.rim=new T.DirectionalLight(0x44aaff,3);this.rim.position.set(-4,2,-6);S.add(this.rim);
  this.flash=new T.PointLight(0xacdcff,21,13,2);S.add(this.flash);
  this.cars=[];
  // A hologram for the player's fastest run. It never joins the collision list.
  this.hologram=createCar(0x41e8ff,false);
  this.hologram.visible=false;
  this.hologram.traverse(o=>{
   if(!o.isMesh)return;
   const body=o.material===this.hologram.userData.paint;
   const m=o.material.clone();
   if(m.color)m.color.setHex(body?0x4ce8ff:0x28a4cd);
   if(m.emissive)m.emissive.setHex(body?0x0080b3:0x073953);
   m.transparent=true;m.depthWrite=false;m.forceSinglePass=true;
   m.userData.glow=body?.34:.22;o.material=m;
  });S.add(this.hologram);
  this.fx=new RaceFX(S,this.camera);this.angle=.88;
  this.citySun=new CitySun(this);
  this.horizon=new CityHorizon(this);
  this.street=new StreetLife(this);
  this.landscape=new CityLandscape(this);
  this.citySun.atmosphere(this.tourMat);
  this.citySun.atmosphere(this.landscape.material,true);
  this.film=new CityCinema(this);
  this.air=new CityAir(this);
  this.weather=0;this.timer=0;this.storm=0;this.photo=null;
  this.resize(1);
 }
 resize(q){
  this.quality=q;
  const w=innerWidth,h=innerHeight;
  this.camera.aspect=w/h;
  const scale=Math.min(devicePixelRatio,[.86,1.2,1.65][q],Math.sqrt([950000,2100000,3950000][q]/(w*h)));
  this.renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false);
  this.renderer.getDrawingBufferSize(this.mat.uniforms.res.value);
  const factor=[.29,.51,.7][q];
  this.rt.setSize(Math.ceil(w*scale*factor),Math.ceil(h*scale*factor));
  this.film?.resize(q);
 }
 vehicle(id,color,isHero){
   const car=createCar(color,isHero,id);this.scene.add(car);
   car.userData.model=id;
   this.film?.bindCar(car);
   const light=(pos,color,w,h,alpha)=>{
    let sp=new T.Sprite(new T.SpriteMaterial({map:this.glow,color,transparent:true,blending:T.AdditiveBlending,opacity:alpha,depthWrite:false}));
    sp.position.copy(pos);sp.position.z+=.09*Math.sign(pos.z);sp.scale.set(w,h,1);car.add(sp);return sp;
   }
   car.userData.bloom=car.userData.tails.map(pos=>light(pos,0xff1210,1.72,.72,.56));
   if(isHero){
    for(let p of car.userData.heads)light(p,0xc6f6ff,1.45,.64,.46);

   }

   return car;
 }
 setHero(id,paint,prism=null){
  if(!this.hero||id!==this.hero.userData.model){
   if(this.hero)disposeVehicle(this.hero,this.glow);
   this.cars[0]=this.hero=this.vehicle(id,paint,true);
  }
  this.hero.userData.paint.color.setHex(paint);
  this.film?.bindCar(this.hero);
  this.film?.finish(this.hero,prism);
 }
 setup(road,paint,model=0,ace=null,prism=null){
  if(road!==this.road){
   if(this.spare){this.drop(this.spare.g);this.spare=null}
   if(this.chunks)for(let g of this.chunks.values())this.drop(g);
   this.chunks=new Map();
   this.road=road;
   this.horizon.setup(road);
   const [fog,tone,wet,paint,day]=climates[road.index];
   this.scene.fog.color.setHex(fog);this.scene.fog.density=road.closed?.006:.00475;
   this.ambient.intensity=.83+day*.85;
   this.ambient.color.setHex(day>.5?0xdae9ff:0xa6ceff);
   this.sun.intensity=1.43+day*1.08;this.sun.color.setHex(day>.45?0xfff4df:0xffd6ba);
   const U=this.mat.uniforms,V=this.sky.material.uniforms;
   U.skyTone.value.setHex(fog);U.curb.value.setHex(paint);U.day.value=day;U.damp.value=wet;
   U.lengthM.value=road.len;U.width.value=road.width;U.circuit.value=road.closed?1:0;
   V.haze.value.setHex(fog);
  }
  this.setHero(model,paint,prism);
  let used=new Set([model]);
  const gridPaint=[0x266690,0xf19c24,0x3f4556,0xa91b22,0xd5dce2,0x133b39,0x8c8895,0x7c171e,0x2356b7,0x34343a];
  for(let i=1;i<=5;i++){
   let idx=1+(road.index*7+i*11+model*3)%(fleet.length-1);
   while(used.has(idx))idx=idx%(fleet.length-1)+1;
   if(ace&&i===1)idx=ace.model;
   used.add(idx);
   if(this.cars[i]?.userData.model!==idx){
    if(this.cars[i])disposeVehicle(this.cars[i],this.glow);
    this.cars[i]=this.vehicle(idx,rivals[i-1],false);
   }
   const rival=ace&&i===1?ace:null;
   this.cars[i].userData.paint.color.setHex(rival?rival.color:gridPaint[(road.index*3+i)%gridPaint.length]);
   this.film?.finish(this.cars[i],rival);
  }
  this.fx.reset();this.angle=.85;this.punch=0;this.timer=0;
  this.photo=null;this.tunnel=0;
  this.weather=typeof cfg!=='undefined'?cfg.weather||0:0;
 }
 drop(g){this.scene.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 createSection(road,base){
  const g=road.closed?worldChunk(road,base,this.tourMat,this.flares):cityChunk(road,base,this.cityMat,this.flares);
  if(road.closed){this.street?.enrich(g,road,base);this.landscape.enrich(g,road,base);g.traverse(o=>o.layers.enable(1))}
  g.road=roadSurface(road,this.mat,base,base+200);g.add(g.road);
  return g;
 }
 // Build the next section while the player is still more than 400 m away.
 // Keep just one spare, so Nordschleife costs no more RAM than a short circuit.
 queueNext(offset){
  const road=this.road;
  const base=road.closed?(offset+600)%road.len:offset+600;
  if(this.spare){this.drop(this.spare.g);this.spare=null}
  if(!window.requestIdleCallback||base>=road.len)return;
  const token=this.streamToken=(this.streamToken||0)+1;
  requestIdleCallback(()=>{
   if(this.road!==road||this.streamToken!==token||this.streamAt!==offset||this.chunks.has(base))return;
   this.spare={base,g:this.createSection(road,base)};
  },{timeout:1260});
 }
 stream(s,garage){
  const road=this.road,offset=Math.floor(s/200)*200;
  if(offset===this.streamAt&&this.lastGarage===garage&&this.chunks.size)return;
  this.lastGarage=garage;this.streamAt=offset;
  let live=new Set();
  for(let i=garage?-2:-1;i<=2;i++){
   let base=offset+i*200;
   if(road.closed)base=(base+road.len)%road.len;
   if(live.has(base))continue;
   live.add(base);
   if(!this.chunks.has(base)){
    const cached=this.spare?.base===base;
    const g=cached?this.spare.g:this.createSection(road,base);
    if(cached)this.spare=null;
    this.scene.add(g);this.chunks.set(base,g);
   }
  }
  for(let [base,g] of this.chunks)if(!live.has(base)){this.drop(g);this.chunks.delete(base)}
  if(!garage)this.queueNext(offset);
 }
 draw(dt,run,view,garage,brake,gas,shift,orbit=false,cinema=0){
  const road=this.road,cam=this.camera,hero=this.hero;
  const s=garage?65:run.s,x=garage?0:run.x;
  const p=garage?{x:0,z:0,a:0}:road.point(s,x),a=p.a,shake=garage?0:run.shake;
  const offset=(dx,y,dz)=>new T.Vector3(p.x+dx*Math.cos(a)-dz*Math.sin(a),y,p.z+dx*Math.sin(a)+dz*Math.cos(a));
  if(!garage)this.stream(s,false);
  this.timer+=dt;
  const rain=garage?0:this.weather===2?1:this.weather===1?0:([1,5,11,12].includes(road.index)?.68:road.index===4?.28:0);
  const tube=!garage&&road.zone(s)==='tunnel'?1:0;
  this.tunnel=this.timer<=dt?tube:chase(this.tunnel,tube,8,dt);
  this.storm=rain*(1.-this.tunnel);
  this.scene.fog.density=(road.closed?.00415:.00475)+.00255*rain;
  this.sky.material.uniforms.storm.value=rain;
  const u=this.mat.uniforms;
  u.rain.value=rain;u.tube.value=this.tunnel;u.elapsed.value=this.timer;
  u.urban.value=+(road.index<9&&road.index!==7);
  u.damp.value=this.weather===1?.095:climates[road.index][2];
  this.deck.visible=garage;
  for(let g of this.chunks.values())g.visible=!garage;
  for(let i=0;i<this.cars.length;i++){
   let o=this.cars[i],bot=i&&!garage&&run.cars[i-1],u=o.userData;
   o.visible=!i||!!bot&&bot.s-s>-12&&bot.s-s<285;
   if(!o.visible)continue;
   let pt=i?road.point(bot.s,bot.x):p;
   o.position.set(pt.x,0,pt.z);
   o.rotation.order='YXZ';
   o.rotation.y=-pt.a-(i?bot.vx*.012:garage?0:run.slip);
   o.rotation.z=!i&&!garage?run.steer*.019*clamp(run.speed/90,0,1):0;
   o.rotation.x=!i&&!garage?(brake?-.012:run.boost?.009:0):0;
   let slow=i?Math.abs(road.at(bot.s+52).k)>.004:brake;
   u.brakes.color.setHex(slow?0xff8774:0xff1232);
   u.bloom.forEach(sp=>sp.material.opacity=slow?.93:.48);
   if(!garage)u.wheels.forEach(w=>w.rotation.x-=dt*(i?bot.speed:run.speed)/(3.6*(u.radius||.355)));
  }
  const ghost=!garage&&run.ghost?.rival;
  this.hologram.visible=!!ghost&&ghost.s>s-3&&ghost.s<s+205;
  if(this.hologram.visible){
   const pt=road.point(ghost.s,ghost.x),f=clamp((Math.hypot(ghost.x-run.x,ghost.s-s)-.96)/3,.02,1);
   this.hologram.position.set(pt.x,.02,pt.z);this.hologram.rotation.y=-pt.a-ghost.slip;
   this.hologram.traverse(o=>{if(o.isMesh)o.material.opacity=o.material.userData.glow*f});
  }
  cam.clearViewOffset();cam.aspect=innerWidth/innerHeight;
  let aim,roll=0;
  if(garage){
   if(!orbit)this.angle+=dt*.082;
   const dist=cam.aspect<1?Math.max(9.6,6.6/cam.aspect):Math.max(7.25,12.1/cam.aspect);
   cam.position.copy(offset(Math.sin(this.angle)*dist,1.58,Math.cos(this.angle)*dist));
   cam.fov=cam.aspect<1?52:35;
   aim=offset(0,.67,0);
   cam.setViewOffset(innerWidth,innerHeight,cam.aspect<1?0:-innerWidth*.156,cam.aspect<1?innerHeight*.195:0,innerWidth,innerHeight);
  }else{
   this.punch=chase(this.punch,run.boost?1:0,4.5,dt);
   let speed=run.speed/360,boost=this.punch;
   let dist=[6.85,5.68,-.85][view]+speed*.49+boost*.28;
   let h=[2.45,1.51,1.18][view]+speed*.12;
   let camX=clamp(run.slip*(view===2?-.72:1.72),-road.width+.78-x,road.width-.78-x);
   cam.position.copy(offset(camX+shake*(Math.random()-.5),h+shake*(Math.random()-.5),dist));
   const ahead=clamp(20-440*Math.abs(road.at(s+8).k),8,20);
   const forward=road.point(s+ahead,x);
   aim=new T.Vector3(forward.x,h-([2.72,1.23,1.14][view]-speed*.71)*(ahead+dist)/(20+dist),forward.z);
   cam.fov=[54,57,65][view]+speed*6+boost*9+Math.max(0,1.22-cam.aspect)*19;
   roll=run.steer*.023*speed+run.slip*.052+shake*(Math.random()-.5)*.05;
  }
  if(cinema>0){
   const u=cinema*cinema*(3-2*cinema),angle=1.13*u;
   const reach=5.7+Math.max(0,1.6-cam.aspect)*5;
   cam.position.lerp(offset(Math.sin(angle)*reach,1.08+.49*(1-u),Math.cos(angle)*reach),Math.min(1,2.5*u));
   aim.lerp(offset(0,.76,-.3),Math.min(1,2.5*u));
   cam.fov=mix(cam.fov,39+Math.max(0,1.52-cam.aspect)*26,Math.min(1,2.5*u));
   if(view===2)cam.position.y+=1.17*Math.sin(Math.PI*Math.min(1,2.5*u));
   roll+=.045*Math.sin(u*3.14);
  }
  if(this.photo&&!garage){
   const shot=this.photo,theta=shot.theta,dx=Math.sin(theta),dz=Math.cos(theta);
   const reach=Math.min(shot.radius,Math.max(1.35,road.width-.36-Math.sign(dx)*x)/Math.max(.01,Math.abs(dx)));
   cam.position.copy(offset(dx*reach,shot.height,dz*reach));
   aim=offset(0,.79,-.05);cam.fov=shot.fov;roll=shot.roll;
  }
  cam.updateProjectionMatrix();cam.lookAt(aim);cam.rotateZ(roll);cam.updateMatrixWorld();
  this.sky.position.set(cam.position.x,cam.position.y,cam.position.z);
  this.rim.color.setHex(road.zone(s)==='tunnel'?0xff6431:climates[road.index][1]);
  this.flash.position.copy(offset(3*Math.sin(s/23),5.3,garage?1:((s+10)%20-10)));
  this.flash.intensity=garage?22:4.1+(1.-climates[road.index][4])*3.;
  this.rim.intensity=garage?3:.85+(1.-climates[road.index][4])*.48;
  this.fx.visible=!garage;
  if(!garage)this.fx.update(dt,hero,{wetness:clamp(u.damp.value*.65+this.storm,.012,1),speed:run.speed,drift:run.drift,boost:run.boost,hit:run.hit,gas,shift:shift&&!hero.userData.isElectric});
  const un=this.mat.uniforms;
  for(let i=0;i<5;i++){let b=!garage&&run.cars[i];un.others.value[i].set(b?b.x:500,b?b.s:-1000)}
  un.beam.value.copy(hero.position);un.rot.value=hero.rotation.y;un.brake.value=brake?2:1;
  const mirror=this.mirror;
  mirror.copy(cam,false);mirror.position.y*=-1;aim.y*=-1;mirror.lookAt(aim);mirror.rotateZ(-roll);
  if(cam.view?.enabled)mirror.setViewOffset(innerWidth,innerHeight,cam.view.offsetX,-cam.view.offsetY,innerWidth,innerHeight);
  const r=this.renderer;
  this.deck.floor.visible=false;
  for(let g of this.chunks.values())g.road.visible=false;
  this.citySun?.update(dt,run,garage,this.storm);
  this.air.update(dt,run,garage);
  this.horizon.update(garage);
  this.film?.update(dt,run,garage);
  r.setRenderTarget(this.rt);r.render(this.scene,mirror);
  this.deck.floor.visible=true;
  for(let g of this.chunks.values())g.road.visible=true;
  if(this.film)this.film.render(run);
  else {r.setRenderTarget(null);r.render(this.scene,cam)}
 }
}

