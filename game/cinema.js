'use strict';
// World-space weather and a compact, linear-light post chain. All targets are reused.
class CityCinema {
 constructor(world){
  this.w=world;
  const r=world.renderer;
  this.hdr=r.capabilities.isWebGL2&&r.extensions.has('EXT_color_buffer_float');
  this.scene=new T.Scene();
  this.flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.stage=new T.Mesh(new T.PlaneGeometry(2,2),null);this.stage.frustumCulled=false;
  this.scene.add(this.stage);
  const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({
   uniforms,vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 st;\n'+fragmentShader,depthTest:false,depthWrite:false
  });
  this.frame=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
  if(r.capabilities.isWebGL2)this.frame.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  this.chain=[0,1,2].map(()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false}));
  this.blur=pass({src:{value:null},stepUV:{value:new T.Vector2()},start:{value:false}},`
   uniform sampler2D src;
   uniform vec2 stepUV;
   uniform bool start;
   vec3 sampleL(vec2 p){
    vec3 c=texture2D(src,p).rgb;
    if(!start)return c;
    float m=max(c.r,max(c.g,c.b));
    return min(c,vec3(2.))*smoothstep(.25,1.04,m)*.5;
   }
   void main(){
    vec2 b=stepUV;
    vec3 a=sampleL(st)*.2;
    a+=.13*(sampleL(st+b)+sampleL(st-b)+sampleL(st+vec2(b.x,-b.y))+sampleL(st+vec2(-b.x,b.y)));
    a+=.07*(sampleL(st+vec2(b.x*2.,0.))+sampleL(st-vec2(b.x*2.,0.))+sampleL(st+vec2(0.,b.y*2.))+sampleL(st-vec2(0.,b.y*2.)));
    gl_FragColor=vec4(a,1.);
   }`);
  this.grade=pass({
   depthTex:{value:this.frame.depthTexture||null},lensScale:{value:new T.Vector2()},planes:{value:new T.Vector2(world.camera.near,world.camera.far)},contacts:{value:0},
   src:{value:this.frame.texture},halo:{value:this.chain[0].texture},glare:{value:this.chain[1].texture},wide:{value:this.chain[2].texture},
   pixel:{value:new T.Vector2()},speed:{value:0},time:{value:0},wet:{value:0},day:{value:0},mode:{value:0},gain:{value:1}
  },`
   uniform sampler2D src,halo,glare,wide;
   uniform vec2 pixel;
   uniform float speed,wet,time,day,mode,gain;
   float hash(vec2 p){
    vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
   }
   uniform sampler2D depthTex;
   uniform vec2 lensScale,planes;
   uniform float contacts;
   vec3 surfacePoint(vec2 uv){
    #if __VERSION__ >= 300
    float raw=textureLod(depthTex,uv,0.).r;
    #else
    float raw=texture2D(depthTex,uv).r;
    #endif
    float z=planes.x*planes.y/(planes.y-raw*(planes.y-planes.x));
    return vec3((uv*2.-1.)*lensScale,-1.)*z;
   }
   // Short-radius screen space occlusion for grilles, tyre contacts and recessed walls.
   float visibility(vec2 st){
    vec3 p=surfacePoint(st);
    vec3 dx=dFdx(p),dy=dFdy(p);
    float z=-p.z;
    if(z>83.||z<.32)return 1.;
    vec3 n=normalize(cross(dx,dy));
    if(dot(n,p)>0.)n=-n;
    float radius=clamp(.109+z*.023,.16,1.32);
    vec2 extent=radius/(2.*lensScale*z);
    vec2 a=vec2(.6967,.7173);
    float sh=0.;
    for(int j=0;j<12;j++){
     float dist=(float(j)+1.)*.081;
     vec2 uv=st+a*extent*(.087+dist*dist);
     vec3 delta=surfacePoint(uv)-p;
     float scale=length(delta);
     float lambert=max(0.,dot(n,delta)/max(.0001,scale)-.135);
     sh+=lambert*(1.-smoothstep(radius*.17,radius*1.16,scale));
     a=mat2(-.73737,.67549,-.67549,-.73737)*a;
    }
    return 1.-min(.68,sh*.145)*(1.-smoothstep(44.,83.,z));
   }
   vec3 droplets(vec2 uv,float scale,float rate){
    vec2 p=uv*vec2(pixel.y/pixel.x,1.)*scale;
    p.x+=.16*sin(p.y*.43);
    p.y+=time*rate;
    vec2 id=floor(p);float h=hash(id);
    float age=fract(h*72.1+time*.41);
    vec2 u=fract(p)-.22-.56*vec2(hash(id-19.),h);
    u.y+=.31*age*age*age;
    float radius=.029+.123*h;
    u.y*=.78+.17*sin(h*34.);
    float r=length(u)/radius;
    float alive=step(.56,h)*smoothstep(0.,.12,age)*(1.-smoothstep(.62,.99,age));
    float mask=alive*(1.-smoothstep(.81,1.,r));
    return vec3(mask*u/radius,mask*(.038+.49*smoothstep(.64,.84,r)*max(0.,-u.y/radius)));
   }
   void main(){
    vec2 off=st-vec2(.5,.49);
    float v=dot(off,off);
    float edge=smoothstep(.047,.43,v);
    vec3 rain=vec3(0.);
    if(wet>.12){
     rain=(droplets(st,16.,.068)+droplets(st+1.38,32.,.13)*.52)*wet*edge;
    }
    vec2 uv=st+rain.xy*.021;
    vec3 scene=texture2D(src,uv).rgb;
    // Short radial shutter only near the edges. Keep the car, apex and HUD sharp.
    float motion=speed*smoothstep(.052,.275,v);
    if(motion>.02){
     vec2 d=off*motion*.0043;
     vec3 blur=texture2D(src,uv-d).rgb+texture2D(src,uv+d).rgb+
      texture2D(src,uv-2.*d).rgb+texture2D(src,uv+2.*d).rgb;
     scene=mix(scene,blur*.25,.69*smoothstep(0.,.29,motion));
    }
    vec3 glow=texture2D(halo,uv).rgb*.31+texture2D(glare,uv).rgb*.51+texture2D(wide,uv).rgb*.79;
    vec2 dx=vec2(.021,0.);
    glow+=(texture2D(glare,uv+dx).rgb+texture2D(glare,uv-dx).rgb)*.15;
    glow+=(texture2D(glare,uv+dx*2.).rgb+texture2D(glare,uv-dx*2.).rgb)*.075;
    if(contacts>.5)scene*=visibility(uv);
    scene+=glow*(.36-.181*day+.077*wet);
    scene+=rain.z;
    // Gentle toe, warm highlights and cool shadows. Compress out-of-range reflections.
    float lum=dot(scene,vec3(.2126,.7152,.0722));
    scene=mix(vec3(lum),scene,.91);
    scene*=mix(vec3(.786,.836,.929),vec3(1.),smoothstep(.012,.238,lum)+.21*day*(1.-smoothstep(.012,.238,lum)));
    scene*=mix(vec3(.889,1.004,1.116),vec3(1.057,1.012,.956),smoothstep(.021,.58,lum));
    scene*=gain*(1.19-.075*day)*(1.-.345*edge);
    float grain=hash(gl_FragCoord.xy)-.5;
    scene*=1.+.014*grain;
    scene+=vec3(.003,.002,.0015)*wet;
    // Shape the toe without flattening white paint or backlit signs.
    vec3 localAvg=texture2D(src,uv+vec2(pixel.x,0.)).rgb+texture2D(src,uv-vec2(pixel.x,0.)).rgb+
     texture2D(src,uv+vec2(0.,pixel.y)).rgb+texture2D(src,uv-vec2(0.,pixel.y)).rgb;
    scene+=clamp((texture2D(src,uv).rgb-localAvg*.25)*.125,vec3(-.006),vec3(.021));
    if(mode==1.)scene*=vec3(1.23,1.025,.76);
    if(mode==2.)scene=vec3(.91,1.01,1.25)*scene+vec3(.002,.005,.017);
    if(mode==3.)scene=vec3(dot(scene,vec3(.277,.66,.063)))*1.04;
    scene=max(vec3(0.),scene-.0038);
    vec3 hi=max(scene-.52,vec3(0.));
    scene=min(scene,vec3(.52))+hi/(1.+hi*1.89);
    scene+=.00178;
    gl_FragColor=vec4(scene,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(hash(gl_FragCoord.xy)-.5)*.009;
   }`);
  this.rain=this.buildRain();
  world.scene.add(this.rain);
  this.env={liveMap:{value:world.horizon.rt.texture},activeRoad:{value:0}};
 }
 resize(q){
  const {x:w,y:h}=this.w.mat.uniforms.res.value;
  const f=this.frame;
  const samples=this.w.renderer.capabilities.isWebGL2&&q>=1?Math.min(q===2?4:2,this.w.renderer.capabilities.maxSamples):0;
  const type=this.hdr&&q===2?T.HalfFloatType:T.UnsignedByteType;
  if(samples!==f.samples||type!==f.texture.type){
   f.dispose();f.samples=samples;f.texture.type=type;
  }
  f.setSize(w,h);
  this.chain.forEach((rt,i)=>rt.setSize(Math.ceil(w/(4<<i)),Math.ceil(h/(4<<i))));
  this.grade.uniforms.pixel.value.set(1/w,1/h);
 }
 finish(car,prism){
  const paint=car.userData.shiftColor;
  if(paint)paint.value.setHex(prism?.flake||0);
 }
 bindCar(car){
  if(car.userData.coated)return;
  car.userData.coated=true;
  // Add track-local reflections to the broad lighting from the PMREM.
  const env=this.env,sun=this.w.citySun;
  const shiftColor=car.userData.shiftColor={value:new T.Color(0)};
  const materials=new Set();
  car.traverse(o=>{if(o.isMesh&&(o.material===car.userData.paint||/glass/i.test(o.material.name)))materials.add(o.material)});
  for(let mat of materials){
   const glass=mat!==car.userData.paint;
   mat.envMapIntensity=glass?.34:.51;
   mat.customProgramCacheKey=()=>glass?'glassCity2':'coatCity2';
   mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,env,sun.u,{shiftColor});
    shader.fragmentShader=sun.shadow+'uniform samplerCube liveMap; uniform vec3 shiftColor; uniform float activeRoad;\n'+
     shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(activeRoad>.0){
       vec3 rr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       vec3 reflectedLocal=textureCube(liveMap,rr).rgb;
       vec3 skyline=reflectedLocal;
       float fresnel=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
       float amount=smoothstep(-.15,.025,rr.y);
       vec3 pCity=cameraPosition-inverseTransformDirection(normalize(vViewPosition),viewMatrix)*length(vViewPosition);
       float sunSample=cityShadow(pCity+inverseTransformDirection(normal,viewMatrix)*.105+vec3(0.,.06,0.));
       outgoingLight*=mix(vec3(1.),vec3(.49,.56,.68),citySunPower*(1.-sunSample));
       outgoingLight=outgoingLight*${glass?'.51':'.66'}+skyline*(${glass?'.23':'.067'}+fresnel*.62)*amount;
      }
      ${glass?'':`
       if(dot(shiftColor,vec3(1.))>.0){
        float shift=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.32);
        outgoingLight=mix(outgoingLight,outgoingLight*.33+shiftColor*(.24+dot(outgoingLight,vec3(.24,.49,.19))*.71),smoothstep(.068,.84,shift));
       }`}
      #include <opaque_fragment>`);
   };
  }
 }
 buildRain(){
  const rnd=seededRandom(90280),pts=[];
  for(let i=0;i<4900;i++){
   const x=rnd(),y=rnd(),z=rnd();
   pts.push(x,y,z,x,y,z);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('tail',new T.Float32BufferAttribute(Array.from({length:pts.length/3},(_,i)=>i%2),1));
  const rain=new T.LineSegments(geo,new T.ShaderMaterial({
   uniforms:{time:{value:0},eye:{value:new T.Vector3()},travel:{value:new T.Vector3()},wet:{value:0}},
   vertexShader:`
    uniform float time,wet;
    uniform vec3 eye,travel;
    attribute float tail;
    varying float opacity;
    void main(){
     vec3 box=vec3(39.,13.,39.);
     float h=fract(position.y*56.451);
     vec3 wind=vec3(-1.4-h*1.6,-12.-h*8.,1.6);
     vec3 p=mod(position*box+wind*time-eye+box*.5,box)-box*.5+eye;
     opacity=wet*(.096+.26*h)*smoothstep(.01,1.75,p.y)*(1.-smoothstep(5.,19.,distance(p,eye)))*(1.-tail*.74);
     p-=(wind-travel)*tail*(.008+.006*h);
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying float opacity;void main(){gl_FragColor=vec4(.59,.77,1.,opacity);}`,
   transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }));
  rain.frustumCulled=false;rain.renderOrder=201;return rain;
 }
 update(dt,run,garage){
  const w=this.w,mat=this.rain.material.uniforms,day=climates[w.road.index][4];
  this.env.activeRoad.value=1;
  this.rain.visible=w.storm>.02;
  if(this.rain.visible){
   this.rain.geometry.setDrawRange(0,2*Math.floor([1950,3500,4900][w.quality]*(.29+w.storm*.71)));
   mat.eye.value.copy(w.camera.position);mat.time.value=w.timer;
   mat.travel.value.set(0,0,-run.speed/3.6).applyQuaternion(w.hero.quaternion);
   mat.wet.value=w.storm*(1.-day*.27);
  }
  this.grade.uniforms.day.value=garage?.47:day;
 }
 render(run){
  const w=this.w,r=w.renderer;
  if(w.quality===0&&!w.photo){
   r.setRenderTarget(null);r.render(w.scene,w.camera);return;
  }
  r.setRenderTarget(this.frame);r.render(w.scene,w.camera);
  let input=this.frame;
  this.stage.material=this.blur;
  const b=this.blur.uniforms;
  for(let i=0;i<this.chain.length;i++){
   const rt=this.chain[i];
   b.src.value=input.texture;b.start.value=i===0;
   b.stepUV.value.set(1.63/input.width,1.63/input.height);
   r.setRenderTarget(rt);r.render(this.scene,this.flat);
   input=rt;
  }
  this.stage.material=this.grade;
  const u=this.grade.uniforms;
  u.time.value=w.timer;u.wet.value=w.storm;
  const matrix=w.camera.projectionMatrix.elements;
  u.lensScale.value.set(1/matrix[0],1/matrix[5]);
  u.contacts.value=+(!!this.frame.depthTexture&&(w.quality===2||!!w.photo));
  u.speed.value=w.photo||w.deck.visible?0:clamp((run.speed-125)/264,0,1)+w.punch*.8;
  u.mode.value=w.photo?.mode||0;u.gain.value=w.photo?.gain||1;
  r.setRenderTarget(null);r.render(this.scene,this.flat);
 }
}
