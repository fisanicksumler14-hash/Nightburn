// NIGHTBURN | tyre spray, road marks, exhaust plumes and speed streaks.
(function (T) {
  'use strict';
  const {sin,cos,min,max,random:rnd}=Math;
  const sat=x=>min(1,max(0,x));
  const fallback=[{x:-.699,y:.231,z:2.326},{x:.699,y:.231,z:2.326}];
  const header='varying vec2 tex; varying vec4 ink;\n';
  const draw={
    skid: `float x=tex.y;
       float shoulder=smoothstep(0.,.14,min(x,1.-x));
       float grooves=1.-.35*smoothstep(.64,.95,cos(25.133*x));
       gl_FragColor=vec4(ink.rgb, ink.a*shoulder*grooves);`,
    mist: `gl_FragColor=vec4(ink.rgb, ink.a*texture2D(noiseMap,tex).r);`,
    light: `vec2 p=tex*2.-1.;
       float d=dot(p,p), h=max(0.,1.-d), c=max(0.,1.-6.*d);
       gl_FragColor=vec4(ink.rgb, ink.a*(.23*h*h+.77*c*c));`,
    streak: `vec2 p=tex*2.-1.;
       float s=max(0.,1.-abs(p.y));
       gl_FragColor=vec4(ink.rgb, ink.a*(1.-p.x*p.x)*s*s);`
  };

  // World quads share one dynamic buffer per blend mode. Only the active prefix is drawn.
  class Batch{
    constructor(parent,kind,count,order,noise){
      const screen=kind==='streak', additive=screen||kind==='light';
      const geo=new T.BufferGeometry(),idx=new Uint16Array(count*6);
      this.data=new Float32Array(count*4*9);
      this.buf=new T.InterleavedBuffer(this.data,9).setUsage(T.DynamicDrawUsage);
      for(let i=0,n=0;i<count;i++,n+=4)idx.set([n,n+1,n+2,n,n+2,n+3],6*i);
      geo.setIndex(new T.BufferAttribute(idx,1));
      geo.setAttribute('position',new T.InterleavedBufferAttribute(this.buf,3,0));
      geo.setAttribute('uv',new T.InterleavedBufferAttribute(this.buf,2,3));
      geo.setAttribute('tint',new T.InterleavedBufferAttribute(this.buf,4,5));
      const mat=new T.ShaderMaterial({
        transparent:true,depthWrite:false,depthTest:!screen,side:T.DoubleSide,
        toneMapped:false,blending:additive?T.AdditiveBlending:T.NormalBlending,
        uniforms:noise?{noiseMap:{value:noise}}:{},
        vertexShader:header+'attribute vec4 tint; void main(){ tex=uv; ink=tint; gl_Position='+
          (screen?'':'projectionMatrix*modelViewMatrix*')+'vec4(position,1.); }',
        fragmentShader:header+(noise?'uniform sampler2D noiseMap;':'')+
          'void main(){'+draw[kind]+'\n#include <colorspace_fragment>\n}'
      });
      mat.forceSinglePass=true;
      this.mesh=new T.Mesh(geo,mat);
      this.mesh.name='FX / '+kind;
      this.mesh.frustumCulled=false;
      this.mesh.renderOrder=order;
      parent.add(this.mesh);
      this.n=0;
      this.flush();
    }
    // Segments have independently oriented endpoints for connected tyre tracks.
    quad(x,y,z,dx,dy,dz,X,Y,Z,DX,DY,DZ,r,g,b,a,A=a){
      const buf=this.data;
      if(this.n>=buf.length)return;
      let j=this.n;
      for(let k=0;k<4;k++){
        const s=k===0||k===3?-1:1, end=k>1;
        buf[j++]=end?X+s*DX:x+s*dx;
        buf[j++]=end?Y+s*DY:y+s*dy;
        buf[j++]=end?Z+s*DZ:z+s*dz;
        buf[j++]=end?1:0;
        buf[j++]=(s+1)*.5;
        buf[j++]=r; buf[j++]=g; buf[j++]=b; buf[j++]=end?A:a;
      }
      this.n=j;
    }
    span(x,y,z,X,Y,Z,dx,dy,dz,r,g,b,a){
      this.quad(x,y,z,dx,dy,dz,X,Y,Z,dx,dy,dz,r,g,b,a);
    }
    bill(m,x,y,z,w,h,rot,r,g,b,a){
      const c=cos(rot),s=sin(rot);
      const u=w*(m[0]*c+m[4]*s),v=w*(m[1]*c+m[5]*s),q=w*(m[2]*c+m[6]*s);
      this.span(x-u,y-v,z-q,x+u,y+v,z+q,h*(m[4]*c-m[0]*s),
        h*(m[5]*c-m[1]*s),h*(m[6]*c-m[2]*s),r,g,b,a);
    }
    flush(){
      this.mesh.visible=this.n>0;
      this.mesh.geometry.setDrawRange(0,this.n/6);
      if(this.n)this.buf.needsUpdate=true;
      this.n=0;
    }
  }

  // A single, soft fractal sprite rotated and stretched at each emission.
  function plume(){
    const n=128,texels=new Uint8Array(n*n*4),field=new Float32Array(n*n);
    for(let k=4;k<=64;k*=2){
      const noise=Float32Array.from({length:(k+1)**2},rnd);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const u=x*k/n,v=y*k/n,i=(u|0)+(v|0)*(k+1),a=u%1,b=v%1;
        field[x+n*y]+=((noise[i]*(1-a)+noise[i+1]*a)*(1-b)+
          (noise[i+k+1]*(1-a)+noise[i+k+2]*a)*b)*Math.sqrt(4/k);
      }
    }
    for(let i=0;i<n*n;i++){
      const x=(i%n+.5)/n*2-1,y=((i/n|0)+.5)/n*2-1;
      texels[i*4]=255*sat((field[i]-.48)*1.28)*sat(1-x*x-y*y)**2;
    }
    const t=new T.DataTexture(texels,n,n);
    t.magFilter=t.minFilter=T.LinearFilter;
    t.needsUpdate=true;
    return t;
  }

  window.RaceFX=class RaceFX{
    constructor(scene,camera){
      this.camera=camera;
      this.group=new T.Group();
      this.group.name='Race effects';
      scene.add(this.group);
      this.skid=new Batch(this.group,'skid',384,3);
      this.mist=new Batch(this.group,'mist',144,8,plume());
      this.light=new Batch(this.group,'light',256,9);
      this.streak=new Batch(this.group,'streak',68,70);
      this.batches=[this.skid,this.mist,this.light,this.streak];
      this.rays=Array.from({length:68},(_,i)=>{
        const a=(rnd()-.5)*2.54,x=cos(a)*(i%2?1:-1),y=sin(a);
        const scale=1/max(Math.abs(x),Math.abs(y));
        return {x:x*scale,y:y*scale,p:rnd(),v:1.7+rnd()*1.8,
          len:.11+.32*rnd(),w:.0013+.003*rnd(),alpha:.12+rnd()*.49};
      });
      this.reset();
    }
    get visible(){return this.group.visible}
    set visible(v){this.group.visible=!!v}
    reset(){
      this.smoke=[]; this.sparks=[]; this.tracks=[]; this.contacts=[];
      this.t=this.flow=this.charge=this.pop=this.cooldown=0;
      this.lastX=this.lastZ=NaN;
      for(const b of this.batches)b.flush();
    }
    update(dt,car,{wetness=1,speed=0,drift=0,boost=false,hit=0,gas=false,shift=false}={}){
      if(!this.visible)return;
      dt=min(.1,max(dt,0)); drift=sat(drift);
      car.updateWorldMatrix(true,false);
      this.camera.updateWorldMatrix(true,false);
      const m=car.matrixWorld.elements,c=this.camera.matrixWorld.elements;
      const x=m[12],z=m[14],v=speed/3.6;
      if((x-this.lastX)**2+(z-this.lastZ)**2>24**2)this.reset();
      const moving=dt>0&&Number.isFinite(this.lastX);
      const vx=moving?(x-this.lastX)/dt:-m[8]*v,vz=moving?(z-this.lastZ)/dt:-m[10]*v;
      this.lastX=x;this.lastZ=z;
      this.t+=dt;
      this.charge+=((boost?1:0)-this.charge)*(1-Math.exp(-dt*(boost?21:8)));
      this.pop=shift&&!boost?.14:max(0,this.pop-dt);
      this.cooldown-=dt;
      const wet=sat((v-5)/49)*wetness,slide=drift*sat((v-5)/10);
      this.flow+=dt*(wet*39+slide*52);
      const emit=Math.floor(this.flow);this.flow-=emit;
      const mark=sat((slide-.085)*1.5);

      for(let i=0;i<2;i++){
        const side=i?1:-1;
        const axle=car.userData.rearAxle||1.426,half=car.userData.rearTrack||.866;
        const tx=x+m[0]*half*side+m[8]*axle,tz=z+m[2]*half*side+m[10]*axle;
        const prev=this.contacts[i];
        if(mark>.001){
          if(!prev||(prev.x-tx)**2+(prev.z-tz)**2>.055){
            const here={x:tx,z:tz,dx:m[0]*.149,dz:m[2]*.149,a:mark*.59,t:this.t};
            if(prev)this.tracks.push({a:prev,b:here});
            this.contacts[i]=here;
          }
        }else this.contacts[i]=null;
        for(let j=0;j<emit;j++){
          const age=dt*(j+rnd())/emit;
          const wake=(.62+.18*rnd())*(1-slide*.19);
          const sideV=side*(.45+rnd()*2.7+slide*1.65);
          const back=1.4+rnd()*2;
          this.smoke.push({
            x:tx-vx*age+m[8]*.21,z:tz-vz*age+m[10]*.21,y:.045,
            vx:vx*wake+m[0]*sideV+back*m[8],vz:vz*wake+m[2]*sideV+back*m[10],
            vy:.55+rnd()*(1.2+slide*2),a:age-dt,life:.24+.13*rnd()+slide*.34,
            scale:.65+rnd()*.65,angle:rnd()*6.28,spin:(rnd()-.5)*6,
            heat:this.charge,slide,wet,side
          });
        }
      }
      while(this.tracks.length>384||(this.tracks.length&&this.t-this.tracks[0].b.t>2.25))
        this.tracks.shift();
      for(const {a,b} of this.tracks){
        const fade=sat((2.25-this.t+b.t)*1.2);
        // V traverses the tyre tread.
        this.skid.quad(a.x,.013,a.z,a.dx,0,a.dz,b.x,.013,b.z,b.dx,0,b.dz,
          .002,.003,.006,a.a*fade,b.a*fade);
      }
      for(let j=this.smoke.length-1;j>=0;j--){
        const p=this.smoke[j],u=(p.a+=dt)/p.life;
        if(u>=1){this.smoke.splice(j,1);continue}
        const step=min(p.a,dt);
        p.x+=p.vx*step;p.z+=p.vz*step;p.y+=p.vy*step;
        const w=p.scale*(.21+Math.sqrt(u)*(.98+.86*p.slide));
        const alpha=(.055*p.wet+.24*p.slide)*(1-u)**2;
        const tint=sat(1-u*4)*(1-p.heat);
        this.mist.bill(c,p.x,p.y,p.z,w,w*(.54+.30*p.slide),p.angle+p.spin*p.a,
          .48+.46*tint,.59-.34*tint,.77-.31*tint+.2*p.heat,alpha);
      }
      this.impact(hit,dt,m,c,vx,vz,v);
      this.exhaust(m,c,car.userData.exhausts||fallback,gas,boost);
      this.surge();
      for(const b of this.batches)b.flush();
    }
    impact(hit,dt,m,c,vx,vz,v){
      if(hit&&this.cooldown<=0){
        this.cooldown=.09;
        const s=Math.sign(hit);
        for(let i=0;i<18+min(26,v*.42);i++){
          const x=s*1.04,z=rnd()*2.6-1.1;
          const lateral=-s*rnd()*6.7,back=3+rnd()*8,carry=.32+rnd()*.53;
          this.sparks.push({x:m[12]+m[0]*x+m[8]*z,y:.12+rnd()*.39,z:m[14]+m[2]*x+m[10]*z,
            vx:vx*carry+m[0]*lateral+m[8]*back,vy:rnd()*5.2-1.6,vz:vz*carry+m[2]*lateral+m[10]*back,
            life:.15+rnd()*.33,t:0,w:.014+rnd()*.034,shutter:.008+.036*rnd()});
        }
      }
      for(let i=this.sparks.length-1;i>=0;i--){
        const p=this.sparks[i],u=p.t/p.life;
        if(u>=1){this.sparks.splice(i,1);continue}
        p.t+=dt;
        p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=18*dt;
        if(p.y<.018){p.y=.018;p.vy=Math.abs(p.vy)*.54}
        const a=(vx-p.vx)*p.shutter,b=-p.vy*p.shutter,d=(vz-p.vz)*p.shutter;
        const X=c[9]*d-c[10]*b,Y=c[10]*a-c[8]*d,Z=c[8]*b-c[9]*a;
        const w=p.w/max(.001,Math.hypot(X,Y,Z));
        this.light.span(p.x,p.y,p.z,p.x+a,p.y+b,p.z+d,w*X,w*Y,w*Z,
          1,.11+.55*(1-u)**3,.01+.11*(1-u)**4,1.9*(1-u));
      }
    }
    exhaust(m,c,outlets,gas,boost){
      const n=this.charge,fire=this.pop/.14,blue=boost||n>.09;
      const power=blue?n:fire*(gas?1:.78);
      if(power<.018)return;
      const t=this.t;
      for(const p of outlets){
        const X=m[12]+p.x*m[0]+p.y*m[4]+p.z*m[8];
        const Y=m[13]+p.x*m[1]+p.y*m[5]+p.z*m[9];
        const Z=m[14]+p.x*m[2]+p.y*m[6]+p.z*m[10];
        const reach=(blue?1.28:.76)*power;
        const width=.47+.24*power;
        this.light.span(X-.35*m[8],.019,Z-.35*m[10],X+(reach+1.4)*m[8],.019,Z+(reach+1.4)*m[10],
          width*m[0],0,width*m[2],blue?.02:1,blue?.20:.12,blue?1:.008,power*.57);
        this.light.bill(c,X,Y,Z,.55,.31,0,blue?.075:1,.16,blue?1:.013,.55*power);
        for(let i=-1;i<=1;i+=2){
          const phase=t*87+p.x*8+1.8*i;
          const len=reach*(.92+.11*sin(phase)+.06*sin(phase*1.7));
          for(let j=0;j<19;j++){
            const u=j/19,l=.026+u*len,k=.085*i+.021*u*sin(phase-u*8);
            const x=X+k*m[0]+l*m[8],z=Z+k*m[2]+l*m[10],y=Y+.023*u*sin(phase-u*12);
            const size=(.138+.132*u)*(1-u**3)*(.94+.1*cos(phase-u*16));
            const hot=(1-u)**2;
            this.light.bill(c,x,y,z,size,size*1.14,0,
              blue?.045+.7*hot+.28*u**2:1,blue?.018+.88*hot:.014+.59*hot,blue?1:.002+.18*hot**3,
              (.53+.08*sin(phase-u*27))*power*(1-u*.56));
          }
        }
      }
    }
    surge(){
      if(this.charge<.015)return;
      for(const ray of this.rays){
        const t=(ray.p+ray.v*this.t)%1;
        const start=.46+.65*t*t, end=start+ray.len*(.25+.75*t)*this.charge;
        const a=this.charge*ray.alpha*sin(t*Math.PI);
        this.streak.span(ray.x*start,.035+ray.y*start,0,ray.x*end,.035+ray.y*end,0,
          -ray.y*ray.w,ray.x*ray.w,0,.29+.56*t,.6,1,a);
      }
    }
    dispose(){
      this.group.removeFromParent();
      for(const {mesh} of this.batches){
        mesh.geometry.dispose();
        if(mesh.material.uniforms.noiseMap)mesh.material.uniforms.noiseMap.value.dispose();
        mesh.material.dispose();
      }
    }
  };
})(window.THREE);
