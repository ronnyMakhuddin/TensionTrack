/**
 * Suara alam yang disintesis langsung di browser (Web Audio API),
 * jadi tidak bergantung pada file audio dari luar.
 */
export type AmbientKind = "hujan" | "ombak" | "sungai" | "hutan";

type Handle = { stop: () => void; setVolume: (v: number) => void };

function noiseBuffer(ctx: AudioContext, type: "white" | "pink" | "brown", seconds = 6) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === "white") d[i] = w * 0.5;
      else if (type === "pink") {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      } else {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
    }
  }
  return buf;
}

function loopSource(ctx: AudioContext, buf: AudioBuffer) {
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  return src;
}

function lfo(ctx: AudioContext, target: AudioParam, freq: number, depth: number) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.frequency.value = freq;
  g.gain.value = depth;
  osc.connect(g).connect(target);
  osc.start();
  return osc;
}

export function playAmbient(kind: AmbientKind, volume = 0.6): Handle {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 2);
  master.connect(ctx.destination);
  const timers: number[] = [];
  const nodes: AudioScheduledSourceNode[] = [];

  if (kind === "hujan") {
    const src = loopSource(ctx, noiseBuffer(ctx, "pink"));
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 400;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000;
    const g = ctx.createGain(); g.gain.value = 0.9;
    src.connect(hp).connect(lp).connect(g).connect(master);
    src.start(); nodes.push(src);
    nodes.push(lfo(ctx, g.gain, 0.13, 0.15));
    // tetesan acak
    const white = noiseBuffer(ctx, "white", 1);
    const drop = () => {
      const s = ctx.createBufferSource(); s.buffer = white;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1500 + Math.random() * 3500; bp.Q.value = 8;
      const eg = ctx.createGain(); const t = ctx.currentTime;
      eg.gain.setValueAtTime(0.35 * Math.random(), t); eg.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      s.connect(bp).connect(eg).connect(master); s.start(t, Math.random() * 0.5, 0.08);
      timers.push(window.setTimeout(drop, 20 + Math.random() * 120));
    };
    drop();
  } else if (kind === "ombak") {
    const src = loopSource(ctx, noiseBuffer(ctx, "brown", 8));
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600;
    const g = ctx.createGain(); g.gain.value = 0.55;
    src.connect(lp).connect(g).connect(master); src.start(); nodes.push(src);
    nodes.push(lfo(ctx, g.gain, 0.1, 0.45));            // ombak datang-pergi tiap ~10 detik
    nodes.push(lfo(ctx, lp.frequency, 0.1, 450));
    const foam = loopSource(ctx, noiseBuffer(ctx, "pink"));
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
    const fg = ctx.createGain(); fg.gain.value = 0.08;
    foam.connect(hp).connect(fg).connect(master); foam.start(); nodes.push(foam);
    nodes.push(lfo(ctx, fg.gain, 0.1, 0.07));
  } else if (kind === "sungai") {
    const src = loopSource(ctx, noiseBuffer(ctx, "pink"));
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1200; bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.value = 0.8;
    src.connect(bp).connect(g).connect(master); src.start(); nodes.push(src);
    nodes.push(lfo(ctx, bp.frequency, 0.7, 500));
    nodes.push(lfo(ctx, g.gain, 1.3, 0.12));
    const low = loopSource(ctx, noiseBuffer(ctx, "brown"));
    const lg = ctx.createGain(); lg.gain.value = 0.25;
    low.connect(lg).connect(master); low.start(); nodes.push(low);
  } else {
    // hutan: angin + kicau burung
    const src = loopSource(ctx, noiseBuffer(ctx, "brown", 8));
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
    const g = ctx.createGain(); g.gain.value = 0.35;
    src.connect(lp).connect(g).connect(master); src.start(); nodes.push(src);
    nodes.push(lfo(ctx, g.gain, 0.07, 0.25));
    nodes.push(lfo(ctx, lp.frequency, 0.05, 400));
    const bird = () => {
      const notes = 2 + Math.floor(Math.random() * 4);
      const base = 2600 + Math.random() * 1800;
      let t = ctx.currentTime;
      for (let i = 0; i < notes; i++) {
        const o = ctx.createOscillator(); o.type = "sine";
        const eg = ctx.createGain();
        const dur = 0.06 + Math.random() * 0.1;
        o.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.3), t);
        o.frequency.exponentialRampToValueAtTime(base * (1.1 + Math.random() * 0.4), t + dur);
        eg.gain.setValueAtTime(0.0001, t);
        eg.gain.exponentialRampToValueAtTime(0.06, t + 0.015);
        eg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8;
        o.connect(eg).connect(pan).connect(master);
        o.start(t); o.stop(t + dur + 0.02);
        t += dur + 0.04 + Math.random() * 0.08;
      }
      timers.push(window.setTimeout(bird, 1500 + Math.random() * 5000));
    };
    timers.push(window.setTimeout(bird, 800));
  }

  ctx.resume().catch(() => {});
  return {
    setVolume(v: number) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(v, t, 0.1);
    },
    stop() {
      timers.forEach((t) => clearTimeout(t));
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 0.6);
      setTimeout(() => {
        nodes.forEach((n) => { try { n.stop(); } catch {} });
        ctx.close().catch(() => {});
      }, 700);
    },
  };
}
