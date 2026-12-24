/* Glass Canopy plays only in the outer document. The original game cues use Web Audio. */
(() => {
  'use strict';
  const storageKey = 'mufroverse:audio:v1';
  const defaults = { music: 67, effects: 84, arabic: 100 };
  let settings = {};
  function readSettings() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
    for (const [channel, volume] of Object.entries(defaults)) {
      let value = saved[channel];
      if(!saved.mixV6 && value===({music:32,effects:65,arabic:90})[channel])value=volume;
      settings[channel] = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : volume;
      settings[channel + 'Muted'] = saved[channel + 'Muted'] === true;
    }
  }
  readSettings();
  const volume = channel => settings[channel + 'Muted'] ? 0 : settings[channel] / 100;
  let ctx, musicBus, effectsBus, arabicBus, activated = false;
  let sequence = 0, stopVoice = null, stopEffect = null, currentElement = null;
  let refreshMeter=null;
  let wanted=false, pendingPlay=false, musicNode=null;
  const assets = new Map();
  const environment = document.getElementById('planetEnvironment');
  const orbit = document.getElementById('orbitExperience');
  const inGame = () => !environment || !environment.hidden || !!environment.querySelector('iframe') || orbit?.classList.contains('is-entering');
  // Keep a single score in the host. Even local file frames can signal a mix change.
  const hosted = parent!==window && new URLSearchParams(location.search).get('host')==='galaxy';
  const music=hosted?null:new Audio(new URL('../../audio/Glass_Canopy.mp3',document.currentScript.src).href);
  if(music){music.loop=true;music.preload='auto';music.id='ambientTrack';document.body.append(music);}
  let playingGame=false;
  const level = () => volume('music') * .38 * (playingGame ? .63 : 1);
  const musicEligible = () => activated && !document.hidden && !hosted && volume('music') > 0;
  function mix(active) {
    playingGame=!!active;
    if(hosted)parent.postMessage({kind:'mufro:mix',active:playingGame},'*');
    syncMusic(.45);
  }
  if(environment) window.addEventListener('message',e=>{
    if(!e.source || e.source!==environment.querySelector('iframe')?.contentWindow)return;
    if(e.data?.kind==='mufro:mix')mix(e.data.active);
    if(e.data?.kind==='mufro:unlock')unlock();
    if(e.data?.kind==='mufro:volume'){
      const m=e.data.music;
      if(Number.isFinite(m)){settings.music=Math.min(100,Math.max(0,m));settings.musicMuted=!!e.data.muted;applySettings();}
    }
  });
  function ensureContext() {
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      try {
        ctx = new AudioCtor();
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-6;limiter.knee.value=5;limiter.ratio.value=10;limiter.attack.value=.003;limiter.release.value=.19;
        limiter.connect(ctx.destination);
        const bus = () => { const gain = ctx.createGain(); gain.connect(limiter); return gain; };
        musicBus = bus(); musicBus.gain.value = 0;
        if(music && location.protocol!=='file:'){
          try{musicNode=ctx.createMediaElementSource(music);musicNode.connect(musicBus);music.volume=1}catch{}
        }
        effectsBus = bus(); effectsBus.gain.value = volume('effects')*1.5;
        arabicBus = bus(); arabicBus.gain.value = volume('arabic')*1.24;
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
  function syncMusic(fade=.1){
    if(!music)return;
    wanted=musicEligible();
    const gain=wanted?level():0;
    if(musicNode)ramp(musicBus.gain,gain,typeof fade==='number'?fade:.1);
    else music.volume=gain;
    if(!wanted){music.pause();return;}
    if(music.paused&&!pendingPlay){
      pendingPlay=true;
      music.play().catch(()=>{}).finally(()=>{pendingPlay=false;if(!wanted)music.pause()});
    }
  }
  function unlock() {
    if(activated&&ctx?.state==='running'&&(!music||!music.paused||!volume('music')))return;
    if(hosted)parent.postMessage({kind:'mufro:unlock'},'*');
    activated = true;
    if (!ensureContext()){syncMusic();return;}
    if (ctx.state !== 'running') ctx.resume().then(syncMusic).catch(() => {});
    syncMusic();
  }
  for (const e of ['pointerdown','pointerup','keydown']) document.addEventListener(e,unlock,{capture:true,passive:true});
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
      let source, element, timer, startedAt=0, playing=false, ended=false;
      const meter=window.createMufroVoiceMeter?.(url,()=>element?element.currentTime:ctx.currentTime-startedAt);
      function syncMeter(){
        const audible=!ended && !document.hidden && volume('arabic')>0 &&
          (element ? playing && !element.paused && !element.muted && element.volume>0 :
                     source && ctx.state==='running');
        meter?.set(!!audible);
      }
      function mediaPlaying(){playing=true;syncMeter()}
      function mediaSilent(){playing=false;syncMeter()}
      if(meter)refreshMeter=syncMeter;
      function finish(ok) {
        if (ended) return;
        ended=true;clearTimeout(timer);
        meter?.set(false);
        if(refreshMeter===syncMeter)refreshMeter=null;
        if(source&&meter)ctx.removeEventListener('statechange',syncMeter);
        if (source) { source.onended = null; try { source.stop(); } catch {} source.disconnect(); }
        if (element) {
          element.onplaying=element.onwaiting=element.onpause=element.onseeking=element.onvolumechange=null;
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
        source.connect(arabicBus); source.onended = () => finish(true);
        startedAt=ctx.currentTime;
        try { source.start(startedAt); } catch { finish(false);return; }
        if(meter){ctx.addEventListener('statechange',syncMeter);syncMeter();}
        timer = setTimeout(() => finish(false),(asset.buffer.duration + 3) * 1000);
      } else {
        element = asset.element || (asset.element = new Audio(url));
        currentElement = element;
        try { element.currentTime = 0; } catch {}
        element.volume = volume('arabic'); element.muted = volume('arabic') === 0;
        element.onended = () => finish(true); element.onerror = () => finish(false);
        if(meter){
          element.onplaying=mediaPlaying;
          element.onwaiting=element.onpause=element.onseeking=mediaSilent;
          element.onvolumechange=syncMeter;
        }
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
      ramp(effectsBus.gain,volume('effects')*1.5,.025); ramp(arabicBus.gain,volume('arabic')*1.24,.025);

    }
    if (currentElement) { currentElement.volume = volume('arabic'); currentElement.muted = volume('arabic') === 0; }
    refreshMeter?.();
    for (const [channel,ui] of Object.entries(controls)) {
      ui.slider.value = settings[channel]; ui.value.textContent = settings[channel] + '%';
      ui.mute.checked = settings[channel + 'Muted'];
    }
    syncMusic();
  }
  function saveSettings() {
    settings.mixV6=true;
    if(hosted)parent.postMessage({kind:'mufro:volume',music:settings.music,muted:settings.musicMuted},'*');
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
    const sync = () => { trigger.hidden = inGame();if(!inGame()&&playingGame)mix(false); syncMusic(); };
    new MutationObserver(sync).observe(environment,{childList:true,attributes:true,attributeFilter:['hidden']});
    if (orbit) new MutationObserver(sync).observe(orbit,{attributes:true,attributeFilter:['class']});
    sync();
  }
  window.addEventListener('storage', e => { if (e.key === storageKey || e.key === null) { readSettings(); applySettings(); } });
  document.addEventListener('visibilitychange',() => { if (document.hidden) cancel(); syncMusic(); });
  window.addEventListener('pagehide',() => { cancel(); activated = false; syncMusic(); });
  // Try the landing page immediately. A blocked play is retried on user activation.
  if(music && location.protocol==='file:')activated=true;
  applySettings();
  if(music && location.protocol!=='file:'){
    ensureContext();activated=true;
    if(!ctx||ctx.state==='running')syncMusic();
  }
  window.MufroAudio = { mix, prime, speak, correct, effect, effectSequence, stop(){warmQueue.clear();cancel();} };
})();
