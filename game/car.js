// APEX 01 • original parametric wide-body GT coupe
(function (T) {
  'use strict';

  const Vec = T.Vector3;
  const {PI, abs, max, min, sqrt, sin, cos} = Math, TAU = PI * 2;
  const lerp = (a,b,t) => a + (b-a)*t;
  const clamp = a => min(1,max(0,a));
  const mix = (a,b,t) => a.map((x,i)=>lerp(x,b[i],t));
  const sides = [-1,1];
  function profile(keys) {
    // Monotone cubic interpolation keeps the shoulder highlights continuous.
    const slope = keys.map(([z,y],i) => {
      const [x0,y0] = keys[max(i-1,0)], [x1,y1] = keys[min(i+1,keys.length-1)];
      if (!i || i===keys.length-1) return (y1-y0)/(x1-x0);
      const a = (y-y0)/(z-x0), b = (y1-y)/(x1-z);
      return a*b>0 ? 2*a*b/(a+b) : 0;
    });
    return z => {
      let i=0;
      while(i<keys.length-2 && z>keys[i+1][0]) i++;
      const [x,a]=keys[i], [y,b]=keys[i+1], t=clamp((z-x)/(y-x)), q=1-t;
      return lerp(a,b,t*t*(3-2*t)) + t*q*(y-x)*(slope[i]*q-slope[i+1]*t);
    };
  }

  // A batch per finish. Adjacent vertices within a skin share normals, edges
  // between stamped panels remain sharp. Tyres and rims use vertex colours.
  function batch(dest) {
    const parts = new Map();
    function grid(material,nu,nv,pt,tint) {
      let g = parts.get(material);
      if (!g) parts.set(material,g={v:[],f:[],c:[]});
      const base = g.v.length/3, w=nu+1, rgb=tint===undefined?null:new T.Color(tint);
      for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){
        g.v.push(...pt(i/nu,j/nv,i,j));
        if(rgb) g.c.push(rgb.r,rgb.g,rgb.b);
        if(i<nu && j<nv) {
          const v=base+w*j+i;
          g.f.push(v,v+1,v+w,v+w,v+1,v+w+1);
        }
      }
    }
    function quad(m,a,b,c,d,tint) {
      grid(m,1,1,(u,v)=>v?(u?c:d):(u?b:a),tint);
    }
    function solid(m,a,b,tint) {
      for(let i=0;i<a.length;i++) {
        const k=(i+1)%a.length;
        quad(m,a[i],a[k],b[k],b[i],tint);
      }
      for(const face of [a,b.slice().reverse()]) {
        for(let k=1;k<face.length-1;k++) quad(m,face[0],face[k],face[k+1],face[0],tint);
      }
    }
    function mesh() {
      for(const [mat,{v,f,c}] of parts) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(v,3));
        if(c.length) g.setAttribute('color', new T.Float32BufferAttribute(c,3));
        g.setIndex(f); g.computeVertexNormals();
        const o = new T.Mesh(g,mat);
        o.name = mat.name;
        dest.add(o);
      }
      parts.clear();
    }
    return {grid,quad,solid,mesh};
  }

  function plateMaterial(text='APEX 01') {
    const c=document.createElement('canvas');
    c.width=640;c.height=212;
    const ctx=c.getContext('2d');
    const grad=ctx.createLinearGradient(0,0,0,212);
    for(const [k,p] of [[0,'#292d38'],[.08,'#1b1c26'],[.46,'#111825'],[.95,'#0b111c'],[1,'#242535']])grad.addColorStop(k,p);
    ctx.fillStyle=grad;ctx.fillRect(0,0,640,212);
    ctx.strokeStyle='#979397';ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(9,9,622,194,15);ctx.stroke();
    ctx.textAlign='center';ctx.font='bold 25px Arial';
    ctx.fillStyle='#bfc7d1';ctx.fillText('N I G H T B U R N',320,39);
    ctx.fillStyle='#ff6420';ctx.fillRect(25,30,172,5);ctx.fillRect(443,30,172,5);
    ctx.font='bold 147px Arial,sans-serif';
    ctx.shadowColor='#000';ctx.shadowOffsetY=6;ctx.shadowBlur=3;
    ctx.fillStyle='#79828a';ctx.fillText(text,320,177,524);
    ctx.shadowOffsetY=0;ctx.fillStyle='#f5f1dd';ctx.fillText(text,320,172,524);
    ctx.shadowBlur=0;
    for(const x of [37,603])for(const y of [58,164]){
      ctx.fillStyle='#c0c9cb';ctx.beginPath();ctx.arc(x,y,8,0,TAU);ctx.fill();
      ctx.fillStyle='#727787';ctx.fillRect(x-6,y-2,12,4);
    }
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshBasicMaterial({name:'Registration',map,side:T.DoubleSide,toneMapped:false});
  }
  // Use the dominant surface plane to wrap expanded-metal and woven composite
  // details around stamped panels. Far away both resolve to their average value.
  function emboss(material,mesh){
    material.customProgramCacheKey=()=>mesh?'nb-grille-2':'nb-weave-2';
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 panelP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanelP=position;');
      shader.fragmentShader='varying vec3 panelP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 faceN=abs(cross(dFdx(panelP),dFdy(panelP)));
        vec2 flatP=faceN.x>faceN.y&&faceN.x>faceN.z?panelP.zy:faceN.y>faceN.z?panelP.xz:panelP.xy;
        ${mesh?`
          vec2 pGrill=flatP*vec2(60.,56.);
          float skip=smoothstep(.22,1.1,max(length(dFdx(pGrill)),length(dFdy(pGrill))));
          const vec2 lattice=vec2(1.,1.732);
          vec2 g0=mod(pGrill,lattice)-lattice*.5;
          vec2 g1=mod(pGrill+lattice*.5,lattice)-lattice*.5;
          vec2 g=abs(dot(g0,g0)<dot(g1,g1)?g0:g1);
          float d=max(dot(g,vec2(.5,.866)),g.x);
          float wall=smoothstep(.34,.419,d)*(1.-smoothstep(.45,.5,d));
          diffuseColor.rgb*=mix(.08+1.45*wall,.45,skip);
        `:`
          vec2 pCarbon=flatP*vec2(207.,217.);
          float weave=sin(3.141593*(pCarbon.x+pCarbon.y))*sin(3.141593*(pCarbon.x-pCarbon.y));
          diffuseColor.rgb*=1.+.38*weave*(1.-smoothstep(.28,.88,length(fwidth(pCarbon))));
        `}
      `);
    };
    return material;
  }
  // Rotating forged wheels, stationary brake calipers and a vented two-piece rotor.
  // One wheel draw, instanced geometry across axles. Calipers share a single batch.
  function rollingStock(car,hero,radius,axle,getHub,spokes,index,classic,luxe,silver,id='apex'){
    const alloy=new T.MeshStandardMaterial({name:'Forged',color:0xffffff,metalness:.58,roughness:.318,envMapIntensity:.79,side:T.DoubleSide,vertexColors:true});
    alloy.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.87,roughnessFactor,smoothstep(.004,.044,diffuseColor.g));')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=smoothstep(.004,.044,diffuseColor.g);');
    };
    const wheels=[],fixed=batch(car),count=hero?60:18;
    const white=silver||['f40','count','miura','rx7','718','cgt'].includes(id);
    const face=white?0xc3c1bc:index%3===1?0x797e86:0x53545a,edge=white?0xd5d5d4:0x9fa3a7;
    const radiusR=classic?.67:luxe?.806:.777;
    const bars=hero?spokes:min(7,spokes);
    const cLock=['gt3','cgt','one','f40','fgt','zonda','huayra'].includes(id);
    const brakePaint=['gt3','laf','rev','p1','c8'].includes(id)?0xffac16:0xcb1f10;
    for(const s of sides){
      const group=new T.Group(),{grid,solid,mesh}=batch(group);
      const P=(r,a,x)=>[s*x,radius*r*cos(a),radius*r*sin(a)];
      const roll=(c,r0,r1,x0,x1)=>grid(alloy,count,1,(u,v)=>P(lerp(r0,r1,v),u*TAU,lerp(x0,x1,v)),c);
      const spot=(r,a,sz,x,c,n=6)=>grid(alloy,n,1,(u,v)=>[s*x,radius*r*cos(a)+sz*v*cos(TAU*u),radius*r*sin(a)+sz*v*sin(TAU*u)],c);
      roll(0x101217,0,.92,-.136,-.136);roll(0x101115,.92,1,-.136,-.104);
      roll(0x16161b,1,1,-.104,.102);roll(0x17171a,1,.955,.102,.124);
      roll(0x191a1d,.955,.892,.124,.137);roll(0x111114,.892,radiusR+.022,.137,.133);
      if(hero){
        for(const x of [-.086,-.032,.035,.081])roll(0x050609,1.002,1.002,x,x+.011);
        for(let j=0;j<48;j++){
          const a=j*TAU/48;
          grid(alloy,1,1,(u,v)=>P(1.001,a+.023*u+.067*v,.055+.049*v),0x08080b);
          grid(alloy,1,1,(u,v)=>P(.987-.049*v,a+.023*u+.064+.049*v,.114+v*.016),0x0d0d10);
        }
        roll(0x29292b,.9,.889,.1375,.138);roll(0x232226,radiusR+.037,radiusR+.027,.134,.134);
      }
      roll(0x36363b,radiusR+.021,radiusR+.006,.133,.14);
      roll(edge,radiusR+.006,radiusR-.029,.14,.14);
      roll(face,radiusR-.029,radiusR-.047,.14,.125);
      roll(0x202125,radiusR-.047,radiusR-.056,.125,.036);
      roll(0x090a0f,radiusR-.056,0,.035,.035);
      if(hero){
        const rotor=radiusR-.083;
        roll(0x777675,rotor,.291,.061,.061);
        for(let k=0;k<4;k++)roll(0x535357,rotor-.025-k*.068,rotor-.03-k*.068,.0615,.0615);
        roll(0x36373c,.32,.257,.061,.081);roll(0x26282e,.257,0,.081,.081);
        for(let j=0;j<19;j++)for(let k=0;k<3;k++)spot(rotor-.054-.071*k,j*TAU/19+.049*k,.006,.062,0x16171b,5);
        for(let j=0;j<12;j++)spot(.285,j*TAU/12,.008,.082,0x87847c);
        // Fixed calliper castings on the inside of each axle.
        for(const z of axle){
          const point=(r,a,x)=>{const p=P(r,a+(z>0?-1:1)*PI*.5,x);p[0]+=s*getHub(z);p[1]+=radius;p[2]+=z;return p};
          const cap=[[rotor-.142,-.39],[rotor+.035,-.33],[rotor+.044,.29],[rotor-.056,.39],[rotor-.22,.22],[rotor-.215,-.19]];
          fixed.solid(alloy,cap.map(([r,a])=>point(r,a,.04)),cap.map(([r,a])=>point(r,a,.094)),brakePaint);
          fixed.grid(alloy,2,1,(u,v)=>point(rotor-.085+.037*v,-.18+.36*u,.096),0xfff1db);
        }
      }else roll(0x58585a,radiusR-.079,.062,.061,.061);
      for(let i=0;i<bars;i++){
        const a=i*TAU/bars,offset=index%3===0?.173:spokes%2===0?(i%2?.098:-.098):-.06;
        const span=luxe&&spokes<10?.303:spokes>=12?.054:spokes<=6?.137:.078;
        const path=(x,m)=>[[.12,-span*1.83],[.355,offset*.24-span*1.12],[radiusR-.017,offset-span*.78],[radiusR-.017,offset+span*.78],[.355,offset*.24+span*1.12],[.12,span*1.83]]
          .map(([r,o])=>P(r,a+o*m+offset*(1-m)*r/radiusR,x+.018*r));
        solid(alloy,path(.095,1.3),path(.121,1),hero?0x34353b:face);
        if(hero){
          solid(alloy,path(.121,1),path(.128,.88),face);
          grid(alloy,5,1,(u,v)=>P(lerp(.185,radiusR-.03,u),a+offset*u-(span*(1.28-.58*u))+.022*v,.133+.01*u),edge);
          if(bars<=6&&!classic)grid(alloy,3,1,(u,v)=>P(.32+(radiusR-.34)*u,a+offset*(.19+.81*u)+span*.73*(v-.5),.14),0x16171c);
        }
      }
      roll(face,.222,.185,.121,.133);roll(face,.185,.08,.133,.133);
      roll(0x222326,.094,0,.135,.135);
      if(hero){
        if(!cLock)for(let j=0;j<5;j++){
          spot(.142,j*TAU/5,.013,.135,0x15161a,9);
          spot(.142,j*TAU/5,.009,.136,0xa7a6a3);
        }else{
          roll(0x201f24,.167,.11,.134,.141);
          roll(0xc3b393,.127,.092,.143,.151);
        }
      }
      roll(edge,.084,.074,.137,.138);roll(white?0xf4b21b:0x262832,.073,0,.139,.139);
      mesh();
      for(const z of axle){
        const w=group.clone();w.position.set(s*getHub(z),radius,z);car.add(w);wheels.push(w);
      }
    }
    fixed.mesh();return wheels;
  }

  window.createCar=function(color=0xff550e,hero=true,model=0) {
    if(model>0&&window.fleet?.[model]&&designs[window.fleet[model].id])return tourCar(color,hero,+model);
    const car=new T.Group();
    car.name='Apex GT';
    const smooth=(name,c,m,r,env=1)=>new T.MeshStandardMaterial({
      name,color:c,metalness:m,roughness:r,side:T.DoubleSide,envMapIntensity:env
    });
    const lit=(name,c)=>new T.MeshBasicMaterial({name,color:c,side:T.DoubleSide,toneMapped:false});
    const paint = hero ? new T.MeshPhysicalMaterial({
      name:'Pearl',color,metalness:.44,roughness:.23,clearcoat:1,clearcoatRoughness:.12,
      side:T.DoubleSide,envMapIntensity:1.05
    }) : smooth('Pearl',color,.42,.25);
    const glass=smooth('Solar glass',0x162336,.63,.105,.75);
    const carbon=smooth('Carbon',0x13151c,.43,.34,.7);
    const metal=hero?smooth('Titanium',0xaaa9a4,.83,.24):carbon;
    const voids=hero?emboss(smooth('Intakes',0x3a3e43,.16,.63,.33),true):lit('Intakes',0x070810);
    if(hero)emboss(carbon,false);
    const brakes=lit('LEDs',0xff1133), lamps=lit('Matrix',0xd6f6ff);
    const ember=hero?lit('Filaments',0xffc89d):brakes;
    const {grid,quad,solid,mesh} = batch(car);
    const n=hero?66:27, m=hero?18:9;
    const width=profile([[-2.29,.891],[-2.12,.938],[-1.48,1.01],[-.58,.921],[.09,.911],[1.41,1.029],[1.87,1.013],[2.29,.94]]);
    const belt=profile([[-2.29,.675],[-2.12,.737],[-1.43,.854],[-.78,.824],[-.35,.81],[.54,.842],[1.31,.924],[1.74,.937],[2.29,.907]]);
    const crown=profile([[-2.29,.668],[-1.61,.754],[-.975,.812],[-.85,.845],[-.32,1.185],[-.112,1.274],[.221,1.31],[.506,1.294],[.74,1.247],[1.52,.974],[1.736,.935],[2.06,.936],[2.29,.963]]);
    const roofW=profile([[-2.29,.584],[-1,.717],[-.65,.691],[-.165,.606],[.35,.594],[.8,.603],[1.37,.65],[1.76,.716],[2.29,.715]]);
    const sill=profile([[-2.29,.174],[-1.05,.159],[.25,.156],[1.92,.19],[2.29,.247]]);
    // Rolled bumper lips and a recessed licence plate die.
    const tailBow=profile([[.22,0],[.37,.027],[.461,.063],[.526,.071],[.588,.054],[.664,-.023],[.793,-.024],[.846,-.013],[.89,.013],[.908,.015],[.962,0]]);
    const noseBow=profile([[.12,.02],[.204,.021],[.301,.003],[.416,-.024],[.513,.019],[.574,.003],[.616,-.009],[.669,0]]);
    const bend=(z,x,y=1)=>{
      const amount=clamp((abs(z)-1.82)/.47)**2;
      const corner=.046*clamp((abs(x)-.783)/.157)**2;
      const inset=clamp((abs(x)-.31)/.148);
      const lip=tailBow(y)*(1-(1-inset)*clamp((.694-y)/.101));
      return z+amount*(z<0?.18*x*x+corner-noseBow(y):-.139*x*x-corner+lip);
    };
    const roof=(u,z)=> {
      const x=roofW(z)*u, h=crown(z)-(.024+.023*clamp((crown(z)-.83)*3))*u*u;
      return [x,h,bend(z,x,h)];
    };
    const hoodEnd=-.908, deckStart=1.615;
    const top=(mat,a,b,num)=>grid(mat,m,num,(u,v)=>roof(2*u-1,lerp(a,b,v)));
    top(paint,-2.29,hoodEnd,m);top(glass,hoodEnd,-.126,m);
    top(paint,-.126,.68,m);top(glass,.68,deckStart,m);top(paint,deckStart,2.29,m);
    // Black ceramic borders & heated rear glass, following the crown.
    function roofPanel(mat,z1,z2,x1,x2,dy=.0025) {
      grid(mat,m,max(1,Math.ceil((z2-z1)*m)),(u,v)=>{
        const p=roof(lerp(x1,x2,u),lerp(z1,z2,v)); p[1]+=dy; return p;
      });
    }
    if(hero) {
      for(const z of [hoodEnd,-.16,.68,deckStart-.03]) roofPanel(carbon,z,z+.03,-1,1);
      for(let i=0;i<10;i++) roofPanel(carbon,.778+i*.082,.781+i*.082,-.976,.976,.003);
      roofPanel(carbon,1.84,1.848,-1,1);
      roofPanel(brakes,.712,.746,-.28,.28,.004);
      roofPanel(ember,.721,.734,-.254,.254,.005);
      solid(carbon,[[-.021,1.296,.375],[-.009,1.393,.551],[-.011,1.289,.593]],
                   [[ .021,1.296,.375],[ .009,1.393,.551],[ .011,1.289,.593]]);
    }

    // Cross sections of the greenhouse, shoulders and rolled wheel lips.
    const ridge=(s,z)=> {
      const x=s*width(z)*.851, h=belt(z)+.008;
      return [x,h,bend(z,x,h)];
    };
    function pane(s,z,t) {
      const p=mix(roof(s,z),ridge(s,z),t);
      p[0]+=s*.034*sin(t*PI)*clamp((crown(z)-belt(z))*3.2);
      p[1]+=.008*sin(PI*t);
      return p;
    }
    const axle=[-1.436,1.426], R=.389;
    function lowY(z){
      const dz=min(...axle.map(p=>abs(z-p)));
      if(dz<R) return .345+sqrt(max(0,R*R-dz*dz));
      return lerp(.345,sill(z),clamp((dz-R)/.042));
    }
    function side(s,z,t){
      const w=width(z);
      const bottom=lowY(z), crease=belt(z)-.061;
      const q=lerp(.995,.946,t)-.038*sin(PI*t)*clamp(1.23-abs(z));
      const x=s*(q*w+.027*clamp((abs(z)-1.84)*2.4)*sin(PI*t));
      const y=lerp(crease,bottom,t);return [x,y,bend(z,x,y)];
    }
    const wing=(s,z,t)=>{
      const a=ridge(s,z), b=side(s,z,0);
      const x=lerp(a[0],b[0],sin(PI*t/2));
      const y=lerp(a[1],b[1],1-cos(PI*t/2))+.009*sin(PI*t);return [x,y,bend(z,x,y)];
    };
    const panelZ=[];
    function interval(a,b,N,fn=x=>x){for(let i=0;i<N;i++)panelZ.push(lerp(a,b,fn(i/N)));}
    let prev=-2.29;
    for(const z of axle) {
      interval(prev,z-R-.042,Math.ceil((z-R-.042-prev)*n/5));
      panelZ.push(z-R-.042);
      interval(z-R,z+R,hero?22:10,t=>.5-.5*cos(PI*t));
      panelZ.push(z+R);
      prev=z+R+.042;
    }
    interval(prev,2.29,hero?10:5);panelZ.push(2.29);
    for(const s of sides) {
      const between=(a,b,mat)=>grid(mat,Math.ceil((b-a)*n/4),hero?5:2,(u,v)=>pane(s,lerp(a,b,u),v));
      between(-2.29,-.82,paint);
      grid(glass,m,6,(u,v)=>pane(s,lerp(lerp(-.077,-.779,v),lerp(.48,1.17,v),u),v));
      between(1.185,2.29,paint);
      const raisedPane=(z,t) => {
        const p=pane(s,z,t);p[0]+=.007*s;p[1]+=.004;
        return p;
      };
      for(const [t0,t1,mat] of [[0,.134,paint],[.134,.171,carbon],[.912,.95,carbon],[.95,1,paint]])
        grid(mat,m,1,(u,v)=>{
          const t=lerp(t0,t1,v);
          return raisedPane(lerp(lerp(-.077,-.779,t)-.012,lerp(.48,1.17,t)+.012,u),t);
        });
      grid(paint,m,6,(u,v)=>pane(s,lerp(-.82,lerp(-.077,-.779,v),u),v));
      grid(paint,m,6,(u,v)=>pane(s,lerp(lerp(.48,1.17,v),1.185,u),v));
      grid(carbon,1,6,(u,v)=>raisedPane(.298+.05*u+.121*v,v));
      grid(paint,n,hero?6:3,(u,v)=>wing(s,lerp(-2.29,2.29,u),v));
      grid(paint,panelZ.length-1,hero?11:4,(_,v,i)=>side(s,panelZ[i],v));
      grid(carbon,panelZ.length-1,1,(_,v,i)=>{
        const p=side(s,panelZ[i],1);
        return [lerp(p[0],s*.68,v),p[1]-.01*v,p[2]];
      });
      // Wheel arch extensions, rolled edge and fasteners.
      for(const az of axle){
        function arch(t,j) {
          const a=t*PI,z=az+R*cos(a),h=.345+R*sin(a),w=width(z);
          const d=[0,.003,.02,.073][j];
          const y=h+d*sin(a)-.002;
          const x=[.945,1.009,1.022,.994][j]*w;
          return [s*x,y,z+d*cos(a)];
        }
        for(let j=0;j<3;j++)grid(j===0?carbon:paint,hero?26:10,j===2?3:1,
          (u,v)=>mix(arch(u,j),arch(u,j+1),v));
        if(hero)for(let i=0;i<7;i++) {
          const [x,y,z]=mix(arch((i+.2)/6.4,2),arch((i+.2)/6.4,3),.63);
          grid(carbon,6,1,(u,v)=>[x+s*.01,y+v*.009*cos(TAU*u),z+v*.009*sin(TAU*u)]);
        }
        for(const d of sides) {
          const p=arch(d<0?1:0,2), q=arch(d<0?1:0,3), z=az+d*(R+.042);
          const x=s*.946*width(z);
          quad(paint,p,q,[x,sill(z),z+.04*d],[x,sill(z),z]);
        }
      }

      // Sill blade and door graphics.
      function onSide(z,y,d=.006) {
        const p=side(s,z,clamp((belt(z)-.061-y)/(belt(z)-.061-lowY(z))));
        p[0]+=s*d;return p;
      }
      function decal(mat,a,b,c,d,offset) {
        grid(mat,hero?18:5,3,(u,v)=>{
          const [z,y]=mix(mix(a,b,u),mix(d,c,u),v);
          return onSide(z,y,offset);
        });
      }
      decal(carbon,[-1,.165],[.988,.165],[.92,.402],[-.95,.199]);
      for(let i=0;i<3;i++) {
        const z=.703-.305*i;
        decal(paint,[z-.163,.16],[z-.116,.16],[z+.132,.415],[z+.09,.415],.011);
      }
      decal(carbon,[-.51,.162],[-.398,.167],[.236,.346],[.142,.342]);
      decal(voids,[-.986,.267],[-.878,.285],[-.705,.64],[-.945,.672]);
      if(hero){
        for(const z of [-.704,.565])decal(voids,[z,.203],[z+.007,.203],[z+.04,.8],[z+.033,.8],.009);
        decal(carbon,[.29,.708],[.477,.716],[.51,.745],[.307,.74],.012);
        decal(metal,[.314,.723],[.464,.729],[.472,.736],[.329,.729],.016);
        decal(voids,[1.921,.264],[2.086,.332],[2.179,.576],[1.89,.548],.024);
        decal(carbon,[1.902,.423],[2.122,.452],[2.132,.47],[1.898,.44],.032);
        grid(carbon,m,1,(u,v)=>roof(s*(.871+.009*v),lerp(-2.28,-.913,u)).map((p,i)=>p+(i===1?.003:0)));
        for(let j=0;j<4;j++)roofPanel(carbon,-1.63+.06*j,-1.592+.06*j,s*.432,s*.781,.006);
      }
      const skirt=[[.786,.132,-1.032],[.961,.13,-1.032],[.993,.129,.988],[.795,.117,.988]];
      solid(carbon,skirt.map(([x,y,z])=>[s*x,y,z]),skirt.map(([x,y,z])=>[s*x*.975,y+.061,z]));
      // Mirrors.
      solid(carbon,[[s*.744,.847,-.588],[s*.926,.882,-.555],[s*.936,.914,-.518],[s*.748,.888,-.551]],
                   [[s*.744,.847,-.545],[s*.926,.882,-.506],[s*.936,.914,-.474],[s*.748,.888,-.509]]);
      const mirror=[[.88,.877],[1.046,.887],[1.07,.948],[.92,.965],[.87,.932]];
      solid(carbon,mirror.map(([x,y])=>[s*x,y,-.52]),mirror.map(([x,y])=>[s*(.385+.6*x),y*.7+.271,-.642]));
      if(hero)quad(metal,[s*.9,.897,-.518],[s*1.036,.901,-.518],[s*1.042,.935,-.518],[s*.907,.946,-.518]);
    }
    // Undertray.
    solid(voids,[[-.707,.135,-2.08],[.707,.135,-2.08],[.707,.135,2.09],[-.707,.135,2.09]],
                [[-.707,.544,-2.08],[.707,.544,-2.08],[.707,.544,2.09],[-.707,.544,2.09]]);

    // Continuous front and rear stampings. Thin fascia elements conform to
    // the bumper curvature and are offset independently from its surface.
    for(const sign of sides) {
      const z=sign*2.29;
      const back=(x,y,depth=0)=>[x,y,bend(z,x,y)+sign*depth];
      function band(mat,a,b,c,d,depth,steps) {
        const rows=hero?max(1,Math.ceil(max(abs(d[1]-a[1]),abs(c[1]-b[1]))*23)):2;
        grid(mat,steps||Math.ceil(max(abs(b[0]-a[0]),abs(c[0]-d[0]))*m),rows,(u,v)=>{
          const [x,y] = mix(mix(a,b,u),mix(d,c,u),v);
          return back(x,y,depth);
        });
      }
      const strip=(mat,l,r,b,t,depth)=>band(mat,[l,b],[r,b],[r,t],[l,t],depth);
      for(const s of sides){
        for(const small of [u=>roof(s*u,z),u=>pane(s,z,u),u=>wing(s,z,u)]) {
          grid(paint,m,hero?3:2,(u,v)=>{
            const [x,y]=small(u);
            return back(x,lerp(belt(z)-.061,y,v));
          });
        }
        grid(paint,m,hero?14:6,(u,v)=>{
          const [x,y]=side(s,z,v);return back(x*u,y);
        });
      }
      if(sign>0) {
        // Upper lip, gloss lamp pockets, continuous light pipe and three
        // swept blades per side.
        band(carbon,[-.618,.859],[.618,.859],[.714,.927],[-.714,.927],.011);
        strip(voids,-.581,.581,.679,.855,.014);
        strip(glass,-.559,.559,.697,.842,.021);
        strip(brakes,-.619,.619,.756,.792,.031);
        strip(ember,-.616,.616,.764,.778,.034);
        strip(carbon,-.543,.543,.666,.68,.025);
        for(const s of sides) {
          const panel=(mat,a,b,c,d,depth)=>band(mat,...[a,b,c,d].map(([x,y])=>[s*x,y]),depth);
          panel(voids,[.486,.679],[.892,.635],[.936,.826],[.486,.856],.019);
          panel(glass,[.522,.693],[.88,.65],[.917,.819],[.507,.838],.023);
          panel(carbon,[.508,.682],[.909,.643],[.908,.655],[.51,.698],.026);
          for(let i=0;i<3;i++) {
            const x=.635+.095*i, y=.694-.012*i;
            panel(brakes,[x,y],[x+.058,y],[x-.004,.83-.004*i],[x-.063,.83-.004*i],.032);
            panel(ember,[x+.013,y+.01],[x+.041,y+.01],[x-.016,.818-.004*i],[x-.043,.818-.004*i],.036);
          }
          if(hero) {
            panel(metal,[.005,.879],[.078,.903],[.064,.911],[.019,.899],.021);
            panel(carbon,[.002,.884],[.053,.902],[.024,.903],[.011,.902],.023);
            panel(paint,[.451,.541],[.898,.553],[.912,.591],[.414,.563],.011);
            panel(carbon,[.852,.285],[.884,.311],[.89,.564],[.882,.549],.01);
          }
          // Rear valance and inset reflectors.
          panel(carbon,[.39,.233],[.884,.194],[.888,.376],[.492,.394],.022);
          panel(voids,[.467,.327],[.885,.314],[.875,.383],[.509,.398],.03);
          panel(brakes,[.523,.351],[.856,.339],[.842,.359],[.538,.371],.038);
        }
        // Number plate well.
        band(carbon,[-.424,.31],[.424,.31],[.355,.579],[-.355,.579],.012);
        band(voids,[-.399,.323],[.399,.323],[.345,.561],[-.345,.561],.016);
        strip(metal,-.273,.273,.34,.538,.023);
        if(hero) {
          const g=new T.PlaneGeometry(.536,.193);
          const plate=new T.Mesh(g,plateMaterial());
          plate.position.set(0,.439,2.319);plate.name='APEX 01';car.add(plate);
        }
        strip(carbon,-.911,.911,.113,.244,.006);
        strip(carbon,-.493,.493,.141,.322,.031);
        strip(voids,-.453,.453,.148,.285,.039);
        band(brakes,[-.024,.151],[.024,.151],[.035,.27],[-.035,.27],.046);
        if(hero)for(let i=0;i<6;i++)strip(ember,-.015,.015,.161+i*.018,.166+i*.018,.047);
        // Diffuser, strakes and rolled titanium outlets.
        for(const s of sides) {
          const edge=[[.044,.122,1.935],[.978,.121,1.881],[.963,.106,2.174],[.864,.094,2.276],[.047,.095,2.354]];
          solid(carbon,edge.map(([x,y,z])=>[s*x,y,z]),edge.map(([x,y,z])=>[s*x,y+.034,z]));
          const edgePost=[[.853,.119,2.221],[.948,.127,2.159],[.954,.124,1.923],[.847,.125,1.936]];
          solid(carbon,edgePost.map(([x,y,z])=>[s*x,y,z]),edgePost.map(([x,y,z])=>[s*x*.97,y+.151,z]));
          for(const x of [.096,.245,.403,.908]) {
            const p=[[.087,2.041],[.082,2.371-x*x*.16],[.26,2.342-x*x*.162],[.269,2.116]];
            solid(carbon,p.map(([y,z])=>[s*x,y,z]),p.map(([y,z])=>[s*(x+.019),y,z]));
          }
          for(const x of [.614,.784]) {
            const ring=(mat,r0,r1,z0,z1)=>grid(mat,hero?18:8,1,(u,v)=>{
              const r=lerp(r0,r1,v);return [s*x+r*cos(TAU*u),.231+r*sin(TAU*u),lerp(z0,z1,v)];
            });
            ring(carbon,.087,.083,2.114,2.308);
            ring(metal,.083,.08,2.308,2.326);
            ring(metal,.08,.069,2.326,2.326);
            ring(voids,.069,.068,2.326,2.31);
            ring(voids,.068,0,2.31,2.31);
          }
        }
      } else {
        // Splitter, intercooler, outboard inlets and projection headlights.
        band(voids,[-.59,.194],[.59,.194],[.46,.528],[-.46,.528],.013);
        for(let i=0;i<(hero?9:4);i++){
          const t=i/(hero?9:4), y=.217+t*.291,w=.536-.114*t;
          strip(carbon,-w,w,y,y+.012,.024);
        }
        for(const s of sides) {
          const panel=(mat,a,b,c,d,depth)=>band(mat,...[a,b,c,d].map(([x,y])=>[s*x,y]),depth);
          panel(carbon,[.269,.554],[.872,.479],[.881,.616],[.458,.638],.009);
          panel(glass,[.354,.565],[.854,.506],[.864,.604],[.461,.629],.014);
          panel(lamps,[.359,.584],[.866,.576],[.853,.603],[.421,.605],.025);
          panel(lamps,[.394,.562],[.82,.529],[.833,.542],[.459,.573],.025);
          panel(voids,[.608,.207],[.809,.21],[.85,.43],[.546,.469],.016);
          panel(carbon,[.515,.37],[.866,.322],[.866,.352],[.519,.396],.025);
          panel(lamps,[.77,.216],[.783,.215],[.834,.454],[.821,.452],.031);
        }
        strip(carbon,-.904,.904,.125,.19,.031);
        strip(carbon,-.972,.972,.091,.135,.073);
        strip(paint,-.914,.914,.117,.126,.078);
        for(const s of sides){
          const pr=[[.961,.092,-2.149],[.764,.106,-2.261],[.85,.136,-1.881],[.976,.126,-1.913]];
          solid(carbon,pr.map(([x,y,z])=>[s*x,y,z]),pr.map(([x,y,z])=>[s*x,y+.06,z]));
        }
      }
    }
    // Swan-neck mounting brackets, curved wing and outer end plates.
    for(const s of sides) {
      const bracket=(a,b,thick=.028)=>solid(carbon,a.map(([y,z])=>[s*b,y,z]),a.map(([y,z])=>[s*(b+thick),y,z]));
      bracket([[.909,1.922],[.919,2.121],[1.196,2.24],[1.186,2.137]],.466);
      bracket([[.91,1.941],[.911,2.112],[.951,2.118],[.955,1.925]],.433,.098);
      bracket([[1.083,2.005],[1.114,2.337],[1.286,2.368],[1.261,2.056],[1.191,1.964]],.972,.022);
      if(hero)for(const z of [2.061,2.273])grid(metal,8,1,(t,v)=>[s*.996,1.18+.011*v*cos(TAU*t),z+.011*v*sin(TAU*t)]);
    }
    const aero=(u,v,dy=0) => {
      const k=2*u-1;
      return [k*.982,1.165+.038*v*v+.024*k*k+dy,2.04+.277*v-.044*k*k];
    };
    grid(carbon,m,5,(u,v)=>aero(u,v,.035));
    grid(carbon,m,4,(u,v)=>aero(u,v));
    for(const w of [0,1])grid(carbon,m,1,(u,v)=>aero(u,w,v*.035));
    grid(carbon,m,1,(u,v)=>aero(u,1,.034+v*.012));
    if(hero)grid(metal,m,1,(u,v)=>aero(u,1.004,.039+v*.004));
    mesh();

    const wheels=rollingStock(car,hero,.355,axle,z=>z>0?.865:.848,10,0,false,false,false);
    Object.assign(car.userData,{
      brakes,paint,wheels,rearAxle:1.426,rearTrack:.865,isElectric:false,radius:.355,modelIndex:0,
      exhausts:sides.map(s=>new Vec(s*.699,.231,2.326)),
      tails:sides.map(s=>new Vec(s*.722,.751,2.261)),
      heads:sides.map(s=>new Vec(s*.66,.57,-2.256))
    });
    return car;
  };

  // World Tour: a lofted shell for each model. The axes are identical to APEX.
  // L, half width, nose, windshield, roof leading & trailing edges, roof height,
  // rear glass endpoint, tail height, tail lights, aero, exhaust, spokes, finish.
  // L refers to the shell; spoilers, handles and mirrors protrude a little.
  const designs={
    f40:   [4.54, .99,.57,-1.19,-.32,.32,1.155,1.68,.916,'twin','gate','triplet',5,'race'],
    laf:   [4.70,1.00,.56,-1.35,-.47,.21,1.13,1.22,.873,'pod','lip','quad',5,'flow'],
    '296': [4.53, .98,.59,-1.17,-.28,.27,1.19,1.12,.928,'capsule','lip','high',10,'tunnel'],
    sp3:   [4.69,1.03,.55,-1.38,-.54,.13,1.14,1.19,.89,'ribs','lip','high',5,'blades'],
    miura: [4.34, .91,.63,-1.36,-.50,.12,1.12,1.47,.814,'classic','none','twin',8,'vintage'],
    count: [4.38, .99,.538,-1.51,-.43,.13,1.09,1.18,.839,'block','boomerang','quad',5,'wedge'],
    aven:  [4.72,1.02,.554,-1.41,-.40,.22,1.13,1.49,.865,'trident','blade','box',10,'wedge'],
    rev:   [4.76,1.03,.54,-1.39,-.48,.18,1.16,1.42,.925,'fork','blade','hextop',7,'wedge'],
    zonda: [4.52,1.01,.58,-1.38,-.59,.10,1.14,1.47,.869,'tower','gt','cluster',5,'rocket'],
    huayra:[4.68,1.01,.55,-1.33,-.49,.17,1.15,1.55,.862,'tower','fins','cluster',10,'rocket'],
    utopia:[4.64,1.02,.578,-1.28,-.41,.20,1.18,1.39,.905,'eyes','none','cluster',7,'rocket'],
    mc20:  [4.62, .98,.61,-1.21,-.37,.30,1.225,1.36,.958,'spear','lip','twin',5,'tunnel'],
    grant: [4.82, .96,.712,-.80,-.02,.70,1.335,1.79,.988,'spear','none','quad',12,'touring'],
    vey:   [4.49,1.00,.64,-1.20,-.27,.24,1.22,1.18,.93,'twin','blade','box',12,'horseshoe'],
    chi:   [4.59,1.025,.61,-1.23,-.34,.28,1.215,1.29,.966,'beam','blade','quad',8,'horseshoe'],
    gt3:   [4.54, .98,.615,-.99,-.22,.43,1.312,1.69,.954,'bar','sky','center',10,'flat'],
    cgt:   [4.62, .99,.585,-1.29,-.42,.22,1.169,1.10,.904,'pair','blade','highpair',5,'tunnel'],
    '718': [4.34, .92,.628,-1.05,-.19,.39,1.267,1.47,.897,'capsule','duck','center',5,'flat'],
    one:   [4.73,1.01,.563,-1.44,-.52,.08,1.166,1.54,.91,'stars','fin','central',10,'rocket'],
    sls:   [4.61, .98,.748,-.61,.025,.74,1.287,1.38,.926,'smile','lip','boxpair',7,'long'],
    r8:    [4.42, .975,.618,-1.21,-.355,.22,1.23,1.55,.929,'pixel','gt','oval',10,'blade'],
    p1:    [4.59, .99,.59,-1.36,-.41,.19,1.166,1.42,.868,'wave','blade','high',5,'flow'],
    '720': [4.55, .98,.592,-1.29,-.38,.24,1.187,1.41,.904,'wave','lip','highpair',10,'flow'],
    '750': [4.59,1.005,.553,-1.35,-.43,.17,1.155,1.49,.931,'wave','blade','high',7,'flow'],
    art:   [4.51, .96,.605,-1.21,-.30,.32,1.194,1.31,.923,'dots','lip','highpair',5,'flow'],
    db5:   [4.54, .87,.766,-.73,-.053,.78,1.351,1.53,.90,'tower','chrome','twin',24,'vintage'],
    van:   [4.52, .985,.677,-.82,.012,.65,1.286,1.64,.957,'arc','duck','quad',10,'long'],
    val:   [4.69,1.01,.578,-1.37,-.44,.21,1.174,1.52,.891,'arc','blade','top',7,'flow'],
    elise: [3.87, .876,.614,-1.24,-.28,.33,1.174,1.01,.883,'twin','duck','center',8,'fly'],
    evija: [4.51, .997,.576,-1.32,-.43,.19,1.121,1.39,.966,'loop','blade','ev',5,'tunnel'],
    c8:    [4.63, .995,.618,-1.28,-.36,.17,1.234,1.54,.943,'blade','gt','quadc',5,'wedge'],
    gt40:  [4.11, .931,.563,-1.39,-.54,.09,1.087,1.56,.824,'pod','duck','twin',6,'stripe'],
    fgt:   [4.75,1.027,.551,-1.44,-.52,.12,1.112,1.44,.978,'pod','blade','highpair',10,'stripe'],
    viper: [4.48, .973,.687,-.66,.052,.62,1.235,1.72,.945,'knife','duck','twin',5,'stripe'],
    f5:    [4.68,1.009,.582,-1.41,-.36,.17,1.15,1.58,.928,'spear','lip','triple',10,'tunnel'],
    nsx:   [4.51, .976,.625,-1.24,-.34,.32,1.214,1.52,.954,'arc','lip','box',7,'blade'],
    lfa:   [4.53, .961,.666,-.918,-.094,.52,1.239,1.71,.967,'knife','blade','triple',10,'long'],
    mx5:   [3.96, .86,.646,-.802,-.066,.54,1.228,1.115,.83,'eye','none','offset',8,'soft'],
    rx7:   [4.31, .924,.617,-.763,-.022,.572,1.216,1.69,.826,'twin','bridge','offset',6,'flat'],
    gtr:   [4.69, .96,.739,-.862,-.052,.682,1.372,1.837,1.047,'twin','bridge','quad',6,'muscle'],
    cont:  [4.83, .977,.806,-.675,-.008,.873,1.39,1.616,1.024,'oval','chrome','oval',14,'lux'],
    spectre:[5.12,1.006,.896,-.724,.087,.85,1.497,1.837,1.098,'vertical','chrome','ev',7,'lux'],
    sclass:[5.04, .966,.826,-.965,-.279,1.07,1.526,1.721,1.083,'smile','chrome','boxpair',20,'lux']
  };

  function tourCar(color,hero,index) {
    const info=window.fleet[index], id=info.id;
    const [length,W,nose,glassStart,topStart,topEnd,H,backEnd,tail,lightType,spoiler,pipes,spokes,style]=designs[id];
    const luxe=style==='lux',chrome=luxe||style==='vintage'||style==='touring',wedge=style==='wedge';
    const sport=H<1.21,compact=length<4.25,classic=info.family==='经典跑车',sedan=id==='sclass';
    const is=(...ids)=>ids.includes(id);
    const car=new T.Group(),body=new T.Group();
    car.add(body);car.name=info.make+' '+info.name;
    const scale=length/4.5;body.scale.z=scale;
    const mat=(name,c,m,r,e=1)=>new T.MeshStandardMaterial({name,color:c,metalness:m,roughness:r,envMapIntensity:e,side:T.DoubleSide});
    const led=(name,c)=>new T.MeshBasicMaterial({name,color:c,side:T.DoubleSide,toneMapped:false});
    const paint=hero?new T.MeshPhysicalMaterial({name:'Pearl',color,roughness:.262,metalness:.56,clearcoat:1,clearcoatRoughness:.081,side:T.DoubleSide}):mat('Pearl',color,.42,.25);
    const dark=mat('Composite',0x15161b,.39,.39,.54),glass=mat('Glass',0x0e1722,.68,.123,.57);
    const silver=mat('Chrome',0xabaead,.88,.213,.92);
    const black=hero?emboss(mat('Intakes',0x3c3f44,.16,.64,.29),true):led('Intakes',0x060710);
    const brakes=led('Brake',0xff0932),white=led('Beam',0xf1faff);
    const core=hero?led('Filament',0xff946b):brakes;
    const ruby=hero?mat('Reflector',0x650414,.36,.222,.43):dark;
    if(hero)emboss(dark,false);
    const ink=hero?led('Cavities',0x070a0f):black;
    const contrast=style==='stripe'?is('gt40')?mat('Band',0xff6200,.27,.26):white:dark;
    const {grid,solid,quad,mesh}=batch(body);
    const steps=hero?30:10;
    const cabin=hero?mat('CabinGlass',0x192b3b,.47,.137,.44):glass;
    if(hero){
      cabin.transparent=true;cabin.opacity=.63;cabin.depthWrite=false;cabin.forceSinglePass=true;
    }
    const panel=(M,p1,p2,p3,p4)=>quad(M,p1,p2,p3,p4);
    const block=(M,X,Y,Z,x,y,z)=>solid(M,[[X,Y,Z],[x,Y,Z],[x,y,Z],[X,y,Z]],[[X,Y,z],[x,Y,z],[x,y,z],[X,y,z]]);
    const fore=-1.4-(luxe?.032:0)+(classic?.075:0)+(id==='sls'?-.063:0), aft=1.401+(luxe?.053:0)-(sport?.045:0);
    const axle=[fore,aft];
    const radius=luxe?.378:compact?.313:classic?.331:.353;
    const gap=radius+.033;
    const waist=H*.35+.357+(luxe?.063:0)+(style==='muscle'?.055:0);
    const organic=style==='flow'||style==='rocket'||style==='flat'||style==='fly'||style==='vintage';
    const rounded=organic||style==='horseshoe'||id==='mx5';
    const lowHood=organic||is('gt40','fgt','laf','miura','gt3','718','mx5','evija');
    const yy=profile([[-2.25,nose],[-2.021,nose+(wedge?.067:.102)],[fore,2*radius+(rounded?.163:.103)],[-.62,waist-(sport?.028:0)],[.22,waist],[aft,max(2*radius+.128,tail+(organic?.068:id==='f40'?.016:.035))],[1.93,tail+(chrome?.021:.004)],[2.25,tail-.056]]);
    const mid=chrome?.952:wedge?.875:style==='rocket'?.851:organic?.854:.919;
    const ww=profile([[-2.25,W*(rounded?.838:chrome?.936:.87)],[-2.022,W*(wedge?.904:.938)],[fore,W*.973],[-.45,W*mid],[.32,W*(mid+.013)],[aft,W],[2.018,W*(rounded?.971:.986)],[2.25,W*(rounded?.892:chrome?.959:.928)]]);
    const sideH=z=>yy(z)-(organic?.067:.036);
    const crease=sport?.037:.062;
    const R=profile([[-2.25,nose+.021],[glassStart,yy(glassStart)+(lowHood?-.034:.017)],[topStart,H-(wedge?.017:.044)],[(topStart+topEnd)/2,H],[topEnd,H-(organic?.072:.029)],[backEnd,max(yy(backEnd)+.008,tail+.015)],[2.25,tail+.022]]);
    const canopy=style==='rocket'?.50:style==='horseshoe'?.566:luxe?.711:wedge?.602:classic?.625:.603;
    const roofW=profile([[-2.25,W*.695],[glassStart,W*.742],[topStart,W*canopy],[topEnd,W*(canopy-.013)],[backEnd,W*.68],[2.25,W*.711]]);
    const lip=profile([[0,-.05],[.27,-.022],[.40,.018],[.54,.029],[.624,.015],[.69,-.012],[.82,-.023],[.961,-.008],[1,.012]]);
    const corner=rounded?.23:chrome?.137:wedge?.109:.176;
    const bend=(z,x,y)=>{
      const curved=clamp((abs(z)-1.81)/.44)**2,xf=x/W;
      const platePocket=clamp((.436-abs(xf))/.125)*clamp((.713-y)/.15);
      const stamp=z>0?lip(y/tail)*(1-platePocket)-.006*platePocket:.67*lip(y/nose);
      return z+curved*Math.sign(z)*(stamp-corner*xf*xf-.055*xf**8);
    };
    const pos=(x,y,z)=>[x,y,bend(z,x,y)];
    const roof=(z,f,h=0)=>{
      const scoop=z<glassStart?sin(PI*clamp((z+2.25)/(glassStart+2.25))):0;
      const camber=(luxe?.016:.018)+(organic?.061:.026)*clamp((R(z)-yy(z))*3);
      return pos(f*roofW(z),R(z)+h-camber*f*f-scoop*(lowHood?.096:.026)*(1-f*f),z);
    };
    const ridge=(z,s)=>pos(s*ww(z)*(chrome?.887:.849),yy(z),z);
    function upper(z,s,t,e=0){
      const p=mix(roof(z,s),ridge(z,s),t);
      p[0]+=s*(e+.036*sin(t*PI));p[1]+=e+.012*sin(t*PI);return p;
    }
    const veil=(M,z0,z1,x0=-1,x1=1,h=0,j=steps)=>grid(M,steps,j,(u,v)=>roof(lerp(z0,z1,v),lerp(x0,x1,u),h));
    // Upholstery, raised bolsters, headrests and dashboard underneath smoke glass.
    if(hero){
      const seat=mat('Nappa',classic||luxe?0x593b30:0x22232a,.055,.74,.51);
      const ds=lerp(topStart,topEnd,.68),mid=lerp(topStart,topEnd,.38),rim=H-.14;
      block(ink,-.7,.27,glassStart,.7,waist-.055,backEnd);
      block(ink,-.63,waist-.065,ds+.12,.63,waist+.041,backEnd-.06);
      block(dark,-.66,waist-.035,glassStart+.085,.66,waist+.075,topStart-.072);
      block(ink,-.14,waist,topStart-.17,.14,waist+.114,topStart-.08);
      for (const s of sides){
        const cx=s*.351;
        block(seat,cx-.179,waist-.1,ds-.084,cx+.179,rim-.13,ds+.083);
        for(const k of sides){
          block(seat,cx+k*.15-.036,waist-.035,ds-.15,cx+k*.15+.036,rim-.139,ds-.051);
          block(paint,cx+k*.104-.013,waist-.04,ds-.091,cx+k*.104+.013,rim-.15,ds-.084);
        }
        block(seat,cx-.102,rim-.152,ds-.071,cx+.102,rim,ds+.061);
        block(ink,s*.51-.03,waist-.12,mid,s*.51+.03,waist+.034,ds);
      }
      const wheel=[-.338,waist+.105,topStart-.012];
      grid(ink,28,6,(u,v)=>{
        const r=.129+.016*cos(TAU*v);
        return [wheel[0]+r*cos(TAU*u),wheel[1]+r*sin(TAU*u),wheel[2]+.016*sin(TAU*v)];
      });
      block(ink,-.102,H-.152,topStart-.08,.102,H-.094,topStart-.038);
      block(dark,-.015,H-.112,topStart-.063,.015,H-.012,topStart-.043);
    }
    const blackTop=is('laf','sp3','mc20','val','one','c8','718','mx5','nsx','p1','evija','750','gt3');
    veil(paint,-2.25,glassStart);veil(cabin,glassStart,topStart);veil(blackTop?dark:paint,topStart,topEnd);
    veil(cabin,topEnd,backEnd);veil(paint,backEnd,2.25);
    const vents=is('f40','miura','count','rev','aven','gt40','cgt','one','sp3','c8','fgt');
    for(const z of [topStart-.029,topEnd,glassStart,backEnd-.029])veil(dark,z,z+.029,-1,1,.002,1);
    // Deep louvres catch highlights independently of the engine glass.
    if(vents){
      const slots=is('f40','miura')?11:8;
      for(let j=1;j<=slots;j++){
        const len=(backEnd-topEnd)/(slots+1),z=topEnd+len*j;
        grid(dark,steps,3,(u,v)=>roof(z+len*.63*v,u*1.87-.935,.01+.027*v));
        grid(ink,steps,1,(u,v)=>roof(z+len*.63,u*1.87-.935,.037-.035*v));
      }
      for(const x of [-.953,.953])veil(dark,topEnd,backEnd,x-.021,x+.021,.014);
    }else if(hero){
      for(let j=1;j<=8;j++){
        const z=lerp(topEnd,backEnd,j/9);
        veil(dark,z,z+.0021,-.976,.976,.0065,1);
      }
    }
    if(hero){
      // Hood shut lines with side weather seals. The surface offsets track the loft.
      for(const s of sides){
        const seam=(z0,z1,x,e,w)=>veil(dark,z0,z1,x,x+w,.006,e);
        seam(lerp(-2.25,glassStart,.134),glassStart,s*.949,steps,.008);
        seam(backEnd,2.226,s*.962,steps,.009);
        seam(glassStart,topStart,s*.965,steps,.038*s);
        seam(topEnd,backEnd,s*.961,steps,.038*s);
        if(is('gtr','gt3','laf','sls','rx7','r8','f40','gt40')){
          const z0=backEnd+.047,z1=min(2.009,backEnd+.37);
          if(z1>z0){
            veil(black,z0,z1,s*.472,s*.903,.012,5);
            for(let j=0;j<6;j++){
              let z=lerp(z0,z1,(j+.42)/6);
              veil(dark,z,z+(z1-z0)*.073,s*.467,s*.906,.019,1);
            }
          }
        }
      }
      veil(dark,lerp(-2.25,glassStart,.134),lerp(-2.25,glassStart,.145),-.947,.947,.006,1);
      if(!classic&&!vents){
        veil(dark,topEnd+.014,topEnd+.062,-.305,.305,.01,2);
        veil(brakes,topEnd+.023,topEnd+.047,-.286,.286,.017,1);
      }
    }
    if(style==='stripe')for(const x of id==='gt40'?[0]:[-.15,.15]){
      for(const [a,b] of [[-2.25,glassStart],[topStart,topEnd],[backEnd,2.25]])veil(contrast,a,b,x-.121,x+.121,.004);
    }
    if(style==='rocket'||is('f40','rev','evija','laf','gt3')){
      for(const s of sides){
        grid(dark,steps,4,(u,v)=>roof(lerp(-1.989,glassStart-.115,u),s*lerp(.133+.25*u,.403+.476*u,v),.006));
        if(hero)for(let j=1;j<=4;j++){
          let z=lerp(-1.989,glassStart-.115,j/5);
          veil(glass,z,z+.033,s*(.135+j*.05),s*(.39+j*.086),.011,2);
        }
      }
    }
    const low=.147+(chrome?.046:0);
    function bodyEdge(z,s,t){
      const d=min(abs(z-fore),abs(z-aft))*scale;
      const bottom=d<gap?radius+sqrt(gap*gap-d*d):lerp(radius,low,clamp((d-gap)/.03));
      const contact=1-clamp((d-gap)/.21);
      const edge=clamp((abs(z)-1.73)/.52);
      const q=t*(.052-.048*contact)+crease*sin(t*PI)*(1-contact);
      const x=s*ww(z)*(1-q*(1-edge)+edge*(.034*sin(t*PI*1.4)-.041*t*t));
      return pos(x,lerp(sideH(z),bottom,t),z);
    }
    // Intervals follow circular wheel wells exactly, including the short
    // portion from each tangent point to the lower sill.
    const cuts=[];
    const add=(a,b,n,fn=t=>t)=>{for(let i=0;i<n;i++)cuts.push(lerp(a,b,fn(i/n)))};
    let start=-2.25;
    for(const z of axle){
      add(start,z-(gap+.03)/scale,hero?21:10);
      add(z-(gap+.03)/scale,z-gap/scale,1);
      add(z-gap/scale,z+gap/scale,hero?22:10,t=>.5-.5*cos(t*PI));
      add(z+gap/scale,z+(gap+.03)/scale,1);
      start=z+(gap+.03)/scale;
    }
    add(start,2.25,hero?14:6);cuts.push(2.25);
    for(const s of sides){
      // Cabin outline: a raked windscreen, painted pillars and roll-over trim.
      const left=t=>lerp(topStart+.023,glassStart+.077,t);
      const right=t=>lerp(topEnd-.095,lerp(topEnd,backEnd,luxe?.855:.687),t);
      for(let part=0;part<3;part++){
        grid(part===1?cabin:paint,part===1?steps:steps*2,hero?8:4,(u,t)=>{
          const z=lerp([-2.25,left(t),right(t)][part],[left(t),right(t),2.25][part],u);
          return upper(z,s,t);
        });
      }
      for(const [a,b,M] of [[0,.098,blackTop?dark:paint],[.098,.15,chrome?silver:dark],[.899,.971,chrome?silver:dark],[.971,1,paint]])
        grid(M,steps,1,(u,v)=>{
          const t=lerp(a,b,v);return upper(lerp(left(t)-.036,right(t)+.014,u),s,t,.009);
        });
      for(const fn of [left,right])grid(chrome?silver:dark,1,12,(u,v)=>upper(fn(v)+.046*(u-.5),s,v,.012));
      if(!sport||wedge||id==='f40')grid(dark,2,8,(u,v)=>upper(lerp(left(v),right(v),sedan?.504:id==='f40'?.671:.772)+u*(sedan?.074:.046),s,v,.012));
      if(hero&&id==='f40'){
        for(const t of [.28,.82])grid(dark,18,1,(u,v)=>upper(lerp(left(t),right(t),.12+.48*u),s,t+v*.022,.011));
        for(const t of [.12,.6])grid(dark,1,8,(u,v)=>upper(lerp(left(.28+v*.54),right(.28+v*.54),t+u*.008),s,.28+v*.54,.012));
      }
      grid(paint,hero?70:37,hero?5:3,(u,v)=>{
        const z=lerp(-2.25,2.25,u),p=mix(ridge(z,s),bodyEdge(z,s,0),sin(v*PI*.5));
        p[1]+=.018*sin(PI*v);return p;
      });
      grid(paint,cuts.length-1,hero?10:4,(_,v,i)=>bodyEdge(cuts[i],s,v));
      if(hero)grid(dark,30,1,(u,v)=>upper(lerp(left(.97)-.025,right(.97)+.041,u),s,.942+v*.036,.018));
      grid(dark,cuts.length-1,1,(_,v,i)=>{
        const p=bodyEdge(cuts[i],s,1);p[0]=lerp(p[0],s*.64,v);return p;
      });
      for(const z of axle){
        grid(chrome?silver:paint,hero?32:12,3,(u,v)=>{
          const a=u*PI,zz=z+(gap+.034*v)*cos(a)/scale;
          return [s*ww(zz)*(1.001+.015*sin(v*PI)),radius+(gap+.034*v)*sin(a),zz];
        });
      }
      // Lateral panels are offset from the shell to avoid coplanar decals.
      function door(M,a,b,c,d,o=.009){
        grid(M,hero?11:6,3,(u,v)=>{
          const [z,t]=mix(mix(a,b,u),mix(d,c,u),v),p=bodyEdge(z,s,t);
          p[0]+=s*o;return p;
        });
      }
      const sill0=fore+(gap+.06)/scale,sill1=aft-(gap+.05)/scale;
      door(chrome?silver:dark,[sill0,.926],[sill1,chrome?.924:.73],[sill1,.99],[sill0,.99]);
      if(chrome){
        door(silver,[-1,.055],[1,.055],[1,.071],[-1,.071]);
        if(id==='spectre')door(paint,[-1,.067],[1,.067],[1,.115],[-1,.115]);
      }else if(style==='long'||id==='viper'){
        door(black,[-.955,.14],[-.44,.275],[-.845,.51],[-.951,.325]);
        door(silver,[-.95,.169],[-.386,.266],[-.471,.288],[-.947,.205],.014);
      }else if(style==='horseshoe'){
        door(dark,[.23,.027],[.966,.026],[.913,.895],[.15,.978]);
        grid(silver,hero?24:12,1,(u,v)=>{
          const p=bodyEdge(.195+.696*sin(PI*u)+.041*v,s,.5-.461*cos(PI*u));
          p[0]+=.02*s;return p;
        });
      }else if(!is('mx5','gtr','rx7','gt3')){
        const A=wedge?.104:style==='blade'?.54:style==='flow'?-.03:.322;
        door(black,[A,.34],[sill1-.03,.034],[sill1-.06,.887],[A+.251,.719]);
        if(style==='blade'){
          door(dark,[A,.026],[sill1,.027],[sill1,.943],[A,.623],.014);
        }else if(!wedge){
          door(dark,[A+.03,.434],[sill1,.099],[sill1,.149],[A+.276,.671],.014);
        }
        if(style==='flow')door(dark,[-.618,.479],[.449,.546],[.95,.351],[.365,.69],.016);
        if(style==='rocket'||id==='miura')door(dark,[.39,.061],[.83,.046],[.86,.215],[.61,.278],.012);
        if(style==='blades'||style==='race')for(let i=0;i<4;i++){
          const y=.366+i*.083;door(paint,[A+.053,y],[sill1,y-.13],[sill1,y-.095],[A+.08,y+.03],.021);
        }
      }
      if(!chrome){
        const edgeShape=[[sill0-.035,.098],[sill1+.026,.095],[sill1,.189],[sill0,.157]];
        solid(dark,edgeShape.map(([z,y])=>[s*ww(z)*.885,y,z]),edgeShape.map(([z,y])=>[s*ww(z)*1.022,y,z]));
        if(wedge||style==='blade'||style==='horseshoe'){
          grid(style==='horseshoe'?silver:paint,12,1,(u,v)=>{
            const z=lerp(sill0,sill1,u);
            return [s*ww(z)*1.024,.117+.016*v,z];
          });
        }
      }
      if(hero){
        if(!luxe&&!classic){
          door(black,[1.982,.379],[2.139,.347],[2.188,.721],[1.883,.827],.017);
          for(let i=0;i<3;i++){
            const y=.512+i*.09;
            door(dark,[1.949,y],[2.174,y-.112],[2.175,y-.074],[1.942,y+.025],.026);
          }
        }
        if(style==='long'||style==='race'||style==='flat'||style==='wedge'){
          for(let j=0;j<3;j++)door(dark,[-2.139,.486+.099*j],[-1.885,.433+.101*j],[-1.891,.472+.097*j],[-2.14,.538+.095*j],.015);
        }
        if(is('rx7','gt3','f40','gtr','one')){
          for(let j=0;j<3;j++)door(dark,[-.925+j*.126,.035],[-.843+j*.126,.038],[-.682+j*.126,.34],[-.715+j*.126,.331],.013);
        }
        const startZ=max(sill0+.028,glassStart+.114);
        const rearZ=sedan?.927:classic?.432:is('gtr','gt3','rx7','mx5')?.793:.52;
        for(const z of [startZ,rearZ,...(sedan?[.178]:[])]){
          const dz=z===startZ?.081:-.064;
          door(dark,[z,.003],[z+.009,.003],[z+dz+.009,.89],[z+dz,.89],.012);
          door(dark,[z+dz,.88],[z+dz+.009,.88],[z+dz+.029,.946],[z+dz+.022,.946],.013);
        }
        door(dark,[startZ+.105,.94],[rearZ-.046,.94],[rearZ-.046,.95],[startZ+.105,.95],.015);
        for(const z of sedan?[.113,.858]:[rearZ-.058]){
          door(dark,[z-.165,.107],[z,.085],[z-.025,.152],[z-.176,.161],.02);
          door(chrome?silver:paint,[z-.152,.108],[z-.016,.099],[z-.03,.132],[z-.161,.141],.027);
        }
        if(id==='f40'){
          for(let j=0;j<4;j++){
            const x=1.814+.082*j;
            door(dark,[x,.088],[x+.038,.101],[x+.101,.497],[x+.068,.498],.023);
          }
          door(dark,[sill0,.338],[sill1,.338],[sill1,.365],[sill0,.365],.024);
        }
      }
      // Twin-piece, curved housing and dark blue mirror inset.
      const z=glassStart+.254,h=yy(z)+(id==='f40'?.144:.11);
      const stem=[[.759,-.077],[.93,-.052],[.953,-.023],[.775,-.026]];
      solid(dark,stem.map(([x,y])=>[s*W*x,h+y,z]),stem.map(([x,y])=>[s*W*x,h+y,z+.042]));
      const bowl=(a,b,c)=>[s*W*(1+.105*a),h+.048*b+.012*a,z+c];
      const surface=(M,r1,r2,q1,q2)=>grid(M,hero?18:8,1,(u,v)=>{
        let r=lerp(r1,r2,v);return bowl(r*cos(u*TAU),r*sin(u*TAU),lerp(q1,q2,v));
      });
      surface(chrome?silver:paint,0,.66,-.094,-.068);
      surface(chrome?silver:paint,.66,1,-.068,.005);surface(dark,1,.96,.005,.049);
      surface(dark,.96,.83,.049,.054);surface(glass,.83,0,.053,.045);
    }
    block(black,-W*.682,low-.014,-2.115,W*.682,.509,2.116);

    const exhausts=[],heads=[],tails=[];
    for(const end of sides){
      const z=end*2.25, rear=end>0, height=rear?tail:nose, A=ww(z)/W;
      const B=(x,y,e=0)=>[x*W,y,bend(z,x*W,y)+end*e];
      function band(M,a,b,c,d,e=.01,n=steps){
        grid(M,n,hero?4:2,(u,v)=>{
          const [x,y]=mix(mix(a,b,u),mix(d,c,u),v);return B(x,y,e);
        });
      }
      const bar=(M,x,y,w,h,e)=>band(M,[x,y],[x+w,y],[x+w,y+h],[x,y+h],e);
      const oval=(M,x,y,rad,h,e,inner=0)=>grid(M,hero?24:12,1,(u,v)=>{
        const r=lerp(1,inner,v);return B(x+rad*cos(u*TAU)*r,y+h*sin(u*TAU)*r,e);
      });
      const rib=(M,s,path,width,e=.034)=>{
        for(let i=1;i<path.length;i++){
          let [x,y]=path[i-1],[a,b]=path[i],L=Math.hypot(x-a,y-b);
          const k=(x-a)/L*width/2,j=(b-y)/L*width/2;
          band(M,[s*(x-j),y-k],[s*(a-j),b-k],[s*(a+j),b+k],[s*(x+j),y+k],e,hero?8:3);
        }
      };
      for(const s of sides){
        for(const seam of [u=>roof(z,s*u),u=>upper(z,s,u),u=>mix(ridge(z,s),bodyEdge(z,s,0),u)])
          grid(paint,steps,2,(u,v)=>{const [x,y]=seam(u);return B(x/W,lerp(sideH(z),y,v))});
        grid(paint,steps,hero?18:8,(u,v)=>{
          const [x,y]=bodyEdge(z,s,v);return B(x*u/W,y);
        });
      }
      if(style==='stripe')for(const x of id==='gt40'?[0]:[-.106,.106])bar(contrast,x-.084,low,.168,height-low+.014,.005);
      if(!rear){
        // Nose intakes, bezels and lights.
        if(chrome||style==='long'){
          const w=luxe?.422:.471,top=nose-.129;
          if(id==='spectre'){
            bar(silver,-w,low,2*w,top-low+.09,.016);
            bar(black,-w+.03,low+.04,2*w-.06,top-low+.024,.028);
            for(let x=-.36;x<.377;x+=.036)bar(silver,x,low+.042,.013,top-low+.012,.037);
          }else if(is('sclass','sls','lfa','van','grant')){
            const gW=id==='sclass'?.413:.539,y0=low+.07;
            band(silver,[-gW*.772,y0],[gW*.772,y0],[gW,top],[-gW,top],.015);
            band(black,[-gW*.754,y0+.021],[gW*.754,y0+.021],[gW-.022,top-.022],[-gW+.022,top-.022],.025);
            if(id==='sls'||sedan){
              for(let i=0;i<(sedan?5:1);i++){
                const f=sedan?(i+1)/6:.5,w1=gW*(.695+.223*f);
                bar(silver,-w1,lerp(y0,top,f),w1*2,sedan?.013:.032,.033);
              }
            }else for(let i=0;i<13;i++){
              const a=i*.145-.87;
              band(dark,[gW*.75*a,y0+.02],[gW*.75*a+.018,y0+.02],[gW*a+.018,top-.02],[gW*a,top-.02],.036);
            }
          }else{
            const h=(top-low)/2,y=low+h;
            oval(silver,0,y,w,h,.015);oval(black,0,y,w-.023,h-.019,.022);
            if(hero)for(let i=1;i<9;i++){const a=i*.208-.997,r=(w-.027)*sqrt(1-a*a);bar(dark,-r,y+a*(h-.022),r*2,.013,.032)}
          }
        }else if(style==='horseshoe'){
          oval(silver,0,.398,.206,.238,.014);oval(black,0,.398,.181,.211,.023);
        }else{
          const r=wedge?.359:.519;
          band(black,[-r,.161],[r,.161],[r*.671,nose-.194],[-r*.671,nose-.194],.018);
          if(hero)for(let i=0;i<4;i++){
            const a=r*(.92-.057*i);bar(dark,-a,.187+i*.039,a*2,.008,.027);
          }
        }
        for(const s of sides){
          const part=(M,a,b,c,d,e)=>band(M,...[a,b,c,d].map(([x,y])=>[x*s,y]),e);
          const h=nose-.102;
          if(!chrome){
            part(black,[.478,.17],[.783,.194],[.83,h-.088],[.636,h-.107],.019);
            if(!classic)rib(dark,s,[[.484,.199],[.786,h-.145]],.039,.029);
          }
          if(style==='rocket'){
            oval(dark,s*.67,h,.191,.102,.019);
            for(let i=0;i<3;i++)oval(white,s*(.553+.104*i),h-.009+i*.009,.046,.051,.032,.65);
          }else if(is('miura','db5','718','gt3','cont','elise','gt40')){
            const x=id==='cont'?.61:.656;
            oval(chrome?silver:dark,s*x,h,.138,.106,.018);
            oval(glass,s*x,h,.118,.088,.021);
            oval(white,s*x,h,.107,.073,.031,.72);
            oval(white,s*x,h,.047,.036,.036);
            if(id==='cont')oval(white,s*.81,h-.038,.054,.045,.029);
          }else if(is('f40','rx7','count')){
            part(black,[.463,h-.101],[.819,h-.136],[.832,h+.009],[.477,h+.045],.019);
            for(let j=0;j<2;j++){
              const p=s*(.574+j*.13),py=h-.043;
              oval(dark,p,py,.061,.047,.026);oval(silver,p,py,.054,.039,.033);oval(white,p,py,.041,.029,.042);
            }
            bar(core,.762*s,h-.099,s*.045,.033,.029);
            for(const f of [.718])veil(paint,-2.234,-1.94,s*f,s*(f+.286),.014,4);
          }else{
            part(dark,[.303,h-.042],[.794,h-.088],[.849,h+.055],[.446,h+.013],.018);
            if(style==='horseshoe'||id==='r8')for(let i=0;i<4;i++)bar(white,s*(.426+i*.102),h-.019+i*.003,s*.073,.03,.032);
            else if(style==='flow'||wedge){
              rib(white,s,[[.391,h-.022],[.802,h+.025],[.741,h-.06]],.027);
              if(wedge)rib(white,s,[[.584,h],[.695,h-.056]],.022);
            }else{
              rib(white,s,[[.366,h-.018],[.814,h+.016]],.024);
              rib(white,s,[[.546,h-.036],[.784,h-.019]],.016);
            }
          }
          const pt=B(s*.679,h,.038);heads.push(new Vec(pt[0],pt[1],pt[2]*scale));
        }
        bar(chrome?silver:dark,-.899,low-.041,1.798,.059,.035);
        if(!chrome)bar(dark,-.925,low-.072,1.85,.035,.061);
        continue;
      }
      // Rear facia and tail signatures.
      const y=tail-.133;
      const centerDark=['twin','beam','ribs','tower','wave','dots','pod','stars','loop','arc','trident','fork','block','eyes'].includes(lightType)&&!chrome&&id!=='gtr';
      if(centerDark){
        const h=style==='rocket'||is('296','evija','rev','fgt','p1','laf','sp3','chi','mc20')?.385:.261;
        band(dark,[-.805,height-h-.011],[.805,height-h-.011],[A-.02,height-.016],[-A+.02,height-.016],.013);
        band(black,[-.79,height-h],[.79,height-h],[A-.037,height-.027],[-A+.037,height-.027],.021);
        if(hero&&!is('sp3','chi')){
          for(const s of sides){
            rib(ink,s,[[0,height-.034],[.743,height-.034],[A-.037,height-.037]],.009,.026);
            rib(ink,s,[[0,height-h+.004],[.779,height-h+.004]],.011,.026);
            for(let j=0;j<3;j++)oval(silver,s*(.135+.133*j),height-h+.017,.004,.004,.029);
          }
        }
      }
      if(id==='sp3')for(let i=0;i<9;i++)bar(paint,-.833+i*.01,height-.125-i*.039,1.666-i*.02,.017,.037);
      if(id==='chi'){
        bar(dark,-.785,y-.049,1.57,.092,.023);
        if(hero)for(let i=0;i<16;i++)bar(dark,-.743+i*.094,y-.208,.009,.123,.025);
      }
      if(chrome)bar(silver,-.819,y-.158,1.638,.017,.02);
      if(luxe||sedan){
        band(silver,[-.531,.382],[.531,.382],[.478,.66],[-.478,.66],.013);
        band(dark,[-.506,.406],[.506,.406],[.464,.642],[-.464,.642],.022);
        for(const k of [-1,1])rib(brakes,k,[[.558,.358],[.797,.381]],.024,.037);
      }else if(!classic&&!['cluster','hextop','highpair','high','central'].includes(pipes)){
        for(const k of [-1,1]){
          if(!is('mx5','718')&&!chrome){
            const h=style==='rocket'?.471:.51;
            band(dark,[k*.528,.301],[k*.853,.261],[k*.863,h],[k*.654,h-.041],.017);
            for(let i=0;i<3;i++)rib(black,k,[[.675,.385+i*.024],[.828,.405+i*.024]],.013,.027);
          }
        }
      }
      const topPipes=['cluster','hextop','highpair','high','central'].includes(pipes);
      const plateY=topPipes?.375:.445+(tail-.9)*.38;
      if(hero){
        // Machined die around the plate well follows the curvature of the bumper.
        const top=plateY+.132,bottom=plateY-.121,pw=luxe?.397:.341;
        if(!chrome){
          band(dark,[-pw+.036,bottom],[pw-.036,bottom],[pw,top],[-pw,top],.017);
          band(ink,[-pw+.05,bottom+.009],[pw-.05,bottom+.009],[pw-.01,top-.007],[-pw+.01,top-.007],.019);
        }
        for(const s of sides){
          rib(dark,s,[[0,top+.009],[pw,top+.009],[pw+.043,top-.031]],.018,.029);
          rib(ink,s,[[pw,top-.006],[pw+.041,top-.031],[pw-.026,bottom]],.01,.028);
          if(!topPipes&&!chrome&&!centerDark){
            const j=id==='gtr'?.69:tail-.289;
            rib(dark,s,[[0,j],[.426,j-.007],[.866,j+.022]],.008,.022);
            rib(dark,s,[[.434,j-.006],[.426,.478],[.371,.389],[.327,.371]],.008,.022);
          }
        }
        if(!topPipes&&!is('sp3','chi','fgt')&&height>plateY+.248){
          const h=height-(lightType==='bar'||id==='gtr'?.21:.131);
          for(let j=-1;j<2;j++){
            const k=j*.034-.015;
            band(silver,[k-.013,h-.028],[k+.011,h-.028],[k+.043,h+.026],[k+.018,h+.026],.038);
          }
        }
      }
      if(id==='f40'){
        for(const s of sides){
          const trapezoid=(M,l,r,y,h,d)=>band(M,[s*l,y],[s*r,y+.018],[s*(r+.005),y+h],[s*(l+.045),y+h-.018],d);
          trapezoid(dark,.499,.838,.295,.187,.018);
          trapezoid(black,.508,.828,.304,.17,.027);
          if(hero){
            for(let j=0;j<3;j++){
              const h=.336+j*.037;
              rib(dark,s,[[.52+j*.012,h],[.828,h+.019]],.013,.032);
            }
            bar(ruby,s*.645,.53,s*.167,.036,.031);bar(brakes,s*.663,.538,s*.134,.012,.039);
          }
          rib(ink,s,[[0,.608],[.324,.608],[.756,.608],[.904,.613]],.026,.032);
        }
      }
      if(is('gtr','gt3','rx7','718','van','sls','sclass')){
        for(const s of sides){
          const top=tail-.07;
          rib(dark,s,[[0,top],[.42,top],[.753,top+.019],[.866,top+.034]],.009,.022);
          if(id==='gtr'){
            rib(ruby,s,[[.505,y-.139],[.789,y-.111]],.035,.028);
            if(hero)rib(core,s,[[.545,y-.14],[.756,y-.121]],.007,.037);
          }
          if(id==='gt3'){
            rib(dark,s,[[0,y+.016],[.477,y+.019],[.854,y+.032]],.129,.023);
            rib(ink,s,[[0,y-.044],[.475,y-.041],[.842,y-.03]],.012,.027);
            band(black,[s*.509,.281],[s*.84,.219],[s*.865,.573],[s*.651,.543],.012);
            for(let k=0;k<3;k++)rib(dark,s,[[.599,.443+k*.03],[.851,.465+k*.03]],.014,.023);
          }
        }
      }
      for(const s of sides){
        const stripe=(M,a,b,c,d,e)=>band(M,...[a,b,c,d].map(([x,y])=>[x*s,y]),e);
        const lamp=(x,h,r,ry=r)=>{
          if(!hero){
            oval(dark,s*x,h,r*1.088,ry*1.088,.034);
            oval(brakes,s*x,h,r*.883,ry*.883,.042,.566);
            return;
          }
          // A stepped reflector cup, deep red bezel and segmented LED ring.
          const lens=(M,r0,r1,z0,z1,n=32,a=0,b=TAU)=>grid(M,n,1,(u,v)=>{
            const k=lerp(r0,r1,v),t=lerp(a,b,u);
            return B(s*x+r*cos(t)*k,h+ry*sin(t)*k,lerp(z0,z1,v));
          });
          lens(dark,1.105,1.057,.015,.049);
          lens(chrome?silver:ink,1.057,1.01,.049,.058);
          lens(ruby,1.009,.881,.058,.065);
          lens(brakes,.88,.65,.065,.067);
          lens(ruby,.65,.496,.067,.059);
          lens(ink,.496,.442,.059,.063);
          lens(glass,.442,0,.063,.068);
          lens(silver,.41,.378,.066,.067,11,.19*PI,.83*PI);
          const count=is('gtr','laf')?28:18;
          for(let j=0;j<count;j++)lens(core,.813,.736,.069,.069,2,j*TAU/count,(j+.79)*TAU/count);
          if(id==='f40'&&x<.6){
            lens(ruby,.457,.322,.068,.071);lens(core,.313,.166,.072,.073);lens(ruby,.155,0,.071,.075);
          }
        };
        const line=(path,thick=.045)=>{
          rib(dark,s,path,thick+.046,.031);rib(ruby,s,path,thick+.029,.035);
          rib(brakes,s,path,thick,.04);rib(core,s,path,thick*.213,.045);
          if(hero&&thick>.026){
            for(let j=0;j<path.length-1;j++){
              const a=path[j],b=path[j+1],n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.04);
              for(let i=1;i<n;i++){
                const [x,y]=mix(a,b,i/n);
                band(ruby,[s*x,y-thick*.51],[s*(x+.004),y-thick*.51],[s*(x+.007),y-thick*.18],[s*(x+.003),y-thick*.18],.045,1);
              }
            }
          }
        };
        let ty=y,tx=.702;
        switch(lightType){
          case 'twin':{
            const r=is('gtr','f40')?.103:.085;
            lamp(.751,y,r);lamp(.527,y,is('gtr','rx7')?r*.74:r);
            if(id==='gtr')rib(dark,s,[[.476,y-.162],[.798,y-.133]],.012,.034);
            break;
          }
          case 'pod':
            lamp(.693,y,id==='fgt'?.121:.103);
            if(id==='laf')line([[.442,y-.148],[.754,y-.134]],.023);break;
          case 'pair':lamp(.734,y,.129,.071);lamp(.507,y,.074,.059);break;
          case 'oval':lamp(.693,y,.15,.069);break;
          case 'eye':lamp(.718,y,.087);line([[.422,y+.002],[.66,y+.035]],.035);break;
          case 'tower':
            if(id==='db5'){
              tx=.811;
              for(let j=0;j<3;j++)lamp(.811,y+.04-j*.116,.049);
            }else{
              lamp(.724,y+.025,.065);lamp(.567,y+.031,.056);
              lamp(id==='huayra'?.589:.703,y-.115,.054);
            }break;
          case 'eyes':
            lamp(.658,y,.131,.113);lamp(.411,y-.056,.061);break;
          case 'block':case 'classic':
            stripe(chrome?silver:dark,[.371,y-.083],[.823,y-.086],[.838,y+.059],[.417,y+.074],.032);
            for(let i=0;i<3;i++){
              const x=.45+i*.121;
              bar(i===2?core:brakes,s*x,y-.051,s*.105,.087,.041);
            }break;
          case 'beam':
            line([[.001,y+.039],[.865,y+.039]],.042);ty+=.039;break;
          case 'bar':
            line([[0,y+.02],[.476,y+.023],[.852,y+.036]],.03);
            line([[.519,y-.02],[.821,y-.002]],.022);break;
          case 'vertical':
            tx=.806;ty-=.038;lamp(.806,ty,.063,.179);
            bar(brakes,s*.28,y-.013,.431*s,.017,.033);break;
          case 'loop':
            line([[.366,y+.01],[.8,y+.046],[.843,y-.313],[.638,y-.305],[.366,y+.01]],.029);break;
          case 'fork':
            line([[.309,y+.062],[.521,y-.015],[.863,y-.057]],.039);
            line([[.323,y-.133],[.514,y-.015]],.04);break;
          case 'trident':
            for(let i=0;i<3;i++){
              const x=.285+.181*i;
              line([[x,y+.05],[x+.076,y-.012],[x+.169,y-.002]],.03);
              line([[x+.075,y-.012],[x-.002,y-.061]],.026);
            }break;
          case 'stars':
            for(let i=0;i<3;i++)lamp(.48+.135*i,y-.017*i,.053);break;
          case 'dots':case 'pixel':{
            const cnt=lightType==='dots'?13:7;
            stripe(dark,[.367,y-.063],[.828,y-.069],[.852,y+.058],[.348,y+.062],.023);
            for(let i=0;i<cnt;i++){
              const w=.426/cnt;bar(brakes,s*(.391+i*w),y-.023,s*w*.741,.051,.035);
            }
            line([[.401,y+.012],[.812,y+.052]],.018);break;
          }
          case 'ribs':
            line([[.001,y+.044],[.845,y+.044]],.029);ty+=.044;break;
          case 'wave':
            line([[.256,y-.043],[.448,y+.023],[.813,y+.047],[.826,y-.063],[.587,y-.138]],id==='p1'?.035:.025);
            if(id==='750')line([[.05,y-.058],[.252,y-.043]],.026);break;
          case 'blade':
            line([[.272,y+.052],[.454,y-.032],[.558,y-.021],[.505,y+.053],[.272,y+.052]],.033);
            line([[.579,y+.05],[.677,y-.036],[.819,y-.018],[.831,y+.058],[.579,y+.05]],.033);break;
          case 'knife':
            line([[.341,y+.029],[.803,y+.052],[.763,y-.103],[.711,y-.043],[.479,y-.038],[.341,y+.029]],.034);break;
          case 'smile':
            line([[.221,y+.032],[.743,y-.082],[.841,y+.012],[.293,y+.032]],.032);
            if(sedan)for(let i=0;i<3;i++)rib(core,s,[[.56+.076*i,y-.012],[.611+.076*i,y+.002]],.015,.043);break;
          case 'capsule':
            line([[.357,y+.054],[.796,y+.038],[.818,y-.017],[.419,y-.035],[.357,y+.054]],.031);break;
          case 'arc':
            line([[0,y-.041],[.266,y-.035],[.485,y+.038],[.843,y+.046],[.781,y-.048]],.04);
            if(id==='nsx')line([[.426,y-.044],[.792,y-.044]],.025);
            break;
          default:
            line([[.297,y+.017],[.499,y-.049],[.815,y+.044]],.048);
            line([[.526,y-.07],[.82,y-.011]],.019);
        }
        const pt=B(s*tx,ty,.042);tails.push(new Vec(pt[0],pt[1],pt[2]*scale));
        if(!chrome&&!is('f40','miura','gt40')){
          stripe(dark,[.471,low+.019],[.852,low-.008],[.859,.405],[.636,.351],.018);
          if(hero)for(let j=0;j<3;j++)rib(black,s,[[.611,.255+j*.037],[.843,.282+j*.038]],.018,.032);
          if(!is('evija','sp3'))rib(brakes,s,[[.572,.339],[.791,.36]],.015,.041);
        }
      }
      const lipH=low-(chrome?.053:.063);
      bar(dark,-.898,lipH,1.796,chrome?.116:.186,.028);
      if(chrome)bar(silver,-.905,low+.067,1.81,.039,.034);
      else {
        for(const s of sides){
          if(hero){
            rib(ink,s,[[0,.285],[.48,.284],[.816,.236]],.024,.031);
            rib(dark,s,[[0,.311],[.481,.305],[.839,.252]],.02,.025);
            rib(ink,s,[[0,.088],[.41,.089],[.859,.107]],.029,.057);
            if(id==='gt3')rib(ruby,s,[[.501,.287],[.839,.312]],.021,.041);
          }
          for(const p of [.104,.243,.413,.837]){
            if(pipes==='center'&&p<.15||pipes==='quadc'&&p<.3||pipes==='triplet'&&p<.25)continue;
            const k=s*p;
            const blade=[[.085,1.887],[.057,2.321-.134*p],[.095,2.38-.136*p],[.222,2.32-.134*p],[.21,1.907]];
            solid(dark,blade.map(([y,z])=>[k,y,z]),blade.map(([y,z])=>[k+s*.018,y,z]));
          }
          bar(paint,s*.606,.093,.258*s,.022,.053);
        }
      }
      const pw=luxe?.263:.225,pz=luxe?2.312:2.289;
      block(dark,-pw-.016,plateY-.094,2.222,pw+.016,plateY+.094,pz);
      if(hero){
        const plate=new T.Mesh(new T.PlaneGeometry(pw*2,.152),plateMaterial('NB  '+String(index).padStart(2,'0')));
        plate.position.set(0,plateY,pz+.005);body.add(plate);
        for(const s of sides){
          block(dark,s*.102,plateY+.088,pz-.028,s*.188,plateY+.11,pz+.013);
          block(white,s*.119,plateY+.085,pz+.003,s*.171,plateY+.091,pz+.012);
          block(silver,s*pw,plateY-.081,pz+.001,s*(pw+.004),plateY+.083,pz+.003);
        }
      }else {
        for(let j=0;j<5;j++)block(silver,-.144+.064*j,plateY-.033,pz+.003,-.113+.064*j,plateY+.032,pz+.005);
      }
      function pipe(x,y,w,h=w,k=hero?28:9){
        const zz=2.369-.131*x*x;
        const ring=(M,r1,r2,t,u)=>grid(M,k,1,(f,v)=>{
          const r=lerp(r1,r2,v);return [x*W+w*cos(f*TAU)*r,y+h*sin(f*TAU)*r,lerp(t,u,v)];
        });
        ring(dark,1.12,1.07,2.052,zz-.044);
        if(hero){
          ring(silver,1.07,1.026,zz-.044,zz-.024);
          ring(dark,1.026,1.019,zz-.024,zz-.011);
          ring(silver,1.019,.99,zz-.011,zz-.002);
          ring(silver,.99,.888,zz-.002,zz+.001);
          ring(dark,.888,.81,zz+.001,zz-.018);
          ring(silver,.81,.803,zz-.018,zz-.023);
          ring(ink,.803,.8,zz-.023,zz-.04);ring(ink,.8,0,zz-.04,zz-.04);
        }else{
          ring(silver,1.07,.861,zz-.044,zz);ring(ink,.861,0,zz,zz);
        }
      }
      function port(x,y){exhausts.push(new Vec(x*W,y,(2.389-.131*x*x)*scale))}
      const sy=tail-.216;
      for(const s of sides){
        switch(pipes){
          case 'quad':
            for(const x of [.586,.757])pipe(x*s,.205,.078);
            port(.672*s,.205);break;
          case 'center':pipe(s*.104,.183,.094);port(s*.087,.188);break;
          case 'quadc':
            for(const x of [.082,.246])pipe(s*x,.176,.074);
            port(s*.166,.174);break;
          case 'cluster':
            if(s<0){oval(dark,0,sy,.209,.209,.029);oval(black,0,sy,.188,.188,.034)}
            for(const y of [-.078,.078])pipe(.078*s,sy+y,.068);
            port(.078*s,sy);break;
          case 'central':if(s<0){pipe(0,sy,.132);port(0,sy)}break;
          case 'highpair':pipe(s*.316,sy,.092);port(s*.316,sy);break;
          case 'high':if(s<0){pipe(0,sy,.164,.072,8);port(0,sy)}break;
          case 'hextop':pipe(s*.126,sy+.069,.121,.103,6);port(s*.126,sy+.069);break;
          case 'box':if(s<0){pipe(0,.191,.209,.1,6);port(0,.191)}break;
          case 'boxpair':pipe(s*.682,.218,.161,.058,8);port(.682*s,.218);break;
          case 'oval':pipe(s*.68,.215,.157,.081);port(.68*s,.215);break;
          case 'top':pipe(s*.144,tail-.081,.089);port(s*.144,tail-.081);break;
          case 'offset':if(s>0){for(const x of [.604,.77])pipe(x,.215,.078);port(.689,.215)}break;
          case 'triplet':if(s<0)pipe(0,.174,.051);pipe(s*.143,.185,.082);port(s*.136,.185);break;
          case 'triple':
            if(s<0)pipe(0,.126,.063);
            pipe(s*.081,.235,.071);port(s*.081,.218);break;
          case 'ev':
            rib(white,s,[[.55,.198],[.786,.215]],.014,.048);
            port(s*.675,.212);break;
          default:pipe(s*.688,.201,.095);port(.688*s,.201);
        }
      }
    }

    // Rear aero has distinct support, endplate, height, chord and curvature.
    if(spoiler!=='none'&&spoiler!=='chrome'){
      const [span,lift,chord,post]=({
        gate:[.881,.289,.289,.828],boomerang:[.954,.308,.372,.505],
        sky:[.994,.405,.315,.488],fin:[.991,.272,.302,.381],gt:[1,.273,.302,.443],
        blade:[.81,.133,.25,.46],bridge:[.853,.176,.247,.698],
        fins:[.776,.066,.239,.469],lip:[.797,.054,.128,.669],duck:[.821,.091,.222,.694]
      })[spoiler];
      const accent=['gate','bridge','duck','boomerang','fins'].includes(spoiler)?paint:dark;
      const tall=['sky','fin','gt'].includes(spoiler);
      const aero=(f,t,h)=>{
        const u=2*f-1, swing=spoiler==='boomerang'?.348*abs(u):-.145*u*u;
        return [u*span,tail+lift+.038*t*t+.032*u*u+h,2.036+chord*t+swing-(spoiler==='boomerang'?.346:0)];
      };
      for(const s of sides){
        const dz=spoiler==='boomerang'?-.247:0;
        const support=tall?
          [[tail-.052,1.917],[tail-.044,2.08],[tail+.114,2.09],[tail+lift-.031,2.26],[tail+lift+.047,2.201],[tail+lift+.044,2.055],[tail+lift-.055,2.095],[tail+.121,1.891]]:
          [[tail-.053,1.889+dz],[tail-.043,2.171+dz],[tail+lift+.054,2.204+dz],[tail+lift+.034,1.996+dz]];
        const thick=spoiler==='gate'?.069:.029;
        solid(accent,support.map(([y,z])=>[s*post,y,z]),support.map(([y,z])=>[s*(post+thick),y,z]));
        if(tall){
          const plate=[[tail+lift-.074,1.881],[tail+lift-.093,2.219],[tail+lift+.126,2.241],[tail+lift+.064,1.921]];
          solid(dark,plate.map(([y,z])=>[s*(span-.017),y,z]),plate.map(([y,z])=>[s*span,y,z]));
        }
      }
      for(const h of [0,.038])grid(accent,24,5,(u,v)=>aero(u,v,h));
      for(const k of [0,1]){
        grid(accent,24,1,(u,v)=>aero(u,k,v*.038));
        grid(accent,5,1,(u,v)=>aero(k,u,v*.038));
      }
      if(spoiler==='fin'||style==='rocket'){
        const shark=[[H-.055,topEnd-.13],[H+.071,topEnd+.036],[tail+lift+.012,2.18],[tail-.078,2.119],[tail-.045,backEnd]];
        solid(dark,shark.map(([y,z])=>[-.017,y,z]),shark.map(([y,z])=>[.017,y,z]));
      }
      if(spoiler==='sky'){
        for(const h of [.126,.14])grid(dark,24,3,(u,v)=>aero(u,.16+.73*v,h));
        for(const s of sides){
          const edge=[[tail+lift+.013,1.91],[tail+lift+.024,2.211],[tail+lift+.177,2.202],[tail+lift+.166,1.969]];
          solid(dark,edge.map(([y,z])=>[s*(span-.026),y,z]),edge.map(([y,z])=>[s*(span-.003),y,z]));
          block(dark,s*(post-.018),tail+lift,2.098,s*(post+.013),tail+lift+.158,2.18);
          if(hero)for(let j=0;j<3;j++)block(silver,s*(span-.041),tail+lift+.043+j*.032,2.199,s*(span-.029),tail+lift+.058+j*.032,2.226);
        }
      }
      if(hero)grid(accent,32,1,(u,v)=>aero(u,.983+.021*v,.04+.012*v));
    }
    mesh();

    // Form continuous chamfers on all stamped, grille and lens surfaces
    // together. This keeps the seams flush as body proportions change.
    const rollCorner=(x,y,z)=>{
      const f=clamp((abs(z)-1.78)/.47),v=clamp((.445-y)/.378);
      const bottom=clamp((abs(x)/W-.405)/.532);
      const rounding=(rounded?.235:chrome?.184:wedge?.08:.128);
      const bevel=f*f*bottom*bottom;
      return [x*(1-bevel*(rounded?.069:.034)),y+bottom*bottom*v*v*f*.111,
        z-Math.sign(z)*f*(v*v*(chrome?.09:.055)+bevel*rounding)];
    };
    for(const part of body.children){
      if(part.material.name==='Registration')continue;
      const g=part.geometry,attr=g.attributes.position;
      for(let j=0;j<attr.count;j++)attr.setXYZ(j,...rollCorner(attr.getX(j),attr.getY(j),attr.getZ(j)));
      g.computeVertexNormals();
    }
    for(const p of [...heads,...tails,...exhausts]){
      const [x,y,z]=rollCorner(p.x,p.y,p.z/scale);
      p.set(x,y,z*scale);
    }
    const wheels=rollingStock(car,hero,radius,axle.map(a=>a*scale),z=>ww(z/scale)-.134,spokes,index,classic,luxe,chrome,id);
    Object.assign(car.userData,{paint,brakes,wheels,heads,tails,exhausts,isElectric:info.voice==='EV',
      rearAxle:aft*scale,rearTrack:ww(aft)-.136,radius,modelIndex:index});
    return car;
  }

})(window.THREE);
