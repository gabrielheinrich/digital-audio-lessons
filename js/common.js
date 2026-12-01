/* Digital Audio for Composers — shared helpers (navigation, audio, DSP, drawing, widgets).
   Plain JS, no build step. Everything lives on window.DAL. */
(function () {
  'use strict';
  const DAL = {};
  window.DAL = DAL;

  // ------------------------------------------------------------------ site map
  DAL.PAGES = [
    { part: 'Part 1 · Sound becomes numbers', items: [
      { file: '01-sound.html', title: 'Sound as a signal', sub: 'waveform, frequency, amplitude, decibels', min: 8 },
      { file: '02-bits.html', title: 'Bits and bytes', sub: 'how a computer counts', min: 6 },
      { file: '03-numbers.html', title: 'Integers and floats', sub: '16-bit, 24-bit, 32-bit float', min: 7 },
      { file: '04-sampling.html', title: 'Sampling (A/D)', sub: 'sample rate, Nyquist, aliasing', min: 9 },
      { file: '05-bitdepth.html', title: 'Quantization (bit depth)', sub: 'resolution, noise floor, dither', min: 7 },
      { file: '06-reconstruction.html', title: 'Back to sound (D/A)', sub: 'reconstruction, the staircase myth', min: 4 },
      { file: '07-memory.html', title: 'Audio in memory and files', sub: 'WAV bytes, channels, bit rate', min: 7 },
      { file: '08-midi.html', title: 'MIDI messages', sub: 'status and data bytes, note numbers', min: 7 },
    ]},
    { part: 'Part 2 · Inside the DAW', items: [
      { file: '09-buffers.html', title: 'Buffer size and latency', sub: 'the audio callback, dropouts', min: 5 },
      { file: '10-threads.html', title: 'Threads and cores', sub: 'the real-time thread, multi-core mixing' },
      { file: '11-precision.html', title: 'Headroom and precision', sub: 'float vs fixed, 32 vs 64 bit, oversampling' },
      { file: '12-streaming.html', title: 'Sample libraries and latency compensation', sub: 'disk streaming, plugin delay compensation' },
    ]},
    { part: 'Part 3 · Effects, one at a time', items: [
      { file: '13-gain.html', title: 'Gain, pan and polarity', sub: 'the simplest effect: multiplication' },
      { file: '14-delay.html', title: 'Delay', sub: 'a circular buffer with feedback' },
      { file: '15-filter.html', title: 'Simple filters', sub: 'moving average, one-pole lowpass' },
      { file: '16-eq.html', title: 'Parametric EQ', sub: 'biquads in series' },
      { file: '17-saturation.html', title: 'Saturation and clipping', sub: 'tanh, soft and hard clip, harmonics' },
      { file: '18-compressor.html', title: 'Compressor', sub: 'envelope, threshold, ratio, attack, release' },
      { file: '19-fft.html', title: 'FFT and spectrum', sub: 'time vs frequency, windows' },
      { file: '20-convolution.html', title: 'Convolution and impulse responses', sub: 'rooms and cabinets as number lists' },
      { file: '21-reverb.html', title: 'Algorithmic reverb', sub: 'comb and allpass filters' },
      { file: '22-timestretch.html', title: 'Time stretch and pitch shift', sub: 'granular and phase vocoder' },
      { file: '23-vocoder.html', title: 'Vocoder', sub: 'band envelopes on a carrier' },
    ]},
  ];
  const flat = [];
  DAL.PAGES.forEach(p => p.items.forEach(it => { it.part = p.part; flat.push(it); }));
  DAL.FLAT = flat;

  function currentFile() {
    const f = location.pathname.split('/').pop();
    return f || 'index.html';
  }

  // ------------------------------------------------------------------ chrome (sidebar, topbar, pager)
  function buildChrome() {
    const file = currentFile();
    const idx = flat.findIndex(p => p.file === file);
    const cur = flat[idx];
    const main = document.querySelector('main.content');
    if (!main) return;
    if (!document.querySelector('link[rel=icon]')) { const l = document.createElement('link'); l.rel = 'icon'; l.href = 'data:,'; document.head.appendChild(l); }

    // sidebar
    const side = document.createElement('aside');
    side.className = 'side';
    let html = `<a class="brand" href="index.html">Digital Audio <span>for Composers</span></a>`;
    let n = 0;
    DAL.PAGES.forEach(part => {
      html += `<div class="part">${part.part}</div>`;
      part.items.forEach(it => {
        n++;
        html += `<a class="item ${it.file === file ? 'current' : ''}" href="${it.file}"><span class="n">${n}</span><span>${it.title}</span>${it.today ? '<span class="today">today</span>' : ''}</a>`;
      });
    });
    html += `<div class="part" style="margin-top:22px">Keys</div><div class="small muted"><kbd>←</kbd> <kbd>→</kbd> pages &nbsp; <kbd>S</kbd> sidebar &nbsp; <kbd>C</kbd> code</div>`;
    side.innerHTML = html;
    document.body.insertBefore(side, main);

    // topbar
    const top = document.createElement('div');
    top.className = 'topbar';
    top.innerHTML = `<button class="small" id="btn-side" title="toggle sidebar (S)">☰</button>
      <span class="crumb">${cur ? cur.part + ' · ' + (idx + 1) + ' / ' + flat.length : ''}</span><span class="spacer"></span>
      <button class="small" id="btn-code" title="show/hide pseudo-code (C)">{ } code</button>
      <button class="small" id="btn-full" title="fullscreen">⛶</button>`;
    main.insertBefore(top, main.firstChild);

    // pager
    if (cur) {
      const pager = document.createElement('nav');
      pager.className = 'pager';
      const prev = flat[idx - 1], next = flat[idx + 1];
      pager.innerHTML = (prev ? `<a class="prev" href="${prev.file}"><small>← previous</small>${prev.title}</a>` : '<span></span>') +
        (next ? `<a class="next" href="${next.file}"><small>next →</small>${next.title}</a>` : '');
      main.appendChild(pager);
      document.title = `${idx + 1}. ${cur.title} — Digital Audio for Composers`;
    }

    // state
    if (localStorage.getItem('dal-code') === '1') document.body.classList.add('show-code');
    if (localStorage.getItem('dal-side') === '0') document.body.classList.add('side-hidden');
    const toggleCode = () => { document.body.classList.toggle('show-code'); localStorage.setItem('dal-code', document.body.classList.contains('show-code') ? '1' : '0'); };
    const toggleSide = () => { document.body.classList.toggle('side-hidden'); localStorage.setItem('dal-side', document.body.classList.contains('side-hidden') ? '0' : '1'); window.dispatchEvent(new Event('resize')); };
    document.getElementById('btn-code').onclick = toggleCode;
    document.getElementById('btn-side').onclick = toggleSide;
    document.getElementById('btn-full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    document.addEventListener('keydown', e => {
      const t = e.target.tagName;
      if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight' && flat[idx + 1]) location.href = flat[idx + 1].file;
      if (e.key === 'ArrowLeft' && flat[idx - 1]) location.href = flat[idx - 1].file;
      if (e.key === 's' || e.key === 'S') toggleSide();
      if (e.key === 'c' || e.key === 'C') toggleCode();
    });
  }

  // ------------------------------------------------------------------ audio context + samples
  let _ctx = null;
  // iOS: Web Audio follows the ringer (silent) switch unless the page's audio session is
  // "playback". Ask for that where the API exists (iOS 17+); older iOS gets the fallback
  // below (a looping silent <audio> element started on the first touch).
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  let unlocked = false;
  function unlockIOS() {
    if (unlocked) return; unlocked = true;
    try {
      if (navigator.audioSession) return;
      const a = document.createElement('audio');
      a.setAttribute('x-webkit-airplay', 'deny');
      a.loop = true; a.preload = 'auto'; a.volume = 0.01;
      // ~0.05 s of silence as a WAV data URL
      const n = 2205, hdr = 44, buf = new ArrayBuffer(hdr + n * 2), dv = new DataView(buf);
      const str = (o, t) => { for (let i = 0; i < t.length; i++) dv.setUint8(o + i, t.charCodeAt(i)); };
      str(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
      dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
      dv.setUint32(24, 44100, true); dv.setUint32(28, 44100 * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
      str(36, 'data'); dv.setUint32(40, n * 2, true);
      let b = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i++) b += String.fromCharCode(u8[i]);
      a.src = 'data:audio/wav;base64,' + btoa(b);
      const p = a.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) {}
    const c = DAL.ctx(); if (c.state !== 'running') c.resume().catch(() => {});
  }
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (iOS) ['touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlockIOS, { capture: true, passive: true }));
  DAL.ctx = function () {
    if (!_ctx) {
      _ctx = new (window.AudioContext || window.webkitAudioContext)();
      _ctx.onstatechange = () => {};
      // iOS reports 'interrupted' after a phone call, screen lock or tab switch; resume on return.
      document.addEventListener('visibilitychange', () => { if (!document.hidden && _ctx.state !== 'running') _ctx.resume().catch(() => {}); });
    }
    if (_ctx.state !== 'running' && _ctx.state !== 'closed') { const p = _ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    return _ctx;
  };
  DAL.sr = () => DAL.ctx().sampleRate;

  const sampleCache = {};
  DAL.sampleNames = () => Object.keys(window.SAMPLE_DATA || {}).filter(k => k !== 'wav_snippet');
  DAL.sampleInfo = name => (window.SAMPLE_DATA || {})[name];
  DAL.sampleBytes = function (name) {
    const b64 = window.SAMPLE_DATA[name].b64;
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  };
  /** Decode an embedded sample to a mono Float32Array at the AudioContext rate. */
  DAL.sample = function (name) {
    if (sampleCache[name]) return sampleCache[name];
    const ctx = DAL.ctx();
    sampleCache[name] = new Promise((res, rej) => {
      const u8 = DAL.sampleBytes(name);
      ctx.decodeAudioData(u8.buffer.slice(0), buf => res(buf.getChannelData(0).slice()), rej);
    });
    return sampleCache[name];
  };

  /** Build an AudioBuffer from mono (Float32Array) or stereo ({l, r}) data. */
  DAL.toBuffer = function (data, sr) {
    const ctx = DAL.ctx();
    sr = sr || ctx.sampleRate;
    if (data.l) {
      const b = ctx.createBuffer(2, data.l.length, sr);
      b.copyToChannel(Float32Array.from(data.l), 0); b.copyToChannel(Float32Array.from(data.r), 1);
      return b;
    }
    const b = ctx.createBuffer(1, data.length, sr);
    b.copyToChannel(Float32Array.from(data), 0);
    return b;
  };

  /** Play once (or loop). Returns a handle with stop(). */
  DAL.playArray = function (data, opts = {}) {
    const ctx = DAL.ctx();
    const src = ctx.createBufferSource();
    src.buffer = DAL.toBuffer(data, opts.sr);
    src.loop = !!opts.loop;
    const g = ctx.createGain();
    g.gain.value = opts.gain == null ? 1 : opts.gain;
    src.connect(g).connect(ctx.destination);
    src.start(0, opts.offset || 0);
    return { stop: () => { try { src.stop(); } catch (e) {} }, src, gain: g };
  };

  /**
   * Player widget: a play/stop button that renders audio on demand.
   * opts.render() -> Float32Array | {l, r}   (called when play is pressed and on refresh())
   * opts.loop, opts.label, opts.sr, opts.onPosition(frac)
   */
  DAL.player = function (container, opts) {
    container = el(container);
    const btn = document.createElement('button');
    btn.className = opts.primary === false ? '' : 'primary';
    const label = opts.label || 'Play';
    btn.innerHTML = `▶ ${label}`;
    container.appendChild(btn);
    let handle = null, startedAt = 0, duration = 0, raf = 0, offset = 0;
    const api = { playing: false };
    function tick() {
      if (!api.playing) return;
      const ctx = DAL.ctx();
      const t = (ctx.currentTime - startedAt + offset);
      if (!opts.loop && t >= duration) { stop(); return; }
      if (opts.onPosition) opts.onPosition(duration ? (t % duration) / duration : 0, t % duration);
      raf = requestAnimationFrame(tick);
    }
    function start(off = 0) {
      const data = opts.render();
      if (!data) return;
      const ctx = DAL.ctx();
      duration = (data.l ? data.l.length : data.length) / (opts.sr || ctx.sampleRate);
      offset = off % Math.max(duration, 1e-6);
      handle = DAL.playArray(data, { loop: opts.loop, sr: opts.sr, gain: opts.gain, offset });
      startedAt = ctx.currentTime;
      api.playing = true;
      btn.classList.add('playing'); btn.innerHTML = `■ ${opts.stopLabel || 'Stop'}`;
      handle.src.onended = () => { if (handle && handle.src === this) {} };
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    }
    function stop() {
      if (handle) handle.stop();
      handle = null; api.playing = false;
      btn.classList.remove('playing'); btn.innerHTML = `▶ ${label}`;
      cancelAnimationFrame(raf);
      if (opts.onPosition) opts.onPosition(-1, 0);
      if (opts.onStop) opts.onStop();
    }
    btn.onclick = () => api.playing ? stop() : start(0);
    /** Re-render while playing (parameter change), keeping the play position. */
    api.refresh = () => {
      if (!api.playing) return;
      const ctx = DAL.ctx();
      const pos = (ctx.currentTime - startedAt + offset);
      if (handle) handle.stop();
      start(pos);
    };
    api.stop = stop; api.start = () => start(0); api.button = btn;
    return api;
  };

  /** Microphone input as a MediaStreamAudioSourceNode. */
  DAL.mic = async function () {
    const ctx = DAL.ctx();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    return ctx.createMediaStreamSource(stream);
  };

  /** Quick synth note (for keyboards). Returns stop(). */
  DAL.synthNote = function (midi, opts = {}) {
    const ctx = DAL.ctx();
    const osc = ctx.createOscillator();
    osc.type = opts.type || 'triangle';
    osc.frequency.value = DAL.midiToHz(midi);
    const g = ctx.createGain();
    const v = (opts.velocity == null ? 100 : opts.velocity) / 127;
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.25 * v, ctx.currentTime + 0.01);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    let stopped = false;
    return () => {
      if (stopped) return; stopped = true;
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      osc.stop(ctx.currentTime + 0.5);
    };
  };

  // ------------------------------------------------------------------ MIDI
  DAL.midiToHz = m => 440 * Math.pow(2, (m - 69) / 12);
  DAL.hzToMidi = f => 69 + 12 * Math.log2(f / 440);
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  DAL.noteName = m => NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1);
  DAL.webmidi = async function (onMessage) {
    if (!navigator.requestMIDIAccess) throw new Error('Web MIDI is not supported in this browser (Chrome and Edge support it).');
    const access = await navigator.requestMIDIAccess({ sysex: false });
    const hook = () => { for (const inp of access.inputs.values()) inp.onmidimessage = e => onMessage(Array.from(e.data), inp.name, e); };
    hook(); access.onstatechange = hook;
    return access;
  };

  /** On-screen piano keyboard. opts: low, high, onDown(midi), onUp(midi), labels */
  DAL.keyboard = function (container, opts = {}) {
    container = el(container);
    const low = opts.low == null ? 48 : opts.low, high = opts.high == null ? 72 : opts.high;
    const wrap = document.createElement('div'); wrap.className = 'kbd';
    const keys = {};
    const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
    for (let m = low; m <= high; m++) {
      if (isBlack(m)) continue;
      const k = document.createElement('div'); k.className = 'key'; k.dataset.midi = m;
      if (opts.labels !== false && m % 12 === 0) k.innerHTML = `<span class="lab">${DAL.noteName(m)}</span>`;
      wrap.appendChild(k); keys[m] = k;
      if (m + 1 <= high && isBlack(m + 1)) {
        const b = document.createElement('div'); b.className = 'key black'; b.dataset.midi = m + 1;
        k.appendChild(b); keys[m + 1] = b;
      }
    }
    container.appendChild(wrap);
    let active = null;
    const down = (m, vel) => { if (active != null) up(active); active = m; keys[m] && keys[m].classList.add('down'); opts.onDown && opts.onDown(m, vel == null ? 100 : vel); };
    const up = m => { keys[m] && keys[m].classList.remove('down'); if (active === m) active = null; opts.onUp && opts.onUp(m); };
    wrap.addEventListener('pointerdown', e => { const t = e.target.closest('.key'); if (!t) return; e.preventDefault(); const vel = Math.round(40 + 87 * Math.min(1, (e.offsetY / t.clientHeight))); down(+t.dataset.midi, vel); });
    wrap.addEventListener('pointerup', () => { if (active != null) up(active); });
    wrap.addEventListener('pointerleave', () => { if (active != null) up(active); });
    return { el: wrap, light: (m, on) => keys[m] && keys[m].classList.toggle('down', !!on), keys };
  };

  // ------------------------------------------------------------------ DSP
  DAL.sine = (freq, n, sr, amp = 1, phase = 0) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = amp * Math.sin(2 * Math.PI * freq * i / sr + phase); return o; };
  DAL.saw = (freq, n, sr, amp = 1) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { const p = (freq * i / sr) % 1; o[i] = amp * (2 * p - 1); } return o; };
  DAL.square = (freq, n, sr, amp = 1) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = amp * (((freq * i / sr) % 1) < 0.5 ? 1 : -1); return o; };
  DAL.noise = (n, amp = 1) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = amp * (Math.random() * 2 - 1); return o; };
  DAL.db = x => 20 * Math.log10(Math.max(1e-12, Math.abs(x)));
  DAL.fromDb = d => Math.pow(10, d / 20);
  DAL.rms = x => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, x.length)); };
  DAL.peak = x => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); return m; };
  DAL.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  DAL.mix = (a, b, ga = 1, gb = 1) => { const n = Math.max(a.length, b.length), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = (a[i] || 0) * ga + (b[i] || 0) * gb; return o; };
  DAL.normalize = (x, peak = 0.9) => { const p = DAL.peak(x) || 1; return x.map(v => v * peak / p); };
  DAL.hann = n => { const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); return w; };
  /** linear-interpolation resample by ratio (output rate / input rate) */
  DAL.resample = (x, ratio) => { const n = Math.floor(x.length * ratio), o = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i / ratio, k = Math.floor(p), f = p - k; o[i] = (x[k] || 0) * (1 - f) + (x[k + 1] || 0) * f; } return o; };

  /** Band-limited (windowed-sinc) resampling from srIn to srOut. opts.taps (half-width, default 32), opts.cutoff (fraction of the lower Nyquist, default 1). */
  DAL.sincResample = function (x, srIn, srOut, opts = {}) {
    const taps = opts.taps || 32, ratio = srOut / srIn;
    const fc = 0.5 * Math.min(1, ratio) * (opts.cutoff || 1); // cutoff relative to input rate
    const nOut = Math.floor(x.length * ratio), y = new Float32Array(nOut);
    const half = Math.ceil(taps / Math.min(1, ratio));
    for (let i = 0; i < nOut; i++) {
      const t = i / ratio, k0 = Math.floor(t);
      let acc = 0;
      for (let k = k0 - half + 1; k <= k0 + half; k++) {
        if (k < 0 || k >= x.length) continue;
        const d = t - k;
        const win = 0.5 + 0.5 * Math.cos(Math.PI * d / half);
        const s = d === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * d) / (Math.PI * d);
        acc += x[k] * s * win;
      }
      y[i] = acc;
    }
    return y;
  };
  /** Zero-order hold (staircase) and linear interpolation "reconstructions" for comparison. */
  DAL.holdResample = (x, srIn, srOut) => { const r = srOut / srIn, n = Math.floor(x.length * r), y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = x[Math.floor(i / r)]; return y; };
  DAL.linearResample = (x, srIn, srOut) => DAL.resample(x, srOut / srIn);

  /** In-place radix-2 FFT. re, im: Float32Array/Float64Array of power-of-two length. */
  DAL.fft = function (re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) {
          const a = i + j, b = a + len / 2;
          const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
  };
  DAL.ifft = function (re, im) { for (let i = 0; i < im.length; i++) im[i] = -im[i]; DAL.fft(re, im); const n = re.length; for (let i = 0; i < n; i++) { re[i] /= n; im[i] = -im[i] / n; } };
  /** Magnitude spectrum in dB (length N/2) of the first N samples (Hann window unless window:false). 0 dB = full-scale sine. */
  DAL.spectrumDb = function (x, N = 2048, opts = {}) {
    const re = new Float64Array(N), im = new Float64Array(N);
    const w = opts.window === false ? null : DAL.hann(N);
    const off = opts.offset || 0;
    let wsum = 0;
    for (let i = 0; i < N; i++) { const wi = w ? w[i] : 1; wsum += wi; re[i] = (x[off + i] || 0) * wi; }
    DAL.fft(re, im);
    const out = new Float32Array(N / 2);
    for (let k = 0; k < N / 2; k++) out[k] = 20 * Math.log10(Math.max(1e-9, 2 * Math.hypot(re[k], im[k]) / wsum));
    return out;
  };

  /** RBJ biquad coefficients. type: lowpass|highpass|bandpass|notch|peak|lowshelf|highshelf|allpass */
  DAL.biquad = function (type, f0, Q, gainDb, sr) {
    const A = Math.pow(10, (gainDb || 0) / 40), w0 = 2 * Math.PI * f0 / sr, cs = Math.cos(w0), sn = Math.sin(w0), al = sn / (2 * Q);
    let b0, b1, b2, a0, a1, a2;
    switch (type) {
      case 'lowpass': b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
      case 'highpass': b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
      case 'bandpass': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
      case 'notch': b0 = 1; b1 = -2 * cs; b2 = 1; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
      case 'allpass': b0 = 1 - al; b1 = -2 * cs; b2 = 1 + al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
      case 'peak': b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; break;
      case 'lowshelf': { const sA = 2 * Math.sqrt(A) * al; b0 = A * ((A + 1) - (A - 1) * cs + sA); b1 = 2 * A * ((A - 1) - (A + 1) * cs); b2 = A * ((A + 1) - (A - 1) * cs - sA); a0 = (A + 1) + (A - 1) * cs + sA; a1 = -2 * ((A - 1) + (A + 1) * cs); a2 = (A + 1) + (A - 1) * cs - sA; break; }
      case 'highshelf': { const sA = 2 * Math.sqrt(A) * al; b0 = A * ((A + 1) + (A - 1) * cs + sA); b1 = -2 * A * ((A - 1) + (A + 1) * cs); b2 = A * ((A + 1) + (A - 1) * cs - sA); a0 = (A + 1) - (A - 1) * cs + sA; a1 = 2 * ((A - 1) - (A + 1) * cs); a2 = (A + 1) - (A - 1) * cs - sA; break; }
      default: throw new Error('unknown biquad type ' + type);
    }
    return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, type, f0, Q, gainDb };
  };
  /** Frequency response magnitude in dB of a biquad at frequency f. */
  DAL.biquadResponseDb = function (c, f, sr) {
    const w = 2 * Math.PI * f / sr;
    const c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
    const nr = c.b0 + c.b1 * c1 + c.b2 * c2, ni = -(c.b1 * s1 + c.b2 * s2);
    const dr = 1 + c.a1 * c1 + c.a2 * c2, di = -(c.a1 * s1 + c.a2 * s2);
    return 20 * Math.log10(Math.max(1e-9, Math.hypot(nr, ni) / Math.hypot(dr, di)));
  };
  /** Process x through a biquad (direct form I). */
  DAL.biquadProcess = function (c, x) {
    const y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let n = 0; n < x.length; n++) {
      const v = c.b0 * x[n] + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
      x2 = x1; x1 = x[n]; y2 = y1; y1 = v; y[n] = v;
    }
    return y;
  };
  /** log-spaced frequency axis */
  DAL.logFreqs = (n, fmin = 20, fmax = 20000) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = fmin * Math.pow(fmax / fmin, i / (n - 1)); return o; };

  // ------------------------------------------------------------------ drawing
  const CSS = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  DAL.color = { in: () => CSS('--in'), out: () => CSS('--out'), err: () => CSS('--err'), ok: () => CSS('--ok'), acc: () => CSS('--acc'), muted: () => CSS('--muted'), grid: () => CSS('--grid'), text: () => CSS('--text') };

  /** Hi-DPI canvas wrapper. draw(ctx, w, h) is called on resize and on .redraw(). */
  DAL.canvas = function (target, opts = {}) {
    const c = el(target);
    c.classList.add('plot');
    const ctx = c.getContext('2d');
    const api = { el: c, ctx, w: 0, h: 0 };
    let draw = opts.draw || null;
    function fit() {
      const dpr = window.devicePixelRatio || 1;
      const w = c.clientWidth || 600, h = opts.height || c.clientHeight || 220;
      c.style.height = h + 'px';
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      api.w = w; api.h = h;
    }
    api.redraw = () => { fit(); ctx.clearRect(0, 0, api.w, api.h); if (draw) draw(ctx, api.w, api.h, api); };
    api.setDraw = fn => { draw = fn; api.redraw(); };
    new ResizeObserver(() => api.redraw()).observe(c);
    window.addEventListener('resize', () => api.redraw());
    fit();
    if (draw) api.redraw();
    return api;
  };

  /** Draw a time-domain signal in box {x,y,w,h}. opts: color, min, max, lineWidth, dots, stems, step (draw as staircase), fill */
  DAL.drawWave = function (ctx, data, box, opts = {}) {
    const n = data.length; if (!n) return;
    const min = opts.min == null ? -1 : opts.min, max = opts.max == null ? 1 : opts.max;
    const sy = v => box.y + box.h - (v - min) / (max - min) * box.h;
    const sx = i => box.x + (opts.centerDots ? (i + 0.5) : i) / (opts.centerDots ? n : Math.max(1, n - 1)) * box.w;
    const y0 = sy(0);
    ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
    ctx.strokeStyle = opts.color || DAL.color.in(); ctx.fillStyle = opts.color || DAL.color.in(); ctx.lineWidth = opts.lineWidth || 1.6;
    if (opts.stems || opts.dots) {
      for (let i = 0; i < n; i++) {
        const x = sx(i), y = sy(data[i]);
        if (opts.stems) { ctx.globalAlpha = .6; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y); ctx.stroke(); ctx.globalAlpha = 1; }
        if (opts.dots) { ctx.beginPath(); ctx.arc(x, y, opts.dotRadius || 3, 0, Math.PI * 2); ctx.fill(); }
      }
    } else if (opts.step) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) { const x = sx(i), y = sy(data[i]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); ctx.lineTo(sx(i + 1), y); }
      ctx.stroke();
    } else {
      const step = Math.max(1, Math.floor(n / (box.w * 2)));
      ctx.beginPath();
      if (step > 1) {
        // min/max envelope for long signals
        for (let px = 0; px < box.w; px++) {
          const i0 = Math.floor(px / box.w * n), i1 = Math.min(n, Math.floor((px + 1) / box.w * n) + 1);
          let lo = Infinity, hi = -Infinity;
          for (let i = i0; i < i1; i++) { if (data[i] < lo) lo = data[i]; if (data[i] > hi) hi = data[i]; }
          if (lo === Infinity) continue;
          ctx.moveTo(box.x + px, sy(hi)); ctx.lineTo(box.x + px, sy(lo) + 0.5);
        }
        ctx.stroke();
      } else {
        for (let i = 0; i < n; i++) { const x = sx(i), y = sy(data[i]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
      }
      if (opts.fill) { ctx.globalAlpha = .15; ctx.lineTo(sx(n - 1), y0); ctx.lineTo(sx(0), y0); ctx.fill(); ctx.globalAlpha = 1; }
    }
    ctx.restore();
  };
  /** Draw a continuous function fn(x) over [xmin,xmax] mapped to box. */
  DAL.drawCurve = function (ctx, fn, box, opts = {}) {
    const xmin = opts.xmin == null ? 0 : opts.xmin, xmax = opts.xmax == null ? 1 : opts.xmax;
    const ymin = opts.ymin == null ? -1 : opts.ymin, ymax = opts.ymax == null ? 1 : opts.ymax;
    ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
    ctx.strokeStyle = opts.color || DAL.color.in(); ctx.lineWidth = opts.lineWidth || 1.6;
    if (opts.dash) ctx.setLineDash(opts.dash);
    ctx.beginPath();
    const steps = opts.steps || Math.ceil(box.w);
    for (let i = 0; i <= steps; i++) {
      const x = xmin + (xmax - xmin) * i / steps;
      let y = fn(x); if (!isFinite(y)) continue;
      const px = box.x + i / steps * box.w, py = box.y + box.h - (y - ymin) / (ymax - ymin) * box.h;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke(); ctx.restore();
  };
  DAL.drawGrid = function (ctx, box, opts = {}) {
    ctx.save(); ctx.strokeStyle = opts.color || DAL.color.grid(); ctx.lineWidth = 1;
    const rows = opts.rows == null ? 4 : opts.rows, cols = opts.cols == null ? 8 : opts.cols;
    ctx.beginPath();
    for (let r = 0; r <= rows; r++) { const y = Math.round(box.y + r / rows * box.h) + .5; ctx.moveTo(box.x, y); ctx.lineTo(box.x + box.w, y); }
    for (let c = 0; c <= cols; c++) { const x = Math.round(box.x + c / cols * box.w) + .5; ctx.moveTo(x, box.y); ctx.lineTo(x, box.y + box.h); }
    ctx.stroke();
    if (opts.zero !== false) { ctx.strokeStyle = opts.zeroColor || '#3a4458'; ctx.beginPath(); const y = Math.round(box.y + box.h / 2) + .5; ctx.moveTo(box.x, y); ctx.lineTo(box.x + box.w, y); ctx.stroke(); }
    ctx.restore();
  };
  DAL.text = function (ctx, s, x, y, opts = {}) {
    ctx.save(); ctx.fillStyle = opts.color || DAL.color.muted(); ctx.font = (opts.size || 11) + 'px ' + (opts.mono ? CSS('--mono') : CSS('--sans'));
    ctx.textAlign = opts.align || 'left'; ctx.textBaseline = opts.baseline || 'alphabetic'; ctx.fillText(s, x, y); ctx.restore();
  };
  /** Draw a spectrum (dB array, bins 0..N/2) on a log frequency axis. opts: sr, dbMin, dbMax, color, fmin, fmax, fill, labels */
  DAL.drawSpectrum = function (ctx, db, box, opts = {}) {
    const sr = opts.sr || DAL.sr(), fmin = opts.fmin || 20, fmax = opts.fmax || Math.min(20000, sr / 2);
    const dbMin = opts.dbMin == null ? -90 : opts.dbMin, dbMax = opts.dbMax == null ? 0 : opts.dbMax;
    const N2 = db.length, binHz = (sr / 2) / N2;
    const fx = f => box.x + Math.log(f / fmin) / Math.log(fmax / fmin) * box.w;
    const dy = d => box.y + box.h - (DAL.clamp(d, dbMin, dbMax) - dbMin) / (dbMax - dbMin) * box.h;
    ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
    if (opts.labels !== false) {
      ctx.strokeStyle = DAL.color.grid(); ctx.lineWidth = 1;
      [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(f => { if (f < fmin || f > fmax) return; const x = Math.round(fx(f)) + .5; ctx.beginPath(); ctx.moveTo(x, box.y); ctx.lineTo(x, box.y + box.h); ctx.stroke(); DAL.text(ctx, f >= 1000 ? (f / 1000) + 'k' : f, x + 3, box.y + box.h - 4); });
      for (let d = dbMax; d > dbMin; d -= (opts.dbStep || 20)) { const y = Math.round(dy(d)) + .5; ctx.beginPath(); ctx.moveTo(box.x, y); ctx.lineTo(box.x + box.w, y); ctx.stroke(); DAL.text(ctx, d + ' dB', box.x + 4, y < box.y + 14 ? y + 12 : y - 3); }
    }
    ctx.strokeStyle = opts.color || DAL.color.in(); ctx.fillStyle = opts.color || DAL.color.in(); ctx.lineWidth = opts.lineWidth || 1.5;
    ctx.beginPath();
    let started = false;
    for (let px = 0; px <= box.w; px++) {
      const f0 = fmin * Math.pow(fmax / fmin, px / box.w), f1 = fmin * Math.pow(fmax / fmin, (px + 1) / box.w);
      let k0 = Math.floor(f0 / binHz), k1 = Math.max(k0 + 1, Math.ceil(f1 / binHz));
      let m = -Infinity;
      for (let k = k0; k < k1 && k < N2; k++) m = Math.max(m, db[k]);
      if (m === -Infinity) { if (k0 < N2) m = db[k0]; else continue; }
      const x = box.x + px, y = dy(m);
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (opts.fill) { ctx.globalAlpha = .18; ctx.lineTo(box.x + box.w, box.y + box.h); ctx.lineTo(box.x, box.y + box.h); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
  };

  // ------------------------------------------------------------------ widgets
  function el(x) { return typeof x === 'string' ? document.querySelector(x) : x; }
  DAL.el = el;
  DAL.h = function (tag, attrs = {}, html = '') { const e = document.createElement(tag); for (const k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k.startsWith('on')) e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); } e.innerHTML = html; return e; };

  /** Slider control. Returns object with .value, .set(v), .el */
  DAL.slider = function (container, o) {
    container = el(container);
    const wrap = DAL.h('div', { class: 'ctl' });
    const fmt = o.fmt || (v => (o.step && o.step < 1 ? (+v).toFixed(Math.max(0, -Math.floor(Math.log10(o.step)))) : v) + (o.unit ? ' ' + o.unit : ''));
    wrap.innerHTML = `<div class="lab"><span>${o.label}</span><span class="val"></span></div>`;
    const inp = DAL.h('input', { type: 'range', min: o.min, max: o.max, step: o.step || 1 });
    inp.value = o.value;
    wrap.appendChild(inp);
    if (o.width) wrap.style.minWidth = o.width + 'px';
    container.appendChild(wrap);
    const val = wrap.querySelector('.val');
    const api = { el: wrap, input: inp, get value() { return +inp.value; }, set(v) { inp.value = v; val.textContent = fmt(+inp.value); }, setLabel(s) { wrap.querySelector('.lab span').textContent = s; } };
    inp.addEventListener('input', () => { val.textContent = fmt(+inp.value); o.onChange && o.onChange(+inp.value, api); });
    inp.addEventListener('change', () => { o.onCommit && o.onCommit(+inp.value, api); });
    val.textContent = fmt(+inp.value);
    return api;
  };
  DAL.select = function (container, o) {
    container = el(container);
    const wrap = DAL.h('div', { class: 'ctl' }, `<div class="lab"><span>${o.label}</span></div>`);
    const sel = DAL.h('select');
    (o.options || []).forEach(opt => { const v = typeof opt === 'string' ? opt : opt.value, l = typeof opt === 'string' ? opt : opt.label; const e = DAL.h('option', { value: v }, l); if (v == o.value) e.selected = true; sel.appendChild(e); });
    wrap.appendChild(sel); container.appendChild(wrap);
    sel.addEventListener('change', () => o.onChange && o.onChange(sel.value));
    return { el: wrap, select: sel, get value() { return sel.value; }, set(v) { sel.value = v; } };
  };
  DAL.toggle = function (container, o) {
    container = el(container);
    const wrap = DAL.h('label', { class: 'ctl toggle' });
    const inp = DAL.h('input', { type: 'checkbox' }); inp.checked = !!o.value;
    wrap.appendChild(inp); wrap.appendChild(DAL.h('span', {}, o.label)); container.appendChild(wrap);
    inp.addEventListener('change', () => o.onChange && o.onChange(inp.checked));
    return { el: wrap, input: inp, get value() { return inp.checked; }, set(v) { inp.checked = v; } };
  };
  DAL.button = function (container, label, onClick, cls = '') { container = el(container); const b = DAL.h('button', { class: cls }, label); b.onclick = onClick; container.appendChild(b); return b; };
  /** Radio-style button group. */
  DAL.buttons = function (container, o) {
    container = el(container);
    const wrap = DAL.h('div', { class: 'btnrow' });
    if (o.label) wrap.appendChild(DAL.h('span', { class: 'muted small' }, o.label));
    const btns = {};
    let cur = o.value;
    (o.options || []).forEach(opt => {
      const v = typeof opt === 'string' ? opt : opt.value, l = typeof opt === 'string' ? opt : opt.label;
      const b = DAL.h('button', { class: 'small' + (v == cur ? ' active' : '') }, l);
      b.onclick = () => { cur = v; Object.values(btns).forEach(x => x.classList.remove('active')); b.classList.add('active'); o.onChange && o.onChange(v); };
      btns[v] = b; wrap.appendChild(b);
    });
    container.appendChild(wrap);
    return { el: wrap, get value() { return cur; }, set(v) { cur = v; Object.entries(btns).forEach(([k, b]) => b.classList.toggle('active', k == v)); } };
  };
  /** Sample chooser (select of embedded samples). o.value, o.onChange(name), o.include (array) or o.exclude */
  DAL.sampleSelect = function (container, o = {}) {
    let names = o.include || DAL.sampleNames();
    if (o.exclude) names = names.filter(n => !o.exclude.includes(n));
    const options = names.map(n => ({ value: n, label: n.replace(/_/g, ' ') }));
    if (o.extra) options.push(...o.extra);
    return DAL.select(container, { label: o.label || 'Sound', options, value: o.value || names[0], onChange: o.onChange });
  };
  DAL.readout = function (container, html) { container = el(container); let r = container.classList.contains('readout') ? container : container.querySelector('.readout'); if (!r) { r = DAL.h('div', { class: 'readout' }); container.appendChild(r); } r.innerHTML = html; return r; };

  // ------------------------------------------------------------------ formatting
  DAL.fmt = {
    hz: f => f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 1 : 2) + ' kHz' : f.toFixed(f < 10 ? 2 : f < 100 ? 1 : 0) + ' Hz',
    ms: t => t >= 1000 ? (t / 1000).toFixed(2) + ' s' : t.toFixed(t < 10 ? 2 : 1) + ' ms',
    db: d => (d > 0 ? '+' : '') + d.toFixed(1) + ' dB',
    bytes: b => b >= 1e9 ? (b / 1e9).toFixed(2) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(2) + ' MB' : b >= 1e3 ? (b / 1e3).toFixed(1) + ' kB' : b + ' B',
    num: (n, d = 3) => (+n).toFixed(d),
    bin: (v, bits) => { let s = (v >>> 0).toString(2); if (bits) s = s.padStart(bits, '0').slice(-bits); return s; },
    hex: (v, digits = 2) => (v >>> 0).toString(16).toUpperCase().padStart(digits, '0'),
    hexBytes: u8 => Array.from(u8).map(b => DAL.fmt.hex(b)).join(' '),
  };

  // ------------------------------------------------------------------ boot
  document.addEventListener('DOMContentLoaded', buildChrome);
})();
