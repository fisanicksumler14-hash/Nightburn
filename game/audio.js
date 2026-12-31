// NIGHTBURN · World Tour. Original synth soundtrack and engine timbres.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
  const ratio = n => 2 ** (n / 12);
  const step = 60 / 132 / 4;
  const notes = [
    [29,48,53,56,60,67], [25,44,48,53,60,65],
    [32,48,51,56,60,67], [27,46,51,55,58,65],
    [22,46,49,53,56,65], [24,43,48,52,55,64]
  ];
  const progression = [
    0,0,1,1,2,2,3,3, 0,0,1,1,4,1,3,5,
    1,1,3,3,0,0,2,2, 1,1,3,3,4,1,3,5
  ];
  const motifs = [
    [72,0,0,68,0,65,0,0,67,0,68,0,0,72,0,0],
    [0,0,75,0,72,0,0,68,0,0,67,0,65,0,0,0],
    [0,0,72,0,0,68,0,65,0,72,0,0,77,0,75,0],
    [70,0,0,67,0,63,0,0,65,0,0,67,0,0,70,0]
  ];

  class RaceAudio {
    constructor() {
      this.muted = false;
      this.music = true;
      this.paused = false;
      this.playing = false;
      this.last = Object.create(null);
      this.tick = 0;
    }

    start() {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      if (!this.ctx) {
        this.ctx = new Context({latencyHint:'interactive'});
        const c = this.ctx;
        const limit = c.createDynamicsCompressor();
        limit.threshold.value = -11;
        limit.knee.value = 8;
        limit.ratio.value = 8;
        limit.attack.value = 0.003;
        limit.release.value = 0.15;
        limit.connect(c.destination);
        this.out = this.gain(0, limit);
        this.fx = this.gain(0.8, this.out);
        this.band = this.gain(0, this.out);
        this.car = this.gain(0, this.out);
        this.keys = this.gain(1, this.band);
        this.echo = c.createDelay(1);
        this.echo.delayTime.value = 3 * step;
        this.keys.connect(this.echo);
        const tape = this.filter(this.echo, 'lowpass', 3600, 0.5);
        tape.connect(this.gain(0.30, this.echo));
        tape.connect(this.gain(0.28, this.band));
        this.makeSamples();
        this.makeMotor();
        this.next = c.currentTime + 0.02;
        this.levels();
        this.sequence();
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    }

    gain(level, dest) {
      const g = this.ctx.createGain();
      g.gain.value = level;
      if (dest) g.connect(dest);
      return g;
    }

    filter(src, type, freq, q) {
      const b = this.ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = freq;
      b.Q.value = q;
      src.connect(b);
      return b;
    }

    makeSamples() {
      let seed = 711;
      const white = () => (seed = Math.imul(seed, 16807) | 0) / 2147483648;
      const sample = (sec, fn, channels = 1) => {
        const out = this.ctx.createBuffer(channels, Math.ceil(24000 * sec), 24000);
        for (let k = 0; k < channels; k++) {
          const data = out.getChannelData(k);
          for (let i = 0; i < data.length; i++) data[i] = fn(i / 24000);
        }
        return out;
      };
      const e = Math.exp, sin = Math.sin;
      let prev = 0, low = 0;
      const highNoise = () => {
        const x = white();
        const y = x - prev;
        prev = x;
        return y * 0.55;
      };
      this.samples = {
        air: sample(2.13, white, 2),
        kick: sample(0.39, t => {
          const body = sin(tau * (47*t + 2.34*(1-e(-69*t)) + 0.11*(1-e(-800*t))));
          return Math.tanh(2.2 * body * e(-12*t) + 0.35 * white() * e(-480*t)) * clamp((0.39-t)*25);
        }),
        snare: sample(0.35, t => {
          const snap = e(-62*t) + (t>0.011? e(-78*(t-0.011)):0) + (t>0.023? e(-22*(t-0.023)):0);
          return 0.75 * sin(tau * (173*t + 1.6*(1-e(-96*t)))) * e(-34*t)
            + (0.6*highNoise()+0.22*white()) * snap;
        }),
        hat: sample(0.21, t => (highNoise() + 0.16*sin(33700*t)*sin(8200*t)) * e(-28*t)),
        slam: sample(0.53, t => {
          low = low * 0.82 + white()*0.18;
          return Math.tanh(3 * low + highNoise()*0.32 + sin(tau*(38*t+1.8*(1-e(-45*t))))) * e(-10*t);
        })
      };
      this.bass = this.wave([0,1,0.58,0.32,0.16,0.2,0.11,0.06,0.12,0.1,0.04,0.09,0.08,0.04,0.05,0.03]);
      this.pad = this.wave([0,1,0.38,0.25,0.20,0.13,0.08,0.09,0.09,0.06,0.045,0.04]);
      this.pluck = this.wave([0,1,0.20,0.27,0.08,0.09,0.025,0.025]);
    }

    wave(parts) {
      return this.ctx.createPeriodicWave(new Float32Array(parts.length), Float32Array.from(parts));
    }

    sample(name, t, volume, rate = 1, bus = this.band) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.samples[name];
      s.playbackRate.value = rate;
      s.connect(this.gain(volume, bus));
      s.start(t);
    }

    tone(bus, t, type, hz, endHz, volume, duration, attack = 0.005, hold = 0, pan = 0) {
      const osc = this.ctx.createOscillator();
      if (typeof type === 'string') osc.type = type;
      else osc.setPeriodicWave(type);
      osc.frequency.setValueAtTime(hz,t);
      if (endHz !== hz) osc.frequency.exponentialRampToValueAtTime(endHz, t+Math.min(0.15, duration));
      const amp = this.gain(0);
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(volume, t+attack);
      if (hold) amp.gain.setValueAtTime(volume * 0.82, t+attack+hold);
      amp.gain.exponentialRampToValueAtTime(0.00005, t+duration);
      osc.connect(amp);
      if (pan && this.ctx.createStereoPanner) {
        const pos = this.ctx.createStereoPanner();
        pos.pan.value = pan;
        amp.connect(pos);
        pos.connect(bus);
      } else amp.connect(bus);
      osc.start(t);
      osc.stop(t+duration);
    }

    sweep(bus, t, f1, f2, volume, duration, rise = 0.025, q = 1.3) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.samples.air;
      const bp = this.filter(n, 'bandpass', f1, q);
      bp.frequency.setValueAtTime(f1, t);
      bp.frequency.exponentialRampToValueAtTime(f2, t+duration);
      const amp = this.gain(0, bus);
      amp.gain.setValueAtTime(0,t);
      amp.gain.linearRampToValueAtTime(volume, t+rise);
      amp.gain.exponentialRampToValueAtTime(0.0001, t+duration);
      bp.connect(amp);
      n.start(t);
      n.stop(t+duration);
    }

    // 32 bars of F minor. The final eight bring the hook back over a double-time bass.
    sequence() {
      if (!this.music || this.muted || this.paused) return;
      const now = this.ctx.currentTime;
      if (this.next < now) this.next = now + 0.01;
      while (this.next < now + 0.24) {
        const t = this.next, i = this.tick % 16, bar = this.tick >> 4;
        const chord = notes[progression[bar]];
        const cutoff = (bar % 8 === 7 && i >= 12);
        const bridge = bar >= 16 && bar < 20;
        const hz = n => 440*ratio(n-69);
        const motif = (bar % 4 === 3) ? 3 : (bar % 2 === 1 ? 1 : (bar >> 1) % 2 === 1 ? 2 : 0);
        if (!bridge && !cutoff && i % 4 === 0) this.sample('kick', t, 0.48);
        if (!bridge && (i===4 || i===12)) this.sample('snare', t, 0.41);
        if (i%4===2 || (!bridge && bar>=4 && i%2===1))
          this.sample('hat',t+(i%2)*0.008,i%4===2 ? 0.14 : 0.068, i%4===2 ? 0.91 : 1.55);
        if (cutoff) {
          this.sample('snare',t,0.09 + (i-12)*0.045,1+(i-12)*0.08);
          if (bar%16===15) this.sample('snare',t+step*0.5,0.09,1.3);
        }
        if (bar%8===0 && !i) this.sweep(this.band,t,6300,1200,0.17,1.76,0.01,0.65);
        if (bar%8===7 && !i) this.sweep(this.band,t,360,7300,0.12,step*16,step*15.6,0.88);
        if (!i) {
          for (let k=1;k<5;k++) {
            const freq = hz(chord[k]);
            for (const side of [-1,1]) {
              const f = freq * (1+side*0.004);
              this.tone(this.keys,t,this.pad,f,f,bridge?0.048:0.031,step*19,0.19,step*10,side*0.75);
            }
          }
        }
        if (!bridge && !cutoff && i%4 && (i%4!==3 || bar>=8)) {
          const octave = i===7 || i===13 || (i%4===3 && bar >=24);
          const freq = hz(chord[0] + (octave ? 12 : 0));
          const len = (bar<8 && i%4===2) ? 0.22 : 0.135;
          this.tone(this.band,t,this.bass,freq,freq,i%4===2?0.25:0.17,len,0.004,len-0.05);
        }
        if (i%2===0) {
          const f = hz(chord[[1,3,2,4,1,3,5,4][i/2]] + 12);
          this.tone(this.keys,t,this.pluck,f,f,bridge?0.057:0.033,0.31,0.009,0,(i%4?0.45:-0.45));
        }
        if ((bar>=4 && bar<16) || bar>=20) {
          const lead = motifs[motif][i];
          if (lead) {
            const f = hz(lead);
            this.tone(this.keys,t,this.pluck,f*0.982,f,0.107,0.62,0.014,0.088);
            this.tone(this.keys,t,this.pad,f*0.501,f*0.501,0.052,0.55,0.023,0.093,0.21);
          }
        }
        this.tick = (this.tick+1) % 512;
        this.next += step;
      }
    }

    makeMotor() {
      const c = this.ctx;
      const air = c.createBufferSource();
      air.buffer = this.samples.air;
      air.loop = true;
      air.start();
      const layer = (type,f,q) => {
        const filter = this.filter(air,type,f,q);
        const gain = this.gain(0, this.car);
        filter.connect(gain);
        return {freq:filter.frequency,level:gain.gain};
      };
      this.wind = layer('lowpass',600,0.63);
      this.rain = layer('bandpass',3300,0.5);
      this.intake = layer('bandpass',480,0.85);
      this.tires = layer('bandpass',1400,3);
      this.jet = layer('highpass',1600,0.6);
      const jitter = this.filter(air,'lowpass',39,0.6);
      const motor = (type, wobble) => {
        const o = c.createOscillator();
        if (typeof type === 'string') o.type=type;
        else o.setPeriodicWave(type);
        const a = this.gain(0,this.car);
        o.connect(a);
        const mod = this.gain(wobble);
        jitter.connect(mod);
        mod.connect(o.detune);
        o.start();
        return {freq:o.frequency,level:a.gain};
      };
      // A two-revolution cycle with six uneven exhaust pulses and intake harmonics.
      this.motor = motor(this.wave([0,0.05,0.48,0.21,0.33,0.20,1,0.16,0.23,0.26,0.13,0.04,0.64,
        0.06,0.08,0,0.07,0.05,0.33,0,0.05,0.1,0,0,0.21,0,0.08,0,0,0,0.11,0,0,0,0,0,0.08]), 410);
      this.exhaust = motor(this.wave([0,0.5,0.72,1,0.25,0.08,0.35,0.14,0.1,0.24,0,0.09,0.10]), 720);
      this.whine = motor('sine',190);
      this.skid = motor('triangle',1900);
      this.harmonic=motor('triangle',82);
      this.hiss=motor('sine',44);
    }

    levels() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.out.gain.setTargetAtTime(this.muted || this.paused ? 0 : 0.97,now,0.015);
      this.band.gain.setTargetAtTime(this.music ? (this.playing ? 0.52 : 0.68) : 0,now,0.06);
      this.car.gain.setTargetAtTime(this.playing ? 0.87 : 0,now,0.045);
    }

    setMuted(on) { this.muted = !!on; this.levels(); }
    setMusic(on) { this.music = !!on; this.levels(); }

    update(dt, {storm=0, speed=0, rpm=0, drift=0, boost=false, gas=false, playing=false, paused=false, voice='V8'} = {}) {
      if (this.paused !== paused || this.playing !== playing) {
        this.paused = paused;
        this.playing = playing;
        this.levels();
      }
      if (!this.ctx || this.muted || paused) return;
      this.sequence();
      if (!playing) return;
      const now = this.ctx.currentTime;
      if (now < this.motorTime) return;
      this.motorTime = now + 1/65;
      const rev = clamp(rpm), v = clamp(speed/330), slip = clamp(drift);
      const [pitch,bass,tone,edge]=({
       V8:[.91,1.12,4,.038],V12:[1.22,.78,8,.056],V10:[1.19,.82,7.5,.07],
       V6:[1,.9,5,.042],F6:[.86,1.22,4.5,.047],I4:[1.10,.66,6,.068],
       I6:[1.04,.91,6,.031],W16:[.75,1.38,3,.08],W12:[.86,1.1,4,.034],
       ROTARY:[1.29,.4,9.03,.076],EV:[1,0,0,0]
      })[voice]||[1,1,4,.05],electric=voice==='EV';
      const cycle = (7.5 + rev*68)*pitch;
      const load = (gas || boost) ? 1 : 0.37;
      const change = (node, freq, vol, response = 0.045) => {
        node.freq.setTargetAtTime(freq,now,response);
        node.level.setTargetAtTime(vol,now,response);
      };
      const cut = now < this.cutUntil ? 0.17 : 1;
      change(this.motor,cycle,electric?0:(0.15+0.28*load+rev*0.07)*cut,0.027);
      change(this.harmonic,electric?77+v*510:cycle*tone,electric?.086*load:edge*load*cut,.052);
      change(this.hiss,electric?214+v*930:cycle*tone*1.5,electric?.036*load:edge*.24*rev*cut,.07);
      change(this.exhaust,cycle*1.989,bass*(0.15+load*0.16)*(1-0.4*rev)*cut,0.035);
      change(this.whine,electric?88+v*438:cycle*14+115,(0.011+0.029*load)*(electric?v:rev),0.07);
      change(this.wind,360+860*v,0.39*v*v+storm*.13,0.14);
      change(this.rain,2650+1200*v,storm*(.072+.10*v),.24);
      change(this.intake,135+rev*590,0.32*rev*load,0.07);
      change(this.jet,boost?1200:4100,boost?0.128:0,0.09);
      change(this.tires,1200+slip*750,slip*0.53);
      change(this.skid,530+110*slip+50*Math.sin(now*24),slip*0.075);
    }

    sfx(name) {
      if (!this.ctx || this.muted || this.paused) return;
      const t = this.ctx.currentTime;
      if (t-(this.last[name] ?? -1) < (name==='hit'?0.23:0.065)) return;
      this.last[name] = t;
      const beep = (hz,end,vol,len,delay=0,type='sine') =>
        this.tone(this.fx,t+delay,type,hz,end,vol,len);
      switch (name) {
        case 'hover': beep(860,1180,0.09,0.073); break;
        case 'click':
          beep(560,320,0.18,0.14,0,'triangle');
          beep(920,1190,0.13,0.16,0.035);
          break;
        case 'count':
          this.tone(this.fx,t,this.pluck,523,523,0.32,0.33,0.005,0.069);
          this.sample('kick',t,0.35,1.2,this.fx);
          break;
        case 'go':
          this.tone(this.fx,t,this.pluck,1046,1046,0.31,0.68,0.005,0.14);
          beep(1568,1568,0.1,0.56);
          this.sweep(this.fx,t,5300,400,0.42,0.85,0.055,0.6);
          break;
        case 'hit':
          this.sample('slam',t,0.82,0.91+Math.random()*0.18,this.fx);
          this.sweep(this.fx,t+0.03,3100,280,0.47,0.46);
          break;
        case 'shift':
          this.cutUntil = t+0.075;
          this.sample('slam',t,0.34,2.4,this.fx);
          this.sweep(this.fx,t+0.04,2600,580,0.31,0.36,0.02,3);
          break;
        case 'nitro':
          this.sample('kick',t,0.59,0.8,this.fx);
          this.sweep(this.fx,t,530,6700,0.54,0.96,0.14,0.56);
          beep(94,255,0.14,0.61,0,'triangle');
          break;
        case 'pass':
          this.sweep(this.fx,t,1950,250,0.53,0.56,0.13,0.74);
          beep(310,110,0.084,0.41,0.08,this.bass);
          break;
        case 'finish':
          [349,523,698,880,1046,1397].forEach((f,i)=>beep(f,f,0.19,1.1,i*0.093,this.pluck));
          this.sample('kick',t,0.53,0.89,this.fx);
          this.sweep(this.fx,t,550,8100,0.32,1.59,0.46,0.7);
          break;
      }
    }
  }
  window.RaceAudio = RaceAudio;
})();
