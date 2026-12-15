window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const PREFS_KEY = 'chillfarmer_audio_prefs_v1';

  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let ambGain = null;
  let sfxGain = null;
  let compressor = null;
  let sharedNoiseBuf = null;

  // Continuous ambient looping nodes
  let rainNode = null, rainFilter = null, rainGain = null;
  let riverNode = null, riverFilter = null, riverGain = null;
  let hearthNode = null, hearthFilter = null, hearthGain = null;

  let enabled = true;
  let bgmVol = 0.55;
  let sfxVol = 0.75;
  let ambientTimer = null;
  let phraseStep = 0;
  let tickCount = 0;

  // Load persisted volume preferences
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.enabled === 'boolean') enabled = saved.enabled;
      if (typeof saved.bgmVol === 'number' && Number.isFinite(saved.bgmVol)) bgmVol = Math.max(0, Math.min(1, saved.bgmVol));
      if (typeof saved.sfxVol === 'number' && Number.isFinite(saved.sfxVol)) sfxVol = Math.max(0, Math.min(1, saved.sfxVol));
    }
  } catch (e) {}

  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ enabled, bgmVol, sfxVol })); } catch (e) {}
  }

  function createSharedNoiseBuffer(c) {
    const len = Math.floor(c.sampleRate * 2.5);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    // Warm pink-tinted noise (less harsh hiss than pure white noise!)
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 1.4));
    }
    return buf;
  }

  function startContinuousBeds(c) {
    if (rainNode) return;
    if (!sharedNoiseBuf) sharedNoiseBuf = createSharedNoiseBuffer(c);

    // 1. Steady Rain Bed
    rainNode = c.createBufferSource();
    rainNode.buffer = sharedNoiseBuf;
    rainNode.loop = true;
    rainFilter = c.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1280;
    rainFilter.Q.value = 0.65;
    rainGain = c.createGain();
    rainGain.gain.value = 0.0001;
    rainNode.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(ambGain);
    rainNode.start();

    // 2. Proximity Mountain River / Waterfall Bed
    riverNode = c.createBufferSource();
    riverNode.buffer = sharedNoiseBuf;
    riverNode.loop = true;
    riverFilter = c.createBiquadFilter();
    riverFilter.type = 'lowpass';
    riverFilter.frequency.value = 620;
    riverFilter.Q.value = 0.8;
    riverGain = c.createGain();
    riverGain.gain.value = 0.0001;
    riverNode.connect(riverFilter);
    riverFilter.connect(riverGain);
    riverGain.connect(ambGain);
    riverNode.start();

    // 3. Indoor Hearth Warm Crackle Bed
    hearthNode = c.createBufferSource();
    hearthNode.buffer = sharedNoiseBuf;
    hearthNode.loop = true;
    hearthFilter = c.createBiquadFilter();
    hearthFilter.type = 'lowpass';
    hearthFilter.frequency.value = 260;
    hearthGain = c.createGain();
    hearthGain.gain.value = 0.0001;
    hearthNode.connect(hearthFilter);
    hearthFilter.connect(hearthGain);
    hearthGain.connect(ambGain);
    hearthNode.start();
  }

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.12;

      masterGain = ctx.createGain();
      masterGain.gain.value = enabled ? 0.9 : 0.0001;
      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmVol;
      ambGain = ctx.createGain();
      ambGain.gain.value = bgmVol * 0.9;
      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxVol;

      bgmGain.connect(masterGain);
      ambGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      sharedNoiseBuf = createSharedNoiseBuffer(ctx);
      startContinuousBeds(ctx);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function applyGains() {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    masterGain.gain.setTargetAtTime(enabled ? 0.9 : 0.0001, now, 0.04);
    bgmGain.gain.setTargetAtTime(bgmVol, now, 0.04);
    ambGain.gain.setTargetAtTime(bgmVol * 0.9, now, 0.04);
    sfxGain.gain.setTargetAtTime(sfxVol, now, 0.04);
  }

  function tone(freq, dur, type, gainVal, delay = 0, slideTo = null, bus = 'sfx') {
    const c = ensureCtx();
    if (!c) return;
    const targetBus = bus === 'bgm' ? bgmGain : bus === 'amb' ? ambGain : sfxGain;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(targetBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Zero-allocation noise burst reusing sharedNoiseBuf with random start offset!
  function noiseBurst(dur, gainVal, filterFreq, delay = 0, q = 1.4, bus = 'sfx') {
    const c = ensureCtx();
    if (!c || !sharedNoiseBuf) return;
    const targetBus = bus === 'amb' ? ambGain : sfxGain;
    const src = c.createBufferSource();
    src.buffer = sharedNoiseBuf;
    src.loop = true;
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
    gain.connect(targetBus);
    const offset = Math.random() * Math.max(0.1, sharedNoiseBuf.duration - dur);
    src.start(t0, offset, dur + 0.03);
  }

  // 4 Structured Seasonal Japanese Pentatonic BGM Phrases (Koto/Harp feel)
  const SEASON_PHRASES = {
    spring: [
      [523.25, 587.33, 659.25, 783.99],
      [659.25, 587.33, 523.25, 440.00],
      [392.00, 523.25, 659.25, 587.33],
      [783.99, 659.25, 587.33, 523.25]
    ],
    summer: [
      [587.33, 659.25, 880.00, 783.99],
      [659.25, 783.99, 880.00, 659.25],
      [440.00, 587.33, 659.25, 587.33],
      [783.99, 659.25, 523.25, 587.33]
    ],
    autumn: [
      // Gentle Japanese In-sen/Miyako-bushi autumnal cadence
      [440.00, 523.25, 587.33, 440.00],
      [659.25, 587.33, 523.25, 392.00],
      [392.00, 440.00, 523.25, 440.00],
      [587.33, 523.25, 440.00, 392.00]
    ],
    winter: [
      [523.25, 783.99, 659.25, 523.25],
      [440.00, 659.25, 587.33, 440.00],
      [392.00, 523.25, 587.33, 392.00],
      [659.25, 587.33, 523.25, 783.99]
    ]
  };

  function playBirdChirp() {
    const base = 1850 + Math.random() * 650;
    tone(base, 0.08, 'sine', 0.018, 0, base * 1.24, 'amb');
    tone(base * 1.18, 0.09, 'sine', 0.015, 0.11, base * 0.96, 'amb');
  }

  function updateAmbientBeds() {
    if (!ctx || ctx.state !== 'running' || !rainGain) return;
    const s = CF.State && CF.State.data;
    if (!s) return;
    const now = ctx.currentTime;
    const T = CF.TILE;
    const inside = s.scene === 'house';
    const refX = inside && s.outdoorReturn ? s.outdoorReturn.x : s.player.x;
    const refY = inside && s.outdoorReturn ? s.outdoorReturn.y : s.player.y;
    const px = refX / T;
    const py = refY / T;

    // 1. Steady Rain Bed (softly muffled indoors!)
    const rainTarget = s.weather === 'rain' ? (inside ? 0.018 : 0.042) : 0.0001;
    rainFilter.frequency.setTargetAtTime(inside ? 680 : 1320, now, 0.35);
    rainGain.gain.setTargetAtTime(rainTarget, now, 0.45);

    // 2. River & Waterfall Proximity Bed
    const distRiver = Math.abs(py - 25.5);
    const distFall = Math.hypot(px - 4.0, py - 24.0);
    const riverProx = Math.max(0, 1 - distRiver / 13.5);
    const fallProx = Math.max(0, 1 - distFall / 12.0);
    const waterAmt = Math.min(1, riverProx * 0.65 + fallProx * 0.65) * (inside ? 0.2 : 1.0);
    riverFilter.frequency.setTargetAtTime(480 + fallProx * 520, now, 0.35);
    riverGain.gain.setTargetAtTime(Math.max(0.0001, waterAmt * 0.055), now, 0.35);

    // 3. Indoor Lit Hearth Warm Rumble + subtle wood crackle
    const hearthTarget = (inside && s.restorations && s.restorations.light_hearth) ? 0.028 : 0.0001;
    hearthGain.gain.setTargetAtTime(hearthTarget, now, 0.35);
    if (hearthTarget > 0.01 && Math.random() < 0.35) {
      noiseBurst(0.03, 0.016, 2600 + Math.random() * 1400, Math.random() * 0.3, 2.5, 'amb');
    }
  }

  const Audio = {
    unlock() {
      ensureCtx();
      applyGains();
      this.startAmbient();
    },

    toggle() {
      enabled = !enabled;
      savePrefs();
      if (!enabled) {
        applyGains();
      } else {
        ensureCtx();
        applyGains();
        this.startAmbient();
        this.play('ui');
      }
      return enabled;
    },

    isEnabled() { return enabled; },
    getBgmVolume() { return bgmVol; },
    getSfxVolume() { return sfxVol; },

    setBgmVolume(v) {
      bgmVol = Math.max(0, Math.min(1, Number(v) || 0));
      savePrefs();
      applyGains();
    },

    setSfxVolume(v) {
      sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
      savePrefs();
      applyGains();
    },

    startAmbient() {
      if (ambientTimer) return;
      ambientTimer = setInterval(() => {
        if (!enabled || !ctx || ctx.state !== 'running') return;
        const s = CF.State && CF.State.data;
        if (!s) return;
        tickCount++;
        updateAmbientBeds();

        const month = CF.MONTHS[s.monthIndex];
        const isNight = s.timeMinutes >= 1060;
        const isDay = s.timeMinutes < 960;

        // Structured seasonal BGM phrase every ~6 seconds (every 8th 750ms tick)
        if (tickCount % 8 === 1 && bgmVol > 0.02) {
          const phrases = SEASON_PHRASES[month.season] || SEASON_PHRASES.spring;
          const notes = phrases[phraseStep % phrases.length];
          phraseStep++;
          const wave = month.season === 'winter' ? 'sine' : 'triangle';
          notes.forEach((n, idx) => {
            tone(n, 0.95, wave, 0.024, idx * 0.42, null, 'bgm');
            if (idx === 0) tone(n * 0.5, 1.4, 'sine', 0.014, 0, null, 'bgm');
          });
        }

        // Seasonal wildlife & courtyard acoustic details
        if (tickCount % 4 === 0) {
          if (isDay && s.weather !== 'rain' && month.season !== 'winter' && Math.random() < 0.45) {
            playBirdChirp();
          }
          if (s.upgrades && s.upgrades.windchime && Math.random() < 0.35) {
            const bellNotes = [1046.5, 1174.66, 1318.5, 1567.98];
            const bn = bellNotes[Math.floor(Math.random() * bellNotes.length)];
            tone(bn, 0.72, 'sine', 0.018, 0, null, 'amb');
            tone(bn * 1.25, 0.5, 'sine', 0.011, 0.14, null, 'amb');
          }
          if (s.crafted && s.crafted.shishi_odoshi && tickCount % 12 === 0) {
            tone(220, 0.09, 'triangle', 0.048, 0, 140, 'amb');
            noiseBurst(0.05, 0.024, 920, 0, 1.5, 'amb');
          }
          if ((month.num === 7 || month.num === 8) && isDay && s.weather !== 'rain' && Math.random() < 0.45) {
            noiseBurst(0.5, 0.011, 3900, 0, 3.2, 'amb');
          }
          if (isNight && month.season !== 'winter' && Math.random() < 0.42) {
            tone(2880, 0.045, 'sine', 0.011, 0, null, 'amb');
            tone(2880, 0.045, 'sine', 0.011, 0.08, null, 'amb');
            tone(2880, 0.045, 'sine', 0.011, 0.16, null, 'amb');
          }
        }
      }, 750);
    },

    playStep(surface) {
      if (!enabled) return;
      if (surface === 'wood') {
        tone(175 + Math.random() * 25, 0.045, 'triangle', 0.032, 0, 110);
        noiseBurst(0.03, 0.015, 650);
      } else if (surface === 'stone') {
        noiseBurst(0.032, 0.024, 1450, 0, 2.0);
        tone(320 + Math.random() * 40, 0.03, 'triangle', 0.016, 0, 220);
      } else if (surface === 'dirt') {
        noiseBurst(0.042, 0.022, 520, 0, 1.1);
      } else {
        // Soft meadow grass rustle
        noiseBurst(0.048, 0.018, 980, 0, 0.9);
      }
    },

    play(name) {
      if (!enabled) return;
      switch (name) {
        case 'step': this.playStep('grass'); break;
        case 'blip': tone(460 + Math.random() * 120, 0.035, 'triangle', 0.024); break;
        case 'sickle': noiseBurst(0.09, 0.055, 1800); tone(310, 0.06, 'triangle', 0.032, 0.01, 480); break;
        case 'broom': noiseBurst(0.12, 0.042, 1100, 0, 0.9); break;
        case 'hammer': noiseBurst(0.06, 0.08, 620); tone(210, 0.08, 'square', 0.04, 0, 115); break;
        case 'dig': noiseBurst(0.11, 0.065, 360); tone(145, 0.09, 'triangle', 0.055, 0, 82); break;
        case 'water': noiseBurst(0.22, 0.048, 1650); tone(520, 0.14, 'sine', 0.042, 0.03, 790); break;
        case 'chop': noiseBurst(0.08, 0.08, 440); tone(175, 0.09, 'square', 0.04, 0, 92); break;
        case 'mill': noiseBurst(0.16, 0.052, 300, 0, 1.2); tone(120, 0.14, 'triangle', 0.038); break;
        case 'net': noiseBurst(0.14, 0.055, 2200, 0, 1.2); tone(420, 0.12, 'sine', 0.038, 0, 680); break;
        case 'shutter': noiseBurst(0.045, 0.085, 2600, 0, 0.9); noiseBurst(0.04, 0.065, 1400, 0.06, 1.0); break;
        case 'harvest': tone(523.25, 0.12, 'triangle', 0.07, 0); tone(659.25, 0.14, 'triangle', 0.07, 0.07); tone(783.99, 0.2, 'sine', 0.07, 0.14); break;
        case 'coin': tone(987.77, 0.08, 'sine', 0.06, 0); tone(1318.5, 0.17, 'sine', 0.06, 0.07); break;
        case 'cast': tone(340, 0.16, 'sine', 0.048, 0, 620); noiseBurst(0.14, 0.048, 1500, 0.18); break;
        case 'bite': tone(740, 0.08, 'sine', 0.085, 0); tone(980, 0.12, 'sine', 0.085, 0.08); break;
        case 'catch': [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, 0.22, 'triangle', 0.075, i * 0.08)); break;
        case 'bell': tone(880, 0.55, 'sine', 0.08, 0); tone(1318.5, 0.45, 'sine', 0.048, 0.02); tone(1760, 0.3, 'sine', 0.028, 0.04); break;
        case 'gong': tone(146.83, 2.6, 'sine', 0.125, 0, 144); tone(293.66, 1.9, 'triangle', 0.055, 0.02); tone(440.0, 1.2, 'sine', 0.028, 0.03); break;
        case 'firework': noiseBurst(0.32, 0.085, 320, 0, 0.8); noiseBurst(0.45, 0.048, 2200, 0.12, 1.0); break;
        case 'cook': noiseBurst(0.24, 0.048, 1900); tone(587.33, 0.14, 'sine', 0.06, 0.1); tone(880, 0.24, 'sine', 0.06, 0.2); break;
        case 'craft': tone(220, 0.07, 'square', 0.046, 0); tone(260, 0.07, 'square', 0.046, 0.1); tone(659.25, 0.22, 'triangle', 0.07, 0.22); break;
        case 'bark': tone(420, 0.08, 'triangle', 0.07, 0, 620); tone(480, 0.09, 'triangle', 0.06, 0.11, 580); break;
        case 'meow': tone(680, 0.18, 'sine', 0.056, 0, 920); tone(880, 0.2, 'sine', 0.048, 0.16, 560); break;
        case 'restore': [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, 0.28, 'sine', 0.075, i * 0.09)); break;
        case 'sleep': tone(523.25, 0.35, 'sine', 0.048, 0); tone(392.0, 0.45, 'sine', 0.048, 0.22); tone(329.63, 0.6, 'sine', 0.042, 0.48); break;
        case 'ui': default: tone(640, 0.06, 'sine', 0.042, 0, 740); break;
      }
    }
  };

  CF.Audio = Audio;
})(window.ChillFarmer);
