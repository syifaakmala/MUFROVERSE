/* Original MUFROVERSE menu score and interaction sounds, synthesized in the browser. */
(() => {
  'use strict';
  const storageKey = 'mufroverse:audio:v1';
  const defaults = { music: 32, effects: 65, arabic: 90 };
  let settings = {};
  function readSettings() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
    for (const [channel, volume] of Object.entries(defaults)) {
      const value = saved[channel];
      settings[channel] = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : volume;
      settings[channel + 'Muted'] = saved[channel + 'Muted'] === true;
    }
  }
  readSettings();
  const volume = channel => settings[channel + 'Muted'] ? 0 : settings[channel] / 100;
  let ctx, musicBus, effectsBus, arabicBus, activated = false;
  let sequence = 0, stopVoice = null, stopEffect = null, currentElement = null;
  let musicTimer = 0, nextBeat = 0, beat = 0, playingMusic = false;
  const assets = new Map();
  const environment = document.getElementById('planetEnvironment');
  const orbit = document.getElementById('orbitExperience');
  const inGame = () => !environment || !environment.hidden || !!environment.querySelector('iframe') || orbit?.classList.contains('is-entering');
  const musicEligible = () => activated && !document.hidden && !inGame() && volume('music') > 0;
  function ensureContext() {
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      try {
        ctx = new AudioCtor();
        const bus = () => { const gain = ctx.createGain(); gain.connect(ctx.destination); return gain; };
        musicBus = bus(); musicBus.gain.value = 0;
        effectsBus = bus(); effectsBus.gain.value = volume('effects');
        arabicBus = bus(); arabicBus.gain.value = volume('arabic');
      } catch { ctx = null; }
    }
    return ctx;
  }
  function ramp(param, value, seconds) {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(value, now + seconds);
  }
  function tone(bus, hz, when, duration, amplitude, shape = 'sine', attack = .012) {
    const oscillator = ctx.createOscillator(), envelope = ctx.createGain();
    oscillator.type = shape; oscillator.frequency.value = hz;
    envelope.gain.setValueAtTime(.0001, when);
    envelope.gain.exponentialRampToValueAtTime(amplitude, when + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, when + duration);
    oscillator.connect(envelope); envelope.connect(bus);
    oscillator.start(when); oscillator.stop(when + duration + .015);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    return oscillator;
  }
  // Eight-bar open-voiced score in D major, with a sparse bell melody.
  const chords = [[50,57,64,66],[47,54,62,66],[43,55,59,66],[45,52,62,64]];
  const melody = [74,0,0,69,0,0,73,0, 71,0,0,0,66,0,69,0, 67,0,74,0,0,0,71,0, 69,0,0,73,0,0,0,0];
  const frequency = midi => 440 * Math.pow(2,(midi - 69) / 12);
  function pumpMusic() {
    if (!playingMusic || ctx.state !== 'running') return;
    if (nextBeat < ctx.currentTime - .25) nextBeat = ctx.currentTime + .06;
    while (nextBeat < ctx.currentTime + .35) {
      const bar = Math.floor(beat / 8) % chords.length;
      if (beat % 8 === 0) {
        for (const midi of chords[bar]) tone(musicBus,frequency(midi),nextBeat,3.8,.08,'sine',.7);
      }
      const note = melody[beat % melody.length];
      if (note) {
        tone(musicBus,frequency(note),nextBeat,1.05,.066,'sine',.02);
        tone(musicBus,frequency(note + 12),nextBeat,.57,.016,'sine',.015);
      }
      beat++; nextBeat += .49;
    }
  }
  function syncMusic() {
    if (!ctx) return;
    const wanted = musicEligible() && ctx.state === 'running';
    if (wanted === playingMusic) return;
    playingMusic = wanted;
    if (wanted) {
      ramp(musicBus.gain,volume('music'),.7);
      nextBeat = ctx.currentTime + .06; beat = 0;
      pumpMusic(); musicTimer = window.setInterval(pumpMusic,160);
    } else {
      clearInterval(musicTimer); musicTimer = 0; ramp(musicBus.gain,0,.95);
    }
  }
  function unlock() {
    activated = true;
    if (!ensureContext()) return;
    if (ctx.state !== 'running') ctx.resume().then(syncMusic).catch(() => {});
    syncMusic();
  }
  for (const e of ['pointerdown','keydown']) document.addEventListener(e,unlock,{capture:true,passive:true});
  function cancel() {
    sequence++;
    if (stopEffect) stopEffect();
    if (stopVoice) stopVoice();
  }
  function makeAsset(url) {
    let entry = assets.get(url);
    if (entry) { assets.delete(url); assets.set(url,entry); return entry; }
    if (assets.size >= 24) {
      const key = assets.keys().next().value;
      assets.delete(key);
    }
    entry = { buffer: null, element: null };
    assets.set(url,entry);
    // The element also works when an extracted copy runs directly from disk.
    if (ctx && location.protocol !== 'file:') {
      const controller = new AbortController();
      const deadline = setTimeout(() => controller.abort(),6500);
      entry.ready = fetch(url,{signal:controller.signal}).then(response => {
        if (!response.ok) throw new Error('Audio unavailable');
        return response.arrayBuffer();
      }).then(data => ctx.decodeAudioData(data)).then(buffer => { entry.buffer = buffer; }).catch(() => {}).finally(() => clearTimeout(deadline));
    } else {
      entry.element = new Audio(url); entry.element.preload = 'auto'; entry.element.load();
    }
    return entry;
  }
  const warmQueue=new Set();let warming=0;
  function warm(){
    while(warming<2 && warmQueue.size){
      const url=warmQueue.values().next().value;warmQueue.delete(url);
      if(assets.has(url))continue;
      const entry=makeAsset(url);
      if(entry.ready){warming++;entry.ready.finally(()=>{warming--;warm();});}
    }
  }
  function prime(urls){
    for(const url of urls)if(url&&!assets.has(url))warmQueue.add(url);
    warm();
  }
  async function pronounce(url, ticket) {
    if (ticket !== sequence) return false;
    warmQueue.delete(url);
    const asset = makeAsset(url);
    if (asset.ready && !asset.buffer) await asset.ready;
    if (ticket !== sequence) return false;
    return new Promise(resolve => {
      let source, element, timer, ended = false;
      function finish(ok) {
        if (ended) return;
        ended = true; clearTimeout(timer);
        if (source) { source.onended = null; try { source.stop(); } catch {} source.disconnect(); }
        if (element) {
          element.onended = element.onerror = null; element.pause();
          if (currentElement === element) currentElement = null;
        }
        if (stopVoice === onCancel) stopVoice = null;
        resolve(ok);
      }
      const onCancel = () => finish(false);
      stopVoice = onCancel;
      if (asset.buffer && ctx?.state === 'running') {
        source = ctx.createBufferSource(); source.buffer = asset.buffer;
        source.connect(arabicBus); source.onended = () => finish(true); source.start();
        timer = setTimeout(() => finish(false),(asset.buffer.duration + 3) * 1000);
      } else {
        element = asset.element || (asset.element = new Audio(url));
        currentElement = element;
        try { element.currentTime = 0; } catch {}
        element.volume = volume('arabic'); element.muted = volume('arabic') === 0;
        element.onended = () => finish(true); element.onerror = () => finish(false);
        timer = setTimeout(() => finish(false),12000);
        element.play().catch(() => finish(false));
      }
    });
  }
  const cues = {
    success:[[659,0,.08],[988,.065,.12]],
    gameComplete:[[523,0,.12],[659,.105,.13],[784,.22,.15],[1047,.36,.34]],
    guardian:[[659,0,.085],[880,.06,.095],[1175,.12,.14]],
    wrong:[[277,0,.08],[220,.06,.12]],
    capture:[[740,0,.065],[1110,.05,.11]],
    achievement:[[587,0,.13],[740,.09,.14],[880,.19,.15],[1175,.31,.31]]
  };
  function playCue(kind) {
    const notes = cues[kind];
    if (!notes || !ctx || ctx.state !== 'running' || !volume('effects')) return Promise.resolve();
    return new Promise(resolve => {
      const start = ctx.currentTime;
      const sources = notes.map(([hz,at,duration]) => tone(effectsBus,hz,start + at,duration,.16,kind === 'wrong' ? 'triangle' : 'sine'));
      const last = sources[sources.length - 1], clearLast = last.onended;
      let timer, finished = false;
      function end() {
        if (finished) return;
        finished = true; clearTimeout(timer);
        if (stopEffect === stop) stopEffect = null;
        resolve();
      }
      function stop() {
        for (const source of sources) { try { source.stop(); } catch {} }
        end();
      }
      last.onended = () => { clearLast(); end(); };
      stopEffect = stop;
      const [,at,duration] = notes[notes.length - 1];
      timer = setTimeout(end, (at + duration) * 1000 + 250);
    });
  }
  function speak(url) { cancel(); return pronounce(url,sequence); }
  async function correct(url, guardian) {
    cancel(); const ticket = sequence;
    makeAsset(url);
    await playCue(guardian ? 'guardian' : 'success');
    return pronounce(url,ticket);
  }
  function effect(kind) { cancel(); return playCue(kind); }
  function effectSequence(kinds) {
    cancel();const ticket=sequence;
    return (async()=>{for(const kind of (kinds||[])){if(ticket!==sequence)return;await playCue(kind);}})();
  }

  const trigger = document.createElement('button'), panel = document.createElement('dialog');
  trigger.type = 'button'; trigger.className = 'muf-audio-toggle'; trigger.title = 'Pengaturan audio';
  trigger.setAttribute('aria-label','Pengaturan audio'); trigger.setAttribute('aria-haspopup','dialog');
  trigger.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/></svg>';
  panel.className = 'muf-audio-dialog'; panel.setAttribute('aria-labelledby','mufAudioTitle');
  panel.innerHTML = '<header><h2 id="mufAudioTitle">Pengaturan audio</h2><button type="button" aria-label="Tutup pengaturan audio">×</button></header>';
  const close = panel.querySelector('button');
  const controls = {};
  function applySettings() {
    if (ctx) {
      ramp(effectsBus.gain,volume('effects'),.025); ramp(arabicBus.gain,volume('arabic'),.025);
      if (playingMusic && musicEligible()) ramp(musicBus.gain,volume('music'),.08);
    }
    if (currentElement) { currentElement.volume = volume('arabic'); currentElement.muted = volume('arabic') === 0; }
    for (const [channel,ui] of Object.entries(controls)) {
      ui.slider.value = settings[channel]; ui.value.textContent = settings[channel] + '%';
      ui.mute.checked = settings[channel + 'Muted'];
    }
    syncMusic();
  }
  function saveSettings() {
    try { localStorage.setItem(storageKey,JSON.stringify(settings)); } catch {}
    applySettings();
  }
  for (const [channel,label] of Object.entries({ music:'Musik latar', effects:'Efek permainan', arabic:'Pelafalan Arab' })) {
    const row = document.createElement('div'); row.className = 'muf-audio-row';
    row.innerHTML = '<label class="muf-channel-name"></label><output></output><input type="range" min="0" max="100" step="1"><label class="muf-audio-mute"><input type="checkbox"> Senyap</label>';
    const name = row.querySelector('label'), value = row.querySelector('output');
    const slider = row.querySelector('[type=range]'), mute = row.querySelector('[type=checkbox]');
    slider.id = 'muf-audio-' + channel; name.htmlFor = slider.id; name.textContent = label;
    mute.setAttribute('aria-label','Senyapkan '+label);
    slider.addEventListener('input',() => { settings[channel] = Number(slider.value); saveSettings(); });
    mute.addEventListener('change',() => { settings[channel + 'Muted'] = mute.checked; saveSettings(); });
    controls[channel] = { slider, value, mute }; panel.append(row);
  }
  const host = document.currentScript?.dataset.audioHost;
  (document.querySelector(host || 'body') || document.body).append(trigger,panel);
  trigger.addEventListener('click',() => { unlock(); panel.showModal(); });
  close.addEventListener('click',() => panel.close());
  panel.addEventListener('click', e => { if(e.target === panel) {
    const r = panel.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
  } });
  if (environment) {
    const sync = () => { trigger.hidden = inGame(); syncMusic(); };
    new MutationObserver(sync).observe(environment,{childList:true,attributes:true,attributeFilter:['hidden']});
    if (orbit) new MutationObserver(sync).observe(orbit,{attributes:true,attributeFilter:['class']});
    sync();
  }
  window.addEventListener('storage', e => { if (e.key === storageKey || e.key === null) { readSettings(); applySettings(); } });
  document.addEventListener('visibilitychange',() => { if (document.hidden) cancel(); syncMusic(); });
  window.addEventListener('pagehide',() => { cancel(); activated = false; syncMusic(); });
  applySettings();
  window.MufroAudio = { prime, speak, correct, effect, effectSequence, stop(){warmQueue.clear();cancel();} };
})();
