(() => {
  'use strict';
  const ACTIVE_ACCOUNT_KEY = 'mufroverse:activeAccount';
  const config = window.MUFROVERSE_SUPABASE_CONFIG || {};
  const configured = Boolean(config.url && config.anonKey && window.supabase?.createClient);
  const client = configured ? window.supabase.createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  }) : null;
  let user = null;
  let session = null;
  let playerPayload = {};
  let payloadUserId = '';
  let payloadLoaded = false;
  let saveQueue = Promise.resolve();
  let readyResolve;
  const whenReady = new Promise(resolve => { readyResolve = resolve; });

  function setAccount(nextUser) {
    const nextId = nextUser?.id || '';
    if (payloadUserId !== nextId) { playerPayload = {}; payloadUserId = nextId; payloadLoaded = false; }
    user = nextUser || null;
    if (user?.id) localStorage.setItem(ACTIVE_ACCOUNT_KEY, user.id);
    else localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
    window.dispatchEvent(new CustomEvent('mufro:auth-state', { detail: { user, configured } }));
  }

  async function init() {
    if (!client) {
      setAccount(null);
      readyResolve({ configured: false, user: null });
      return { configured: false, user: null };
    }
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      session = data.session || null;
      setAccount(session?.user || null);
      client.auth.onAuthStateChange((_event, nextSession) => {
        session = nextSession || null;
        setAccount(session?.user || null);
      });
      const result = { configured: true, user };
      readyResolve(result);
      return result;
    } catch (error) {
      console.error('[MUFROVERSE Auth] Session initialization failed:', error);
      setAccount(null);
      const result = { configured: true, user: null, error };
      readyResolve(result);
      return result;
    }
  }

  async function signInWithGoogle() {
    if (!client) throw new Error('Supabase belum dikonfigurasi. Isi assets/academy/auth-config.js terlebih dahulu.');
    const redirectTo = location.origin + location.pathname;
    const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) throw error;
    return data;
  }

  async function signInWithPassword(email, password) {
    if (!client) throw new Error('Supabase belum dikonfigurasi.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    session = data.session || null;
    setAccount(data.user || null);
    return data;
  }

  async function signUp(email, password) {
    if (!client) throw new Error('Supabase belum dikonfigurasi.');
    // Return email-confirmation links to the same host that serves this build.
    // On Vercel this becomes the deployed domain; on local preview it remains local.
    const emailRedirectTo = location.origin + location.pathname;
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo }
    });
    if (error) throw error;
    if (data.session) {
      session = data.session;
      setAccount(data.user || null);
    }
    return data;
  }

  async function signOut() {
    if (!client) throw new Error('Supabase belum dikonfigurasi.');
    const { error } = await client.auth.signOut();
    if (error) throw error;
    session = null;
    setAccount(null);
  }

  async function loadPlayerData() {
    if (!client || !user) return null;
    const { data, error } = await client.from('mufroverse_player_data')
      .select('payload, updated_at').eq('user_id', user.id).maybeSingle();
    if (error) {
      if (error.code !== 'PGRST116') console.warn('[MUFROVERSE Auth] Could not load player data:', error.message);
      return null;
    }
    playerPayload = data?.payload || {};
    payloadLoaded = true;
    payloadUserId = user.id;
    return playerPayload;
  }

  function savePlayerData(payload) {
    if (!client || !user) return Promise.resolve(false);
    const targetUserId = user.id;
    const task = async () => {
      if (!user || user.id !== targetUserId) return false;
      if (!payloadLoaded || payloadUserId !== targetUserId) await loadPlayerData();
      if (!user || user.id !== targetUserId) return false;
      playerPayload = { ...playerPayload, ...(payload || {}) };
      const { error } = await client.from('mufroverse_player_data').upsert({
        user_id: targetUserId,
        payload: playerPayload,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });
      if (error) {
        console.warn('[MUFROVERSE Auth] Could not sync player data:', error.message);
        return false;
      }
      return true;
    };
    saveQueue = saveQueue.then(task, task);
    return saveQueue;
  }

  window.MufroAuth = {
    configured,
    client,
    whenReady,
    init,
    getUser: () => user,
    getAccountId: () => user?.id || localStorage.getItem(ACTIVE_ACCOUNT_KEY) || 'guest',
    signInWithGoogle,
    signInWithPassword,
    signUp,
    signOut,
    loadPlayerData,
    savePlayerData
  };

  init();
})();
