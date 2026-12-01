(() => {
  'use strict';
  const PLANETS = [
    ['fruits','Fruits Planet'],['animals','Animal Planet'],['family-home','Family & Home Planet'],
    ['school','School Planet'],['food','Food Planet'],['professions','Profession Planet'],
    ['places','Places Planet'],['time-days','Time & Days Planet'],['numbers','Numbers Planet']
  ];
  const GAMES = [
    ['memory','Memory Quest'],['word','Word Explorer'],['letter','Letter Forge'],
    ['sound','Sound Hunter'],['guardian','Planet Guardian Challenge']
  ];
  const TIERS = { none:0, bronze:1, silver:2, gold:3 };
  const XP = { bronze:100, silver:150, gold:200 };
  const key = accountId => `mufroverse:achievements:v1:${accountId}`;
  const accountId = () => window.MufroAuth?.getAccountId?.() || localStorage.getItem('mufroverse:activeAccount') || 'guest';
  const fresh = () => ({ version:1, accountId:accountId(), xp:0, badges:{}, planetMasters:{}, galacticMaster:false, history:[], updatedAt:0 });
  function read() {
    const id = accountId();
    try {
      const value = JSON.parse(localStorage.getItem(key(id)) || 'null');
      if (value && value.version === 1) return { ...fresh(), ...value, accountId:id };
    } catch (error) { console.warn('[MUFROVERSE Progress] Invalid local progress:', error); }
    return fresh();
  }
  let state = read();
  let remoteLoadedFor = '';
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function save() {
    state.accountId = accountId();
    state.updatedAt = Date.now();
    localStorage.setItem(key(state.accountId), JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('mufro:progress-updated', { detail: summary() }));
    const snapshot = clone(state);
    try { const sync=window.MufroAuth?.savePlayerData?.({ achievements:snapshot }); if(sync&&typeof sync.catch==='function')sync.catch(()=>{}); } catch {}
  }
  function ensureAccount() {
    const id = accountId();
    if (state.accountId !== id) state = read();
    else {
      try { const stored=JSON.parse(localStorage.getItem(key(id))||'null'); if(stored&&stored.accountId===id&&(stored.updatedAt||0)>(state.updatedAt||0)) state={...fresh(),...stored,accountId:id}; } catch {}
    }
    return id;
  }
  function tierForScore(score) {
    if (!Number.isFinite(score) || score < 60) return 'none';
    if (score < 75) return 'bronze';
    if (score < 90) return 'silver';
    return 'gold';
  }
  function pushEvent(events, type, payload) {
    const event = { id:`${type}:${payload.id}:${Date.now()}:${Math.random().toString(36).slice(2,7)}`, type, ...payload, at:new Date().toISOString() };
    state.history.push(event);
    events.push(event);
  }
  function checkPlanetMaster(planetId, events) {
    const allBadges = GAMES.every(([gameId]) => Boolean(state.badges[`${planetId}:${gameId}`]?.tier));
    if (allBadges && !state.planetMasters[planetId]) {
      state.planetMasters[planetId] = { unlocked:true, awarded:true, unlockedAt:new Date().toISOString() };
      state.xp += 500;
      pushEvent(events, 'planet-master', { id:planetId, planetId, xp:500, planetName:PLANETS.find(p=>p[0]===planetId)?.[1] || planetId });
    }
  }
  function checkGalacticMaster(events) {
    const allBadges = PLANETS.every(([planetId]) => GAMES.every(([gameId]) => Boolean(state.badges[`${planetId}:${gameId}`]?.tier)));
    const allMasters = PLANETS.every(([planetId]) => Boolean(state.planetMasters[planetId]?.unlocked));
    if (allBadges && allMasters && !state.galacticMaster) {
      state.galacticMaster = { unlocked:true, awarded:true, unlockedAt:new Date().toISOString() };
      state.xp += 1000;
      pushEvent(events, 'galactic-master', { id:'galactic-master', xp:1000 });
    }
  }
  function recordGameResult({ planetId, gameId, score }) {
    ensureAccount();
    if (!PLANETS.some(p=>p[0]===planetId) || !GAMES.some(g=>g[0]===gameId)) throw new Error('Planet atau game ID tidak dikenal.');
    const numericScore = Math.max(0, Math.min(100, Number(score)));
    if (!Number.isFinite(numericScore)) throw new Error('Skor tidak valid.');
    const tier = tierForScore(numericScore);
    const id = `${planetId}:${gameId}`;
    const previous = state.badges[id] || null;
    const previousTier = previous?.tier || 'none';
    const bestScore = Math.max(Number(previous?.bestScore) || 0, numericScore);
    const events = [];
    let xpAwarded = 0;
    if (TIERS[tier] > TIERS[previousTier]) {
      xpAwarded = XP[tier] - (XP[previousTier] || 0);
      state.badges[id] = { planetId, gameId, tier, bestScore, lastScore:numericScore, updatedAt:new Date().toISOString() };
      state.xp += xpAwarded;
      pushEvent(events, previousTier==='none'?'game-badge':'badge-upgrade', {
        id, planetId, gameId, tier, previousTier, score:numericScore, bestScore, xp:xpAwarded,
        planetName:PLANETS.find(p=>p[0]===planetId)?.[1], gameName:GAMES.find(g=>g[0]===gameId)?.[1]
      });
    } else if (previous) {
      state.badges[id] = { ...previous, bestScore, lastScore:numericScore, updatedAt:new Date().toISOString() };
    }
    checkPlanetMaster(planetId, events);
    checkGalacticMaster(events);
    save();
    return { score:numericScore, tier, bestScore, xpAwarded, events, summary:summary() };
  }
  function summary() {
    ensureAccount();
    const badgeCount = Object.values(state.badges).filter(b=>b?.tier).length;
    const masterCount = Object.values(state.planetMasters).filter(m=>m?.unlocked).length;
    return { accountId:state.accountId, xp:state.xp, badgeCount, masterCount, primaryCount:badgeCount+masterCount, totalPrimary:54, galacticMaster:Boolean(state.galacticMaster?.unlocked), maxXp:14500 };
  }
  function getBadge(planetId, gameId) { ensureAccount(); return clone(state.badges[`${planetId}:${gameId}`] || null); }
  function getPlanetMaster(planetId) { ensureAccount(); return clone(state.planetMasters[planetId] || null); }
  function snapshot() { ensureAccount(); return clone(state); }
  function planetList() { return clone(PLANETS.map(([id,name])=>({id,name,games:GAMES.map(([gameId,gameName])=>({id:gameId,name:gameName,badge:state.badges[`${id}:${gameId}`]||null})),master:state.planetMasters[id]||null}))); }
  async function hydrateRemote() {
    const auth = window.MufroAuth;
    if (!auth?.whenReady || !auth.configured) return;
    await auth.whenReady;
    const id = auth.getAccountId?.();
    if (!id || id==='guest' || remoteLoadedFor===id) return;
    remoteLoadedFor=id;
    const remote = await auth.loadPlayerData?.();
    const local = read();
    if (remote?.achievements && remote.achievements.accountId===id) {
      const remoteState = remote.achievements;
      if ((remoteState.updatedAt||0) > (local.updatedAt||0)) {
        state = { ...fresh(), ...remoteState, accountId:id };
        localStorage.setItem(key(id), JSON.stringify(state));
      } else {
        state = local;
        await auth.savePlayerData?.({ achievements:clone(state) });
      }
    } else if (local.updatedAt || local.xp || Object.keys(local.badges||{}).length) {
      state = local;
      await auth.savePlayerData?.({ achievements:clone(state) });
    }
    window.dispatchEvent(new CustomEvent('mufro:progress-updated', { detail:summary() }));
  }
  window.addEventListener('mufro:auth-state', () => { ensureAccount(); hydrateRemote(); });
  window.MufroProgress = { tierForScore, recordGameResult, summary, getBadge, getPlanetMaster, snapshot, planetList, hydrateRemote };
  window.MufroAuth?.whenReady?.then(hydrateRemote);
})();
