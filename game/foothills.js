'use strict';
// Small, irregular stands rather than a continuous ridge strip. Atlas stores
// crown lighting, not a sky colour, so every stand takes the local sun and haze.
class Foothills{
 atlas(){
  const c=document.createElement('canvas'),g=c.getContext('2d'),r=seededRandom(739514);
  c.width=512;c.height=1024;
  function leaf(x,y,w,h,b){
   const v=clamp(b|0,0,255);
   g.fillStyle='rgb('+v+','+v+','+v+')';g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();
  }
  for(let row=0;row<4;row++){
   g.setTransform(1,0,0,-1,0,1024-row*256);
   for(let layer=0;layer<3;layer++)for(let j=0;j<10;j++){
    let x=46+j*46+21*r(),pine=row<2?r()>.15:r()>.93;
    const h=(168+r()*76)*(1-.20*layer)*(.77+.23*Math.sin(x*.0062)),radius=(pine?21:33)*(1+r()*.44);
    const light=74+54*r()-layer*13;
    leaf(x,h*.38,radius*.19,h*.38,26);
    for(let k=0;k<62;k++){
     let t=k/62,y=h*(.17+t*.79),w=radius*(pine?1.-t:Math.sqrt(1.-(2*t-1)**2));
     let dx=w*(r()-.5)*1.98,size=(pine?5:9)*(.5+r())*(pine?1.2-t:1);
     const b=light*(.38+.85*t-.33*dx/radius)*(.7+.53*r());
     leaf(x+dx,y,size*1.2,size,b);
     for(let n=0;n<4;n++)leaf(x+dx+size*(r()-.5)*2.7,y+size*r(),.4+2*r(),.5+2*r(),b*(.89+.7*r()));
    }
   }
  }
  return new T.CanvasTexture(c);
 }
 constructor(horizon){
  const material=new T.ShaderMaterial({
   uniforms:{...horizon.u,crowns:{value:this.atlas()}},
   vertexShader:airCode+`
    uniform vec3 forest;
    uniform float pollution;
    attribute vec4 grove;
    attribute vec3 variation;
    varying vec2 st;
    varying vec3 tint,haze;
    void main(){
     vec3 ray=grove.xyz-cameraPosition;
     float d=length(ray);
     if(d>1700.){gl_Position=vec4(2.,2.,2.,1.);return;}
     ray/=max(.01,d);
     vec2 across=normalize(vec2(-ray.z,ray.x));
     vec3 p=grove.xyz;
     p.xz+=across*position.x*grove.w;
     p.y+=(position.y-.27)*variation.x;
     st=vec2(variation.z<.5?position.x+.5:.5-position.x,(position.y*.967+.014+variation.y)*.25);
     float trans=exp(-d*pollution*.85);
     float farFog=smoothstep(1300.,2030.,d);
     haze=scattered(ray)*mix(.72*(1.-trans),1.,farFog);
     tint=forest*mix(vec3(.7,.96,1.),vec3(.96,.84,.5),dusk)
        *(.79+.58*variation.z)*(.8+daylight*.75)*(trans*(1.-farFog));
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    uniform sampler2D crowns;
    varying vec2 st;
    varying vec3 tint,haze;
    void main(){
     vec4 crown=texture2D(crowns,st,-.36);
     if(crown.a<.40)discard;
     gl_FragColor=vec4(tint*crown.r+haze,1.);
     #include <colorspace_fragment>
    }`
  });
  this.mesh=new T.Mesh(new T.BufferGeometry(),material);
  this.mesh.layers.enable(1);this.mesh.frustumCulled=false;this.mesh.visible=false;
  horizon.group.add(this.mesh);
 }
 setup(road,field){
  const id=road.index,density=[.51,.05,.13,0,0,.26,.14,.46,.08,.03,.77,.92,.51,.60,.26,.78,0,.29,.96][id];
  const m=this.mesh;m.geometry.dispose();m.visible=!!density;
  if(!m.visible)return;
  const {x0,z0,w,h,dist,land}=field,groves=[],variants=[],rnd=seededRandom(83271+id);
  const evergreen=id===11||id===18?.89:id===15?.56:id===0?.17:.24;
  // Near stands and ridgeline stands share one instanced draw. Interpolate
  // against the actual terrain triangles, including the large-circuit LOD.
  const s=w*h>175000?2:1;
  for(let j=2;j<h-2;j++)for(let i=2;i<w-2;i++){
   const ix=i+j*w,d=dist[ix];
   if(d<(density>.4?85:144)||d>1530||land[ix]<-2.5)continue;
   const pitch=d<(id===18?171:300)?1:d<665?2:3;
   if(i%pitch||j%pitch||rnd()>density*(.81+.31*Math.sin(i*.26+j*.31)+.28*Math.cos(j*.4-i*.23)))continue;
   const a=Math.floor(i/s)*s,b=Math.floor(j/s)*s,u=(i-a+.83*rnd())/s,v=(j-b+.83*rnd())/s,n=a+b*w;
   const y=land[n]*(1-Math.max(u,v))+land[n+s]*Math.max(u-v,0)+land[n+s*w]*Math.max(v-u,0)+land[n+s*(w+1)]*Math.min(u,v);
   const size=(.69+.5*rnd())*(1+(pitch-1)*.30);
   groves.push(x0+16*(a+u*s),y,z0+16*(b+v*s),size*(37+pitch*7));
   variants.push(size*(18+11*rnd()),(rnd()<evergreen?0:2)+(rnd()>.5?1:0),rnd());
  }
  const geo=m.geometry=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));
  geo.setIndex([0,1,2,0,2,3]);
  geo.setAttribute('grove',new T.InstancedBufferAttribute(new Float32Array(groves),4));
  geo.setAttribute('variation',new T.InstancedBufferAttribute(new Float32Array(variants),3));
  geo.instanceCount=groves.length/4;
 }
}

