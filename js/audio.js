window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  let ctx = null;
  let enabled = true;
  let ambientTimer = null;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, gainVal, delay = 0, slideTo = null) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }

  function noiseBurst(dur, gainVal, filterFreq, delay = 0, q = 1.5) {
    const c = ensureCtx();
    if (!c) return;
    const bufferSize = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 900;
    filter.Q.value = q;
    const gain = c.createGain();
    const t0 = c.currentTime + delay;
    gain.gain.setValueAtTime(gainVal, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  const Audio = {
    unlock() {
      ensureCtx();
      this.startAmbient();
    },

    toggle() {
      enabled = !enabled;
      if (!enabled && ambientTimer) {
        clearInterval(ambientTimer);
        ambientTimer = null;
      } else if (enabled) {
        ensureCtx();
        this.startAmbient();
        this.play('ui');
      }
      return enabled;
    },

    isEnabled() {
      return enabled;
    },

    startAmbient() {
      if (ambientTimer || !enabled) return;
      // Japanese Yo-scale pentatonic notes for tranquil koto / furin ambiance
      const yoScale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
      let tick = 0;
      ambientTimer = setInterval(() => {
        if (!enabled || !ctx || ctx.state !== 'running') return;
        const s = CF.State && CF.State.data;
        if (!s) return;
        tick++;
        const month = CF.MONTHS[s.monthIndex];

        // Soft rain hiss
        if (s.weather === 'rain') {
          noiseBurst(1.1, 0.016, 1700, 0, 0.6);
        }

        // Furin glass wind chime tinkling
        if (s.upgrades.windchime && Math.random() < 0.45) {
          const n = yoScale[Math.floor(Math.random() * yoScale.length)] * 2;
          tone(n, 0.65, 'sine', 0.022);
          tone(n * 1.25, 0.5, 'sine', 0.014, 0.16);
        } else if (Math.random() < 0.3) {
          // Sparse tranquil koto pluck
          const n = yoScale[Math.floor(Math.random() * yoScale.length)];
          tone(n, 0.9, 'triangle', 0.018);
          if (Math.random() < 0.45) {
            tone(yoScale[Math.floor(Math.random() * yoScale.length)], 0.75, 'sine', 0.014, 0.28);
          }
        }

        // Shishi-odoshi bamboo clack every ~12 seconds if crafted!
        if (s.crafted && s.crafted.shishi_odoshi && tick % 4 === 0) {
          tone(210, 0.09, 'triangle', 0.055, 0, 145);
          noiseBurst(0.05, 0.03, 950, 0);
        }

        // Summer cicada chorus (July & August daytime)
        if ((month.num === 7 || month.num === 8) && s.timeMinutes < 1060 && s.weather !== 'rain' && Math.random() < 0.45) {
          noiseBurst(0.55, 0.014, 3800, 0, 3.0);
        }
        // Autumn & Summer night crickets
        if (s.timeMinutes >= 1100 && month.season !== 'winter' && Math.random() < 0.4) {
          tone(2950, 0.05, 'sine', 0.012, 0);
          tone(2950, 0.05, 'sine', 0.012, 0.08);
          tone(2950, 0.05, 'sine', 0.012, 0.16);
        }
      }, 2800);
    },

    play(name) {
      if (!enabled) return;
      switch (name) {
        case 'step':
          noiseBurst(0.04, 0.022, 520);
          break;
        case 'weed':
          noiseBurst(0.11, 0.055, 1300);
          tone(260, 0.07, 'triangle', 0.04, 0.02, 410);
          break;
        case 'dig':
          noiseBurst(0.12, 0.075, 360);
          tone(145, 0.09, 'triangle', 0.065, 0, 82);
          break;
        case 'water':
          noiseBurst(0.22, 0.05, 1650);
          tone(520, 0.14, 'sine', 0.045, 0.03, 790);
          break;
        case 'chop':
          noiseBurst(0.08, 0.085, 440);
          tone(175, 0.09, 'square', 0.045, 0, 92);
          break;
        case 'net':
          noiseBurst(0.14, 0.06, 2200, 0, 1.2);
          tone(420, 0.12, 'sine', 0.04, 0, 680);
          break;
        case 'shutter':
          noiseBurst(0.045, 0.09, 2600, 0, 0.9);
          noiseBurst(0.04, 0.07, 1400, 0.06, 1.0);
          tone(1200, 0.04, 'sine', 0.04, 0.02);
          break;
        case 'harvest':
          tone(523.25, 0.12, 'triangle', 0.075, 0);
          tone(659.25, 0.14, 'triangle', 0.075, 0.07);
          tone(783.99, 0.2, 'sine', 0.075, 0.14);
          break;
        case 'coin':
          tone(987.77, 0.08, 'sine', 0.065, 0);
          tone(1318.5, 0.17, 'sine', 0.065, 0.07);
          break;
        case 'cast':
          tone(340, 0.16, 'sine', 0.05, 0, 620);
          noiseBurst(0.14, 0.05, 1500, 0.18);
          break;
        case 'bite':
          tone(740, 0.08, 'sine', 0.09, 0);
          tone(980, 0.12, 'sine', 0.09, 0.08);
          break;
        case 'catch':
          [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, 0.22, 'triangle', 0.08, i * 0.08));
          break;
        case 'bell':
          tone(880, 0.55, 'sine', 0.085, 0);
          tone(1318.5, 0.45, 'sine', 0.05, 0.02);
          tone(1760, 0.3, 'sine', 0.03, 0.04);
          break;
        case 'gong':
          // Deep resonant Japanese Temple Bell (除夕梵鐘)
          tone(146.83, 2.4, 'sine', 0.13, 0, 144);
          tone(293.66, 1.9, 'triangle', 0.06, 0.02);
          tone(440.0, 1.2, 'sine', 0.03, 0.03);
          break;
        case 'firework':
          noiseBurst(0.32, 0.09, 320, 0, 0.8);
          noiseBurst(0.45, 0.05, 2200, 0.12, 1.0);
          break;
        case 'cook':
          noiseBurst(0.24, 0.05, 1900);
          tone(587.33, 0.14, 'sine', 0.065, 0.1);
          tone(880, 0.24, 'sine', 0.065, 0.2);
          break;
        case 'craft':
          tone(220, 0.07, 'square', 0.05, 0);
          tone(260, 0.07, 'square', 0.05, 0.1);
          tone(659.25, 0.22, 'triangle', 0.075, 0.22);
          break;
        case 'bark':
          tone(420, 0.08, 'triangle', 0.075, 0, 620);
          tone(480, 0.09, 'triangle', 0.065, 0.11, 580);
          break;
        case 'meow':
          tone(680, 0.18, 'sine', 0.06, 0, 920);
          tone(880, 0.2, 'sine', 0.05, 0.16, 560);
          break;
        case 'restore':
          [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, 0.28, 'sine', 0.08, i * 0.09));
          break;
        case 'sleep':
          tone(523.25, 0.35, 'sine', 0.05, 0);
          tone(392.0, 0.45, 'sine', 0.05, 0.22);
          tone(329.63, 0.6, 'sine', 0.045, 0.48);
          break;
        case 'ui':
        default:
          tone(640, 0.06, 'sine', 0.045, 0, 740);
          break;
      }
    }
  };

  CF.Audio = Audio;
})(window.ChillFarmer);
