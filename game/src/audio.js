// Every sound in the game is synthesized live with WebAudio: no audio files,
// no network, just oscillators and filtered noise. The mixer is created lazily
// on the first user gesture, so the page never complains about autoplay.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.18);
    },
    jump() {
      tone(280, 0.16, 'sine', 0.22, 620);
      noise(0.08, 0.06, 900);
    },
    dash() {
      noise(0.22, 0.2, 2400);
      tone(180, 0.2, 'sawtooth', 0.1, 520);
    },
    pickup() {
      tone(880, 0.09, 'triangle', 0.2);
      tone(1318, 0.14, 'triangle', 0.2, null, 0.08);
    },
    feather() {
      tone(1046, 0.1, 'triangle', 0.2);
      tone(1318, 0.1, 'triangle', 0.2, null, 0.09);
      tone(1760, 0.18, 'triangle', 0.2, null, 0.18);
    },
    hit() {
      noise(0.18, 0.3, 500);
      tone(140, 0.25, 'square', 0.2, 60);
    },
    stumble() {
      tone(220, 0.12, 'sawtooth', 0.14, 110);
      noise(0.1, 0.12, 700);
    },
    alarm() {
      tone(520, 0.16, 'square', 0.12, 780);
      tone(780, 0.16, 'square', 0.12, 520, 0.16);
    },
    gobble() {
      // A turkey's gobble: a rapid wobble of short low notes.
      for (let i = 0; i < 5; i += 1) {
        tone(i % 2 === 0 ? 340 : 260, 0.07, 'sawtooth', 0.14, null, i * 0.07);
      }
      tone(420, 0.12, 'sawtooth', 0.12, 300, 0.36);
    },
    caught() {
      tone(392, 0.18, 'sawtooth', 0.2, 370);
      tone(311, 0.18, 'sawtooth', 0.2, 290, 0.18);
      tone(233, 0.5, 'sawtooth', 0.22, 110, 0.36);
      noise(0.4, 0.15, 400, 0.1);
    },
    win() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, null, i * 0.13));
    },
    oven() {
      noise(0.5, 0.14, 3000);
    },
    knife() {
      noise(0.16, 0.18, 4200);
      tone(900, 0.12, 'sine', 0.08, 300);
    },
    heartbeat() {
      tone(70, 0.12, 'sine', 0.3);
      tone(60, 0.1, 'sine', 0.25, null, 0.16);
    },
  };
}
