'use strict';
// Racing backdrop in track coordinates. Only the atmosphere follows the camera.
// One normal-height field for the clouds and one table for individual windows.
function weatherMaps(){
 const side=512,rnd=seededRandom(113807),map=new Uint8Array(side*side*4);
 const white=Float32Array.from({length:side*side},()=>rnd());
 const noise=(x,y,n)=>{
  const a=Math.floor(x),b=Math.floor(y),i0=(a&(n-1)),i1=(a+1)&(n-1),j0=(b&(n-1))*side,j1=((b+1)&(n-1))*side;
  let u=x-a,v=y-b;
  u*=u*(3-2*u);v*=v*(3-2*v);
  return mix(mix(white[j0+i0],white[j0+i1],u),mix(white[j1+i0],white[j1+i1],u),v);
 };
 const field=new Float32Array(side*side);
 for(let y=0,i=0;y<side;y++)for(let x=0;x<side;x++,i++){
  const X=x/side,Y=y/side;
  let a=.44,warp=noise(X*8,Y*8,8)-.5,fx=X+warp*.038,fy=Y+warp*.049;
  for(let n=8;n<=512;n*=2){field[i]+=a*noise(fx*n,fy*n,n);a*=.579}
 }
 for(let i=0;i<field.length;i++){
  map[i*4]=clamp(Math.round((field[i]-.187)*416),0,255);
  map[i*4+1]=clamp(Math.round(128+(field[(i+1025)%field.length]-field[i])*938),0,255);
  map[i*4+2]=Math.floor(rnd()*256);map[i*4+3]=Math.floor(rnd()*256);
 }
 const tex=new T.DataTexture(map,side,side,T.RGBAFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
const airCode=`
 uniform sampler2D vapor;
 uniform vec3 zenith,horizon,solar;
 uniform float drizzle,daylight,dusk,elapsedAir,cirrus;
 vec3 scattered(vec3 ray){
  float facing=max(0.,dot(ray,solar));
  float warm=pow(facing,5.)*dusk*(1.-drizzle);
  return mix(horizon,vec3(1.15,.468,.183),warm*.55);
 }
 // The sky atlas records the ray integral through two 3-D density fields.
 // It contains no buildings, hills, baked sky colours or sun disc.
 uniform sampler2D optical;
 uniform float azimuth;
 vec3 clouds(vec3 ray){
  float y=max(.0,ray.y);
  float theta=atan(ray.x,-ray.z)-atan(solar.x,-solar.z);
  float h=asin(min(y,.99999));
  float facing=max(.0,dot(ray,solar));
  float wind=elapsedAir*.000126;
  float u=.5+theta*.159154943+wind;
  float e=clamp(h*.735294,.003,.996);
  float phase=azimuth+wind*2.;
  vec3 a=texture2D(optical,vec2(u+phase*.12,.502+.496*e)).rgb;
  vec3 b=texture2D(optical,vec2(u+phase,.002+.496*e)).rgb;
  float storm=clamp(drizzle*.8+.48-cirrus*.54,0.,1.);
  float blue=mix(.014,.98,smoothstep(.04,.76,daylight));
  vec3 air=scattered(ray);
  float belt=1.-exp(-y*5.);
  vec3 sky=mix(air,zenith,pow(belt,.74));
  float glow=exp(-y*7.)*(1.-blue);
  float fogbank=texture2D(vapor,ray.xz*.42+.14).r;
  sky+=glow*vec3(.077,.052,.028)*fogbank;
  float moonD=length(ray-normalize(vec3(-.65,.38,-1.)));
  sky+=vec3(.64,.84,1.)*(1.-blue)*(1.-drizzle)*(.1/(1.+210.*moonD*moonD)+1.2*(1.-smoothstep(.012,.014,moonD)));
  float sunset=dusk*(1.-drizzle);
  sky=mix(sky,sky*vec3(.89,.71,.68)+vec3(.06,.005,.015),.6*sunset*smoothstep(.05,.35,h));
  vec3 sunColor=mix(vec3(1.,.96,.92),vec3(1.38,.66,.33),sunset);
  float halo=pow(facing,14.);
  sky+=sunColor*halo*(.33*blue+.29*sunset)*(1.-storm);
  float low=smoothstep(.002,.062,y)*(1.-smoothstep(1.1,1.36,h));
  // Direct energy, diffuse bounce and forward scattering along the viewing ray.
  float body=clamp(mix(a.r,b.r,storm)*1.08+.23*min(a.r,b.r),0.,1.);
  float key=mix(a.g*a.g,b.g*b.g,storm);
  float bounce=mix(a.b,b.b,storm);
  float lit=pow(facing,5.);
  vec3 shade=mix(zenith*.73,air*.54,.49)+vec3(.018,.017,.02)*blue;
  shade*=mix(vec3(.85,.94,1.11),vec3(.68,.57,.67),sunset);
  vec3 cloud=shade*body;
  cloud+=mix(vec3(.38,.42,.51),vec3(.83,.43,.30),sunset)*bounce*blue*(.49+.26*halo);
  cloud+=sunColor*key*(.88+.85*lit+3.2*pow(facing,72.))*blue*(1.-drizzle*.82);
  cloud+=vec3(.014,.022,.032)*(1.-blue)*bounce*(.7+lit*.94);
  cloud+=air*body*.21*exp(-y*8.);
  float weight=low*(.86+.10*blue);
  vec3 color=sky*(1.-weight*body)+cloud*weight;
  color=mix(color,vec3(.63,.77,.93)*dot(color,vec3(.22,.57,.21))*.62+vec3(.004,.009,.014),drizzle*.62);
  return max(color,vec3(.0007));
 }
`;
// colour of high sky, horizon, cloud threshold, ridge relief, development density, height scale.
const districts=[
 [0x38619a,0xffc1a1,.45,191,.76,34], // Monaco
 [0x020419,0x274259,.62,35,.77,129], // Singapore
 [0x45638b,0xf5b57c,.29,172,.63,52],
 [0x12132b,0xbe807a,.79,96,.44,85],
 [0x080725,0x9b6565,.52,195,.67,77],
 [0x0a1120,0x88636b,.71,106,.78,92],
 [0x275687,0xffb478,.39,147,.57,54],
 [0x2e72af,0xc7ddeb,.46,85,.38,26],
 [0x213452,0xd88f79,.47,46,.62,85],
 [0x020917,0x3b6279,.58,22,.55,75],
 [0x457fac,0xf1d2b0,.44,185,.12,19],
 [0x314759,0xb2bbbd,.17,248,.025,13],
 [0x495d74,0xbabdc4,.1,46,.053,17],
 [0x2869a3,0xd1dbe1,.61,201,.26,25],
 [0x514d81,0xf3a287,.51,123,.77,71],
 [0x605f92,0xffbca0,.44,174,.24,25],
 [0x0e0d25,0x66517a,.61,35,.49,94],
 [0x38739c,0xbccdce,.62,63,.41,83],
 [0x496580,0xc1d2d0,.39,287,.03,16],
 [0x03102b,0x5a6588,.61,88,.64,99],[0x1c1227,0xb76148,.69,115,.83,124],[0x031a25,0x409591,.45,207,.19,67]
];
// Geometry builders store world coordinates, orientation and physical facade dimensions.
class DistrictBatch{
 constructor(){this.p=[];this.uv=[];this.s=[];this.index=[]}
 wall(a,b,c,d,w,h,style,seed,k=1,off=0){
  const n=this.p.length/3;
  this.p.push(...a,...b,...c,...d);
  const angle=Math.atan2(b[2]-a[2],b[0]-a[0]);
  for(let i=0;i<4;i++)this.s.push(style,seed,angle,k);
  this.uv.push(0,off,w,off,w,h+off,0,h+off);
  this.index.push(n,n+1,n+2,n,n+2,n+3);
 }
 finish(){
  const g=new T.BufferGeometry();
  for(let [n,v,c] of [['position',this.p,3],['uv',this.uv,2],['spec',this.s,4]])g.setAttribute(n,new T.Float32BufferAttribute(v,c));
  g.setIndex(this.index);return g;
 }
}
// Building styles 0 office, 1 condominium, 2 masonry, 3 hotel, 4 ribbed glass,
// 5 dark services, 6 roof, 7..10 architectural lighting, 11 steel and 12 promenade.
const blocksVertex=`
 attribute vec4 spec;
 varying vec4 info;
 varying vec2 panel;
 varying vec3 pos;
 void main(){
  pos=position;panel=uv;info=spec;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`;
const blocksFragment=airCode+`
 varying vec4 info;
 varying vec2 panel;
 varying vec3 pos;
 uniform vec3 signature;
 uniform float pollution;
 void main(){
  if(cameraPosition.y<0.&&pos.y<-.03)discard;
  vec3 e=cameraPosition-pos;
  float d=length(e);
  vec3 v=e/max(d,.01);
  vec3 n=vec3(-sin(info.z),0.,cos(info.z));
  if(dot(n,v)<0.)n=-n;
  float light=max(0.,dot(n,solar));
  float kind=floor(info.x+.5),seed=info.y;
  float night=1.-smoothstep(.07,.57,daylight);
  float tone=fract(seed*.79131);
  float foot=smoothstep(-1.,29.,pos.y);
  vec3 shade=mix(vec3(.018,.031,.054),vec3(.221,.266,.314),daylight)*(.33+.45*tone);
  vec3 brick=mix(vec3(.41,.37,.35),vec3(.95,.81,.66),tone);
  vec3 key=mix(vec3(.91,.94,.97),vec3(1.05,.543,.288),dusk)*light*min(1.,daylight*1.86)*(1.-drizzle*.83);
  vec3 c=(shade+key*.307)*mix(vec3(1.),brick,step(1.,kind)*step(kind,3.));
  if(kind==13.){
   vec2 cells=fract(panel/vec2(1.95,3.25));
   float lamp=step(.59,texture2D(vapor,(floor(panel/vec2(1.95,3.25))+.5)/512.,-4.).b);
   c=vec3(.23,.092,.015)*(.35+lamp*.8)+vec3(.068,.086,.12);
   c*=mix(.45,1.,step(.06,cells.y));
  }else if(kind<4.5){
   vec2 u=panel/vec2(kind==0.?1.72:kind==2.?3.8:kind==4.?1.62:2.92,kind==1.?3.25:3.87);
   vec2 f=fract(u),cell=floor(u),aa=clamp(fwidth(u)*.44,vec2(.025),vec2(.394));
   vec2 samples=texture2D(vapor,(cell+floor(seed*31.)+.5)/512.,-4.).ba;
   float blinds=texture2D(vapor,(vec2(floor(cell.x*.17),cell.y)+seed*17.1)/512.,-5.).b;
   vec2 pane=abs(f-.5);
   vec2 limit=kind==2.?vec2(.28,.305):kind==1.?vec2(.373,.347):kind==4.?vec2(.436,.442):vec2(.454,.364);
   vec2 glass=1.-smoothstep(limit-aa,limit+aa,pane);
   float mask=glass.x*glass.y;
   vec3 r=reflect(-v,n);
   vec3 tint=mix(vec3(.68,.807,1.),vec3(.93,1.,.977),tone);
   float glint=pow(max(0.,dot(r,solar)),128.);
   vec3 specular=mix(scattered(r),zenith,.16+max(0.,r.y)*.71)*tint;
   vec3 paneColor=(shade*.34+specular*(.095+.154*blinds+.087*samples.g)+key*glint*.95);
   float offices=texture2D(vapor,vec2(cell.y*1.342+seed,seed*7.)/512.,-5.).b;
   float lights=kind==1.||kind==2.?.89:.78;
   float room=smoothstep(lights-.057,lights+.057,samples.x*.41+blinds*.55+offices*.41);
   // Each office floor has irregular blind heights, ceiling panels and lit partitions.
   float curtain=1.-.46*(1.-smoothstep(.0,.15+aa.x,abs(f.x-samples.x*.46-.14)));
   float divider=1.-.52*smoothstep(.32,.46+aa.y,abs(f.y-.52));
   vec3 scan=texture2D(vapor,(pos.xy+vec2(pos.z*.51,seed))*.0023).rgb;
   vec3 reflection=mix(zenith,scattered(r),pow(1.-abs(r.y),2.));
   float opposite=smoothstep(.2,.25,.1+.32*scan.x-r.y*.28);
   paneColor=paneColor*(.77-.34*opposite)+reflection*(.046+.13*scan.y)*(.88-.68*opposite);
   if(kind==4.||kind==0.){
    float ledge=step(.92,fract((cell.y+floor(seed))*.07692));
    paneColor*=1.-ledge*.43;room*=1.-ledge;
   }
   if(kind==2.)room*=.79;
   vec3 lamp=mix(vec3(1.,.571,.217),vec3(.657,.837,1.),step(.32,fract(.77*seed+.23*blinds)));
   float intensity=(.26+.74*samples.g)*(.095+.94*night+.44*dusk);
   float blindLine=step(samples.g*.53+.1,f.y);
   float litBlind=.48+.32*blindLine+.2*smoothstep(.24,.38,f.y);
   float stud=kind<.5||kind==4.?1.:.66+.34*smoothstep(.014,.067+aa.x,pane.x);
   float floorLamp=1.-smoothstep(.01,.17+aa.y,abs(f.y-.726));
   paneColor+=lamp*room*intensity*litBlind*(.31+.63*floorLamp)*curtain*divider;
   paneColor*=stud*(.83+.22*step(.22,fract(seed*.47+floor(cell.y*.24))));
   float facade=kind==0.||kind==4.?.71:1.14;
   c=mix(c*facade,paneColor,mask);
   if(kind==1.||kind==3.)c*=1.-.42*(1.-smoothstep(.0,.117,f.y));
   if(kind==4.)c+=vec3(.13,.168,.21)*smoothstep(.382,.491,pane.x)*(.31+light);
   if(kind==0.||kind==4.)c*=.75+.25*step(.22,fract((cell.x+.25)*.25));
   c*=.50+.50*foot;
   c*=mix(1.,.69+.22*scan.x+.18*samples.g,daylight);
  }else if(kind==5.)c*=.59;
  else if(kind==6.)c=shade*.58+key*.2;
  else if(kind<10.5){
   c=kind==7.?signature:kind==8.?vec3(1.,.523,.161):kind==9.?vec3(.37,.702,1.):vec3(.99,.033,.013);
   c*=.56+night*.84;
  }else if(kind==11.)c=c*.6+key*.37;
  else c=shade*.7+key*.63;
  c*=info.w;
  // Scattering varies with height. Even at night a hazy lower city
  // separates the silhouettes, with a darker and sharper roofline.
  float haze=1.-exp(-max(0.,d-43.)*pollution*(1.+drizzle*.43)*mix(1.36,.71,smoothstep(6.,153.,pos.y)));
  vec3 scattering=scattered(-v)*(.57-.08*night);
  float sodium=texture2D(vapor,pos.xz*.000347).r;
  scattering+=night*(.016+.058*sodium)*vec3(1.,.59,.34)*exp(-abs(pos.y)*.021);
  c=mix(c,scattering,haze*(.97-.12*night));
  c=mix(c,scattered(-v),smoothstep(1450.,2110.,d));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`;
// Continuous terrain height from a two-pass distance transform of the track.
// The same surface places the foundations, so hill districts meet the ground.
class RoadField{
 constructor(road){
  const id=road.index;
  let minX=0,minZ=0,maxX=0,maxZ=0;
  for(const p of road.nodes){minX=Math.min(minX,p.x);minZ=Math.min(minZ,p.z);maxX=Math.max(maxX,p.x);maxZ=Math.max(maxZ,p.z)}
  const dx=16,w=this.w=Math.ceil((maxX-minX+4352)/dx),h=this.h=Math.ceil((maxZ-minZ+4352)/dx);
  const x0=this.x0=minX-2176,z0=this.z0=minZ-2176;
  const dist=this.dist=new Float32Array(w*h).fill(10000);
  for(let s=0;s<road.len;s+=5){
   const p=road.nodes[s];
   dist[Math.round((p.x-x0)/dx)+w*Math.round((p.z-z0)/dx)]=0;
  }
  for(let i=w+1;i<dist.length-w-1;i++)dist[i]=Math.min(dist[i],dist[i-1]+16,dist[i-w]+16,dist[i-w-1]+22.627,dist[i-w+1]+22.627);
  for(let i=dist.length-w-2;i>=w;i--)dist[i]=Math.min(dist[i],dist[i+1]+16,dist[i+w]+16,dist[i+w-1]+22.627,dist[i+w+1]+22.627);
  const seed=seededRandom(937+id*123);
  const grid=Float32Array.from({length:65536},()=>seed());
  const sample=(x,z)=>{
   const X=Math.floor(x),Z=Math.floor(z),i=(X&255)+((Z&255)<<8);
   let u=x-X,v=z-Z;u=u*u*(3.-2.*u);v=v*v*(3.-2.*v);
   return mix(mix(grid[i],grid[(i+1)&65535],u),mix(grid[(i+256)&65535],grid[(i+257)&65535],u),v)
  };
  const rural=[7,10,11,12,13,15,18].includes(id),relief=districts[id][3];
  const sea=[0,1,3,6,16,17].includes(id);
  const land=this.land=new Float32Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=x0+i*16,z=z0+j*16,d=dist[i+j*w];
   if(d>2130||i===0||i===w-1){land[i+j*w]=-65;continue}
   const harbour=sea&&x<(-58+Math.sin(z*.014)*27)&&x>(id===3?-2650:id===6?-428:-327)+Math.sin(z*.008)*53;
   if(harbour){land[i+j*w]=-11;continue}
   let n=.47*sample(x/523,z/523)+.32*sample(x/242,z/242)+.145*sample(x/92,z/92)+.066*sample(x/43,z/43)+.041*sample(x/19,z/19);
   const start=id===0?93:rural?78:294;
   const slope=clamp((d-start)/(id===0?614:rural?739:1151),0,1);
   let hgt=Math.max(0,n*1.64-.226)*relief*slope;
   if(id===6&&x<0&&d<950)hgt*=.16;
   if(id===0&&x<0)hgt*=.63;
   if(id===0&&x>=0)hgt*=clamp((x-26)/245,.009,.85);
   if(sea&&x<0)hgt*=clamp((-x-(id===6?410:320))/324,0,1);
   land[i+j*w]=hgt-2.32;
  }
 }
 at(x,z){
  const i=Math.round((x-this.x0)/16),j=Math.round((z-this.z0)/16);
  return clamp(i,0,this.w-1)+this.w*clamp(j,0,this.h-1);
 }
 terrain(){
  const {x0,z0,w,h,land,dist}=this;
  const pos=[],ix=[],tint=[];
  const stride=this.w*this.h>175000?2:1;
  for(let j=0;j<h;j+=stride)for(let i=0;i<w;i+=stride){
   const idx=j*w+i,x=x0+16*i,z=z0+16*j;
   pos.push(x,land[idx],z);
   tint.push(dist[idx],land[idx]);
   if(i>=stride&&j>=stride&&dist[idx]<2090){
    const n=pos.length/3-1,q=Math.ceil(w/stride);
    ix.push(n-q-1,n-q,n,n-q-1,n,n-1);
   }
  }
  let g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tint,2));g.setIndex(ix);return g;
 }
}
const hillsFragment=airCode+`
 varying vec3 pos;
 varying vec2 relief;
 uniform vec3 forest;
 uniform float pollution;
 void main(){
  if(cameraPosition.y<0.&&pos.y<-.1)discard;
  vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
  if(normal.y<0.)normal=-normal;
  vec3 ray=normalize(pos-cameraPosition);
  float d=distance(pos,cameraPosition);
  vec3 noise=texture2D(vapor,pos.xz*.00053+pos.y*.00027).rgb;
  vec3 grain=texture2D(vapor,pos.xz*.0019+pos.y*.0012).rgb;
  float cover=noise.x*.43+grain.y*.29+noise.z*.2+grain.z*.08;
  float tex=cover*.8+grain.b*.34;
  float light=clamp(dot(solar,normal)*.72+.35*cover,.01,1.);
  vec3 col=forest*(.36+tex*.84)*(.39+light);
  col*=mix(vec3(.76,.92,1.12),vec3(1.44,1.02,.69),dusk);
  col=mix(col,scattered(ray)*.72,1.-exp(-d*pollution*.85));
  col=mix(col,scattered(ray),smoothstep(1300.,2030.,d));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`;
// Distributed building plots with setbacks, water exclusion, and fixed landmark sites.
function buildDistrict(road,field){
 const id=road.index,b=new DistrictBatch(),rand=seededRandom(71655+id*941),R=(a,c)=>a+rand()*(c-a);
 const pi=Math.PI,sin=Math.sin,cos=Math.cos;
 const [, , , ,density,maxH]=districts[id];
 const anchor=[
  null,[-291,-703,153],[-82,-655,171],[-475,-1040,244],[-31,-550,129],[-192,-719,167],
  [-488,-832,161],null,[-245,-962,209],[-156,-760,212],null,null,null,null,
  [-219,-872,191],null,[-64,-766,196],[-368,-821,192],null
 ][id];
 const lit=[1,3,4,5,9,16,19,20,21].includes(id);
 const key=()=>R(.01,70);
 function block(x,z,y,w,d,h,t,theta=0,seed=key(),shade=1){
  const ca=cos(theta)*.5,sa=sin(theta)*.5;
  const pt=(u,v,H)=>[x+ca*u-sa*v,H,z+sa*u+ca*v];
  const a=pt(-w,-d,y),c=pt(w,-d,y),e=pt(w,d,y),g=pt(-w,d,y);
  const top=p=>[p[0],y+h,p[2]];
  let A=top(a),C=top(c),E=top(e),G=top(g);
  b.wall(a,c,C,A,w,h,t,seed,shade);
  b.wall(c,e,E,C,d,h,t,seed+.13,shade*.86);
  b.wall(e,g,G,E,w,h,t,seed,shade*.91);
  b.wall(g,a,A,G,d,h,t,seed+.13,shade*.79);
  b.wall(A,C,E,G,w,d,t>=7?t:6,seed,shade);
 }
 function ring(x,z,y,r,r2,h,n,t,seed,stretch=1,lean=0,spin=0){
  const at=(i,k,top)=>[x+k*cos(i*pi*2/n+spin)+top*lean,y+top*h,z+k*stretch*sin(i*pi*2/n+spin)];
  for(let i=0;i<n;i++){
   let a=at(i,r,0),c=at(i+1,r,0);
   b.wall(a,c,at(i+1,r2,1),at(i,r2,1),Math.hypot(c[0]-a[0],c[2]-a[2]),h,t,seed+i*.17);
  }
 }
 function aerial(x,z,y,h){
  block(x,z,y,.97,.98,h,11);block(x,z,y+h,1.5,1.5,1.4,10);
 }
 function rounded(x,z,y,r,style){
  for(let j=0;j<12;j++){
   const a=j*pi/12,c=(j+1)*pi/12;
   ring(x,z,y-r*cos(a),r*sin(a),r*sin(c),r*(cos(a)-cos(c)),16,style,4);
  }
 }
 if(anchor){
  const [x,z,h]=anchor;
  const hotel=(u,y,v,w,d,height,t=0,a=0)=>block(x+u,z+v,y,w,d,height,t,a,15+u*.165);
  hotel(0,-15,0,315,108,18,2);
  if(id===1){
   // Three separate high-rises, feet flared toward the promenade and an arced roof garden.
   for(const u of [-86,0,86]){
    hotel(u,2,0,47,44,h-2,4,.16);
    for(let i=0;i<8;i++)hotel(u+10*(1.-i/8),i*h/8,26-1.55*i,40,14,h/8,0,.16);
    for(let side of [-1,1]){
     hotel(u+23*side,2,6,2.1,41,h,13,.16);
     hotel(u+23*side-3,2,26,.87,1.48,h,8,.16);
    }
    for(let j=1;j<10;j++)hotel(u,j*h/10,0,49.2,47.2,.44,8,.16);
   }
   for(let i=-10;i<=10;i++){
    const a=i*.1;
    hotel(i*14,h+1.55+a*a*6,0,14.35,38*(1.-a*a*.36),8.3,13);
    hotel(i*14,h+8.62+a*a*6,0,14.22,39*(1.-a*a*.36),1.6,11);
    hotel(i*14,h+2.5+a*a*6,20-a*a*7,14.4,1.8,1.4,8);
    if(i%2===0){
     hotel(i*14,h+9.62+a*a*6,3,.88,.88,4.,11);
     rounded(x+i*14,z+3,h+14.26+a*a*6,3.87,5);
    }
   }
  }else if(id===9){
   for(let i=0;i<3;i++)ring(x+14*cos(i*2.094),z+14*sin(i*2.094),0,3,2.1,h*.89,8,11,1);
   for(let [y,r] of [[53,22],[149,17],[191,7]]){
    rounded(x,z,y,r,4);
    for(let j=-3;j<=3;j++){
     let rad=r*Math.sqrt(1.-j*j*.06);
     ring(x,z,y+j*r*.245,rad+1,rad+1,1.67,18,10,8);
    }
    ring(x,z,y-1.,r+1.18,r+1.18,2,18,9,4);
   }
   for(let j=0;j<3;j++){
    const u=x+14*cos(j*2.094),w=z+14*sin(j*2.094);
    ring(u,w,3,3.13,2.1,135,10,9,9);
   }
   ring(x,z,153,5,1,80,10,12,2);aerial(x,z,231,19);
   for(let i=0;i<14;i++)ring(x+130,z-58,i*16,30-i,29-i,16,10,4,23,1,-.6,i*.124);
   hotel(130,224,-58,34,34,2,9);
   hotel(69,0,-4,33,36,174,0);hotel(69,173,-4,33,35,1.8,9);
  }else if(id===5){
   // Stacked brass petals above a glowing, ellipsoidal podium.
   rounded(x,z,26,37,13);
   for(let i=0;i<20;i++){
    let t=i/20,v=(i+1)/20;
    const wide=a=>24+46*Math.pow(a,1.62)-64*Math.max(0,a-.79);
    ring(x,z,44+6.8*i,wide(t),wide(v),6.8,16,i%5===0?13:3,1.2,.53);
    ring(x,z,44+6.8*i,wide(t)+.34,wide(t)+.67,.9,16,8,5,.54);
   }
   for(let k=-5;k<=5;k++){
    const h=25+(5-Math.abs(k))*5;
    ring(x+k*9.2,z,178,8,1,h,6,13,2,.81,k*1.7);
   }
   aerial(x,z,224,19);
  }else if(id===2){
   for(let j=-1;j<=1;j++){
    const H=h*(1.-.16*Math.abs(j)),u=x+j*76;
    for(let i=0;i<14;i++){
     const xPos=t=>u+(j===1?1:-1)*26*t*t;
     const size=t=>31*Math.pow(1.-t,.48)*(1.+.28*sin(pi*t));
     const s=i/14,t=(i+1)/14;
     ring(xPos(s),z+j*18,i*H/14,size(s),size(t),H/14,12,id===5?3:4,4,.76,xPos(t)-xPos(s));
     if(id===5)ring(xPos(s),z+j*18,i*H/14,size(s)+1,size(s)+1,1.33,12,8,5,.77);
    }
   }
  }else if(id===8){
   for(let i=0;i<5;i++){
    const v=i*pi*.5,u=i?x+cos(v)*58:x,w=i?z+sin(v)*50:z,H=i?h*.71:h;
    ring(u,w,0,25,25,H,16,4,6);ring(u,w,H,25,25,4,16,11,6);
    ring(u,w,H+4,24,19,5,16,5,6);
   }
  }else{
   for(let i=-2;i<=2;i++){
    const H=i?R(.39,.84)*h:h;
    let u=i*56,z0=R(-24,24);
    hotel(u,0,z0,46,40,H,id===4?3:4);
    for(let j=1;j<=3;j++)hotel(u,H+(j-1)*7,z0,44-8*j,40-j*7,7,4);
    if(lit)hotel(u,H,z0,47,41,1.65,i%2?8:7);
    if(!i)aerial(x+u,z+z0,H+21,26);
   }
   if(id===4){rounded(x-233,z-37,53,56,4);for(let p=-5;p<=5;p++)ring(x-233,z-37,53+p*8,57*Math.sqrt(1.-p*p*.0204),57*Math.sqrt(1.-p*p*.0204),1.92,32,p%2?9:7,8)}
  }
 }
 // The port approach spans the bay, with two cable planes and a steel deck.
 if(id===6||id===3||id===17||id===21){
  const site=id===6?[-408,-574,.13]:id===3?[-382,-490,.13]:id===17?[-487,-784,-.22]:[-392,-680,-.04];
  const [X,Z,turn]=site,deck=id===6?27:23;
  const pos=(u,v,y)=>[X+u*cos(turn)-v*sin(turn),y,Z+u*sin(turn)+v*cos(turn)];
  const beam=(u,v,y,w,d,H,t)=>{
   const [x,Y,z]=pos(u,v,y);block(x,z,Y,w,d,H,t,turn,22);
  };
  const wire=(u,y,v,U,Y,V,r,t)=>{
   const a=pos(u,v,y),c=pos(U,V,Y);
   let len=Math.hypot(U-u,Y-y),dx=(Y-y)*r/len,dy=-(U-u)*r/len;
   b.wall(a,c,pos(U+dx,V,Y+dy),pos(u+dx,v,y+dy),len,r,t,2);
  };
  beam(0,0,deck-2.1,943,15,2.17,11);
  for(let v of [-7,7]){
   beam(0,v,deck,944,1,.92,12);
   for(let i=-465;i<471;i+=25){
    beam(i,v,deck,.39,.39,5,11);beam(i,v,deck+5,1.7,.61,.58,lit?8:11);
   }
  }
  for(let k of [-1,1]){
   const u=146*k;
   for(let i=-3;i<4;i++){
    let s=u+k*i*65;
    if(Math.abs(s)>150&&Math.abs(s)<454){let p=pos(s,0,0);if(field.dist[field.at(p[0],p[2])]>60)beam(s,0,-9,4,11,deck+7,12)}
   }
   let [px,,pz]=pos(u,0,0);if(field.dist[field.at(px,pz)]<56)continue;
   beam(u,0,-8,13,23,13,11);
   for(let side of [-1,1]){
    beam(u,side*7,2,5.3,3.8,deck+73,12);
    beam(u,side*7,deck+74,1.2,1.2,3,10);
    for(let j=1;j<=16;j++)for(let d of [-1,1])
     wire(u,deck+34+2.37*j,side*7,u+d*(13+7.67*j),deck+1,side*7,.52,lit&&j%4===0?9:12);
   }
   beam(u,0,deck+62,4,13,4,11);
   beam(u,0,deck+13,4,13,2,11);
  }
 }
 // Continuous quay, parapets, pontoons and pier lamps along the opposite shore.
 // Keep these anchored to the same datum as the bay surface and the hotels.
 if([0,1,6,17].includes(id)){
  const x=id===6?-399:id===17?-290:-275;
  for(let j=-17;j<14;j++){
   const z=j*40;
   if(field.dist[field.at(x,z)]<166)continue;
   block(x,z,-6,62,40.1,7.2,5,0,4);
   block(x+31,z,1.2,2,40.1,.53,12,0,3);
   if(lit)block(x+31.4,z,.35,1.6,40,.29,8,0,2);
   for(let i=-1;i<=1;i+=2){
    block(x+28,z+i*10,1.2,.51,.5,5.8,11,0,3);
    block(x+28,z+i*10,7,1.16,1.16,1.05,lit?8:12,0,8);
   }
   if(j%3){
    const h=5.6+((j+50)*23%7);
    block(x+6,z,1.2,19,34,h,1,0,28+j);
    block(x+6,z,1.2+h,20,35,.7,12,0,1);
    block(x+6,z,4.37,21,35,.42,lit?9:11,0,2);
   }else{
    block(x+49,z,-3.,38,2.7,3.,11,0,4);
    for(let k=0;k<6;k++)block(x+35+k*6,z-.87,-6,.48,.49,6.67,5,0,2);
   }
  }
 }
 const pitch=id===0?34:density>.39?56:76;
 const cells=field.w*field.h;
 const step=Math.max(pitch,Math.sqrt(cells*256/10300));
 for(let X=field.x0+550;X<field.x0+field.w*16-540;X+=step){
  for(let Z=field.z0+535;Z<field.z0+field.h*16-540;Z+=step){
   const x=X+R(-.107,.107)*step,z=Z+R(-.107,.107)*step,ix=field.at(x,z);
   const d=field.dist[ix],level=field.land[ix];
   const island=sin(.0045*x+id)*.19+cos(.0086*z+id)*.22+cos(.019*x+z*.005)*.16;
   if(d<=(id===0?80:101)||d>1480||level< -3.5||rand()>density*(.77+island))continue;
   if(anchor&&Math.abs(x-anchor[0])<181&&Math.abs(z-anchor[1])<93)continue;
   if([7,10,11,12,13,15,18].includes(id)&&d<387)continue;
   let height=R(.13,1.)**1.81*maxH*clamp((d-67)/335,.21,1.2)*(.91+island*.66)+R(8,19);
   if(anchor&&z<0&&z>anchor[1]&&Math.abs(x-anchor[0]*z/anchor[1])<134)height*=.33;
   if(id===0)height=R(7.,26.);
   if(id===6&&x<0&&z>-530)height*=.48;
   const yaw=Math.floor(X/254)*.096+Math.floor(Z/276)*.114;
   const w=R(.45,.79)*pitch,D=R(.41,.69)*pitch;
   const t=id===0||id===2?rand()>.48?1:2:Math.floor(R(0,5));
   const base=level+height,seed=key();
   const form=Math.floor(seed*3.12)%9;
   const crown=height>41,urbanStyle=![0,2,7,10,11,12,13,15,18].includes(id);
   if(urbanStyle&&crown&&form===0){
    const tiers=height>90?4:2;
    for(let q=0;q<tiers;q++){
     const r=w*(.56-.051*q),H=height/tiers;
     ring(x,z,level+H*q-(q?0:13),r,r-.31,H+(q?0:13),12,4,seed,D/w);
     ring(x,z,level+H*(q+1)-1.8,r+.09,r+.09,1.7,12,lit&&q===tiers-1?9:5,seed,D/w);
    }
    continue;
   }
   if(crown&&form<=4){
    const f=height*(.41+.09*form),dx=w*.123*cos(yaw),dz=w*.123*sin(yaw);
    block(x,z,level-16,w,D,f+16,t,yaw,seed);
    block(x+dx,z+dz,level+f,w*.74,D*.81,height-f,t,yaw,seed);
    block(x+dx,z+dz,base,w*.62,D*.68,3.2,5,yaw,seed);
    block(x+dx,z+dz,base-1.61,w*.756,D*.825,1.73,lit&&form===2?8:11,yaw,seed,.87);
    if(height>80&&form===3)for(let j=0;j<3;j++)
     block(x+dx,z+dz,base+3.2+j*5,w*(.5-.13*j),D*(.60-.16*j),5,j===2&&lit?13:4,yaw,seed);
    continue;
   }
   block(x,z,level-16,w,D,height+16,t,yaw,seed);
   if(crown&&urbanStyle&&form===8){
    // External lift shafts with a narrow blade on the skyline.
    for(let side of [-1,1]){
     let dx=cos(yaw)*side*w*.49,dz=sin(yaw)*side*w*.49;
     block(x+dx,z+dz,level,w*.162,D*.28,height+5,5,yaw,seed);
     if(lit)block(x+dx*1.17,z+dz*1.17,base-height*.7,.5,D*.12,height*.7,13,yaw,seed);
    }
   }
   if(height>39||id===0){
    const h=R(2,6);
    block(x,z,base,w*.6,D*.59,h,5,yaw,seed);
    if(lit&&height>55&&rand()<.47)block(x,z,base-.8,w+.44,D+.48,1.24,rand()>.66?7:rand()>.4?9:8,yaw,seed);
    if(height>84&&rand()<.4)aerial(x,z,base+h,R(5,19));
   }
  }
 }
 return b.finish();
}
// Cull blocks independently for the chase camera, the mirror and both probes.
// A district and the terrain consist of quad pairs. Share immutable vertices,
// split only the indices and dispose the whole set together on a course change.
function districtTiles(mesh,source,cell){
 const previous=mesh.children.slice();
 for(const part of previous){part.geometry.dispose();mesh.remove(part)}
 mesh.geometry.dispose();
 const index=source.index.array,v=source.attributes.position.array;
 const tiles=new Map();
 for(let k=0;k<index.length;k+=6){
  const n=index[k]*3,key=Math.floor(v[n]/cell)*65536+Math.floor(v[n+2]/cell);
  let tile=tiles.get(key);
  if(!tile)tiles.set(key,tile={ids:[],x:Infinity,y:Infinity,z:Infinity,X:-Infinity,Y:-Infinity,Z:-Infinity});
  for(let j=k;j<k+6;j++){
   const i=index[j],l=3*i;
   tile.ids.push(i);
   if(j===k+3||j===k+4)continue;
   const x=v[l],y=v[l+1],z=v[l+2];
   tile.x=Math.min(tile.x,x);tile.X=Math.max(tile.X,x);
   tile.y=Math.min(tile.y,y);tile.Y=Math.max(tile.Y,y);
   tile.z=Math.min(tile.z,z);tile.Z=Math.max(tile.Z,z);
  }
 }
 if(!tiles.size){mesh.geometry=source;return}
 let first=true;
 for(const tile of [...tiles.values()].sort((a,b)=>b.ids.length-a.ids.length)){
  const geo=new T.BufferGeometry();
  for(let key in source.attributes)geo.setAttribute(key,source.attributes[key]);
  geo.setIndex(tile.ids);
  geo.boundingBox=new T.Box3(new T.Vector3(tile.x,tile.y,tile.z),new T.Vector3(tile.X,tile.Y,tile.Z));
  geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere());
  if(first){mesh.geometry=geo;first=false;continue}
  const piece=new T.Mesh(geo,mesh.material);piece.layers.mask=mesh.layers.mask;
  mesh.add(piece);
 }
}
class CityHorizon{
 constructor(w){
  this.w=w;
  const dir=w.citySun.u.cityLightDir;
  const cloudMap=new T.Texture(document.getElementById('weatherLight'));
  cloudMap.wrapS=T.RepeatWrapping;cloudMap.needsUpdate=true;
  if(!cloudMap.image.complete)cloudMap.image.addEventListener('load',()=>{cloudMap.needsUpdate=true;this.refresh=true});
  const U=this.u={optical:{value:cloudMap},azimuth:{value:0},vapor:{value:weatherMaps()},zenith:{value:new T.Color()},horizon:{value:new T.Color()},
   solar:dir,daylight:w.mat.uniforms.day,drizzle:w.sky.material.uniforms.storm,elapsedAir:w.mat.uniforms.elapsed,
   dusk:{value:0},cirrus:{value:0},pollution:{value:.00127},signature:{value:new T.Color()},forest:{value:new T.Color()}};
  const group=this.group=new T.Group();w.scene.add(group);
  const material=(vs,fs)=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:vs,fragmentShader:fs});
  this.town=new T.Mesh(new T.BufferGeometry(),material(blocksVertex,blocksFragment));
  this.hills=new T.Mesh(new T.BufferGeometry(),material(
   'varying vec3 pos;varying vec2 relief;void main(){pos=position;relief=uv;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}',hillsFragment));
  group.add(this.hills,this.town);
  const sky=w.sky.material;
  Object.assign(sky.uniforms,U,{driveSky:{value:0}});
  sky.fragmentShader=airCode+'uniform float driveSky;\n'+sky.fragmentShader.replace('float angDist=length(ray-cityLightDir);',`
   if(driveSky>.5){
    col=clouds(ray);
    col=mix(col,horizon*.38,smoothstep(.002,.073,-ray.y));
   }
   float angDist=length(ray-cityLightDir);`);
  // A low-resolution cube records the actual surrounding blocks from roof height.
  // Only scenery uses layer one, avoiding recursive reflection of the car itself.
  this.rt=new T.WebGLCubeRenderTarget(128,{type:T.UnsignedByteType,generateMipmaps:false,minFilter:T.LinearFilter});
  this.probe=new T.CubeCamera(.65,2430,this.rt);
  this.probe.layers.set(1);
  for(const cam of this.probe.children)cam.layers.set(1);
  w.sky.layers.enable(1);
  group.traverse(o=>o.layers.enable(1));
  // A separate far probe is used by windows and water, never the local probe.
  this.farRT=new T.WebGLCubeRenderTarget(256,{type:T.UnsignedByteType,generateMipmaps:false,minFilter:T.LinearFilter});
  this.far=new T.CubeCamera(1.,2480,this.farRT);
  this.far.layers.set(2);for(const cam of this.far.children)cam.layers.set(2);
  group.traverse(o=>o.layers.enable(2));w.sky.layers.enable(2);
  U.districtMap={value:this.farRT.texture};
  w.citySun.u.districtMap=U.districtMap;
  this.makeBay();
  this.woods=new Foothills(this);
  this.face=0;this.refresh=true;
 }
 makeBay(){
  const g=new T.PlaneGeometry(4900,4900);
  g.rotateX(-Math.PI/2);
  const m=new T.ShaderMaterial({uniforms:this.u,
   vertexShader:`
    varying vec3 worldP;
    void main(){
      worldP=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
    }`,
   fragmentShader:airCode+`
   varying vec3 worldP;
   uniform samplerCube districtMap;
   void main(){
    vec3 sight=normalize(worldP-cameraPosition);
    vec2 p=worldP.xz+elapsedAir*vec2(.52,.2);
    vec2 a=texture2D(vapor,p*vec2(.004,.009)).rg-.5;
    vec2 b=texture2D(vapor,(p.yx-elapsedAir*.77)*vec2(.002,.0019)).rg-.5;
    vec3 N=normalize(vec3(a.x*.083+b.x*.118,1.,a.y*.062+b.y*.064));
    vec3 reflected=reflect(sight,N);
    reflected.y=max(.003,reflected.y);
    vec3 viewColor=textureCube(districtMap,reflected).rgb;
    vec3 water=mix(vec3(.003,.011,.019),vec3(.016,.051,.062),daylight);
    water+=viewColor*(.27+.47*pow(1.-abs(sight.y),4.));
    water+=vec3(1.,.57,.27)*dusk*pow(max(.0,dot(reflected,solar)),108.)*1.65;
    gl_FragColor=vec4(mix(water,horizon,smoothstep(460.,1650.,distance(cameraPosition,worldP))),1.);
    #include <colorspace_fragment>
   }`
  });
  this.bay=new T.Mesh(g,m);
  this.bay.position.y=-1.61;this.group.add(this.bay);
 }
 setup(road){
  this.refresh=true;
  
  const id=road.index,[top,low,cloud]=districts[id],u=this.u;
  u.dusk.value=[0,2,6,8,14,15].includes(id)?.93:id===3?.49:id===10?.34:0;
  u.azimuth.value=(id*.17163)%1.-.42;u.cirrus.value=cloud;u.zenith.value.setHex(top);u.horizon.value.setHex(low);
  u.signature.value.setHex(worldLocales[id]?.[1]??climates[id][1]);
  u.forest.value.setHex([3,16].includes(id)?0x987960:id===4?0x433347:[1,5,9].includes(id)?0x122532:id===0?0x6a6954:0x425b46);
  u.pollution.value=[1,4,5,9,16].includes(id)?.00104:.00114;
  const field=new RoadField(road);
  districtTiles(this.hills,field.terrain(),1280);
  districtTiles(this.town,buildDistrict(road,field),960);
  this.woods?.setup(road,field);
 }
 update(garage){
  const w=this.w,r=w.renderer,c=this.probe;
  this.group.visible=true;
  if(garage!==this.garage){this.garage=garage;this.refresh=true;}
  w.sky.material.uniforms.driveSky.value=+this.group.visible;
  if(!this.group.visible)return;
  c.position.copy(w.hero.position);c.position.y=1.36;
  // During continuous driving spread probe renders across frames. A camera
  // teleport or a still photo needs all directions at the new position now.
  const full=this.refresh||!!w.photo||!this.lastFar||this.far.position.distanceToSquared(c.position)>120*120;
  const low=w.quality===0,tick=this.probeTick=(this.probeTick||0)+1;
  this.bay.position.set(c.position.x,-1.61,c.position.z);
  this.bay.visible=[0,1,3,6,8,16,17].includes(w.road.index);
  this.far.position.copy(c.position);this.far.position.y=3.15;
  this.far.updateMatrixWorld(true);
  if(full){
   this.lastFar=this.far.position.clone();this.farSide=0;this.far.update(r,w.scene);
  }else if(!garage&&(!low||tick%4===2)&&(this.farSide||this.far.position.distanceToSquared(this.lastFar)>7*7)){
   const prior=r.getRenderTarget();
   const i=this.farSide||0;r.setRenderTarget(this.farRT,i);r.render(w.scene,this.far.children[i]);r.setRenderTarget(prior);
   this.farSide=(i+1)%6;
   if(!this.farSide)this.lastFar.copy(this.far.position);
  }
  if(!full&&(garage||low&&tick%4!==0))return;
  c.updateMatrixWorld(true);
  if(full){c.update(r,w.scene);this.refresh=false;this.face=0;return}
  // Refresh a side on each frame, with preference for horizontal directions.
  const face=[0,4,1,5,2][this.face++%5];
  const restore=r.getRenderTarget();
  r.setRenderTarget(this.rt,face);
  r.render(w.scene,c.children[face]);
  r.setRenderTarget(restore);
 }
}
