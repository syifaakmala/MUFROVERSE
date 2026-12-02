(() => {
  'use strict';
  const form=document.getElementById('passportForm'),next=document.getElementById('continueBtn');
  if(!form||!next)return;
  const config=window.MUFRO_ACCOUNT_CONFIG||{},base=new URL('.',document.currentScript.src);
  const local=location.protocol==='file:';
  const returnUrl=location.origin+location.pathname;
  const params=new URLSearchParams(location.search);
  let awaitingRecovery=params.has('mufro-reset')&&params.has('code');
  const recoveryUrl=returnUrl+'?mufro-reset=1';
  const legacy={General:'General Scientist',Scientist:'General Scientist',Adventurer:'Adventure Captain',Captain:'Adventure Captain'};
  let client,user=null,store=null,mode='register',busy=false,entered=false,restoreFailed=false,hydrated=false,forward=false;
  let initResolve,initDone=false,job=Promise.resolve(),version=0;
  const ready=new Promise(resolve=>{initResolve=resolve;});
  const area=document.createElement('section');area.className='mufro-account';
  area.innerHTML='<h3>Connect Your Account</h3><div class="account-fields"><label>Email<input name="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false"></label><label>Password<input name="password" type="password" autocomplete="new-password"></label></div><div class="account-actions"></div><p role="status" aria-live="polite"></p>';
  form.insertBefore(area,next);
  const email=area.querySelector('[name=email]'),password=area.querySelector('[name=password]'),actions=area.querySelector('.account-actions'),note=area.querySelector('[role=status]');
  const identityValue=()=>{
    const selected=k=>form.querySelector('[data-'+k+'][aria-pressed="true"]')?.dataset[k];
    const gender=selected('gender');return {name:form.playerName.value.trim(),gender,avatarGender:gender,role:selected('role')};
  };
  const valid=p=>!!(p?.name?.trim() && ['Male','Female'].includes(p.gender) && [...form.querySelectorAll('[data-role]')].some(b=>b.dataset.role===(legacy[p.role]||p.role)));
  function button(label,action){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;actions.append(b);return b;
  }
  function canContinue(identityReady){
    if(local)return identityReady;
    if(!client||busy||!initDone||entered||restoreFailed)return false;
    if(mode==='recovery')return password.value.length>0;
    if(user)return hydrated&&identityReady;
    return (mode==='login'||identityReady)&&!!email.value.trim()&&email.validity.valid&&!!password.value;
  }
  const modeButton=button('',()=>{mode=mode==='login'?'register':'login';note.textContent=mode==='login'?'Masuk dengan email akun Anda. Identitas tersimpan akan dimuat.':'';refresh();});
  const forgot=button('Lupa kata sandi',()=>act(async()=>{
    if(!email.value.trim()||!email.validity.valid){email.focus();throw Error('Masukkan alamat email akun Anda.');}
    check(await client.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:recoveryUrl}));
    note.textContent='Jika alamat ini terdaftar, tautan pemulihan telah dikirim.';
  }));
  const google=button('Continue with Google',()=>act(async()=>check(await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:returnUrl}}))));
  const retry=button('Muat ulang profil',()=>act(async()=>loadIdentity()));
  const logout=button('Keluar dari akun',()=>act(signOut));
  function refresh(){
    const signed=!!user,recovery=mode==='recovery';
    email.parentElement.hidden=signed;password.parentElement.hidden=signed&&!recovery;
    for(const b of [modeButton,forgot,google])b.hidden=local||signed;
    modeButton.textContent=mode==='login'?'Buat akun baru':'Sudah punya akun? Masuk';
    password.autocomplete=mode==='login'?'current-password':'new-password';
    email.disabled=password.disabled=local||busy||!client;
    retry.hidden=!restoreFailed||!user;logout.hidden=!user;
    for(const b of actions.children)b.disabled=busy||!client;
    document.dispatchEvent(new Event('mufro:form-state'));
  }
  form.addEventListener('input',refresh);
  const check=r=>{if(r.error)throw r.error;return r.data;};
  const message=e=>e?.code==='PGRST205'?'Tabel progres akun belum tersedia di Supabase. Hubungi pengelola MUFROVERSE.':e?.message||'Layanan akun belum dapat dihubungi.';
  async function act(fn){
    if(busy)return;
    busy=true;refresh();
    try{await fn();}catch(e){note.textContent=message(e);}finally{busy=false;refresh();}
  }
  function showForm(){document.getElementById('exploreBtn')?.click();}
  function enter(profile){
    if(entered)return;
    if(!valid(profile))throw Error('Identitas tersimpan perlu diperiksa oleh pengelola. Data akun tetap tersimpan.');
    form.playerName.value=profile.name;form.playerName.dispatchEvent(new Event('input',{bubbles:true}));
    for(const [k,v] of [['gender',profile.gender],['role',legacy[profile.role]||profile.role]])[...form.querySelectorAll('[data-'+k+']')].find(b=>b.dataset[k]===v)?.click();
    // Forward once to the original form handler with the restored values.
    entered=true;forward=true;
    try{form.requestSubmit(next);}finally{forward=false;}
    document.dispatchEvent(new Event('mufro:entered'));
  }
  async function loadIdentity(){
    if(!user||mode==='recovery'||awaitingRecovery||entered)return;
    const ticket=version;
    restoreFailed=true;hydrated=false;refresh();
    const profile=await store.load();
    if(ticket!==version)return;
    let saved=profile;
    if(!saved && valid(user.user_metadata?.mufro_identity))saved=user.user_metadata.mufro_identity;
    if(saved){
      if(!valid(saved))throw Error('Identitas tersimpan belum dapat dibaca. Hubungi pengelola.');
      // Conditional creation also handles legacy, account-scoped local identity.
      saved=await store.identity(saved);
      if(ticket!==version)return;
      enter(saved);
    }else{
      showForm();note.textContent='Lengkapi identitas untuk akun ini, lalu tekan Continue.';
    }
    hydrated=true;restoreFailed=false;refresh();
  }
  function endSession(){
    version++;store?.close();store=null;user=null;entered=false;
    location.replace(returnUrl);
  }
  async function signOut(){
    if(!client||!user)return;
    // Pending entries are user-scoped and durable even if connectivity is lost.
    try{await store?.flush();}catch{}
    check(await client.auth.signOut({scope:'local'}));endSession();
  }
  Object.defineProperty(window,'MufroAccount',{value:Object.freeze({
    ready,canContinue,signOut,get requiresLogin(){return !local;},get entered(){return entered;},
    get userId(){return user?.id||null;},get syncStatus(){return store?.status||'';},
    savePlanet:(topic,snapshot)=>store?.save(topic,snapshot)
  })});
  if(local){
    note.textContent='Mode lokal · Progres tersimpan di browser ini. Buka situs daring untuk memakai akun.';
    initDone=true;initResolve();refresh();return;
  }
  // All auth changes, including the SDK event during signUp, share one queue.
  function receive(event,session){
    const nextUser=session?.user;
    if(!nextUser){
      if(user){endSession();return;}
      return;
    }
    if(user&&nextUser.id!==user.id){endSession();return;}
    const fresh=!user;
    if(fresh){user=nextUser;version++;store=window.createMufroStore(client,user.id);}
    if(event==='PASSWORD_RECOVERY'){
      awaitingRecovery=false;restoreFailed=false;mode='recovery';history.replaceState(null,'',location.pathname);showForm();password.value='';note.textContent='Masukkan kata sandi baru, lalu tekan Continue.';refresh();return;
    }
    if(fresh)return loadIdentity();
  }
  function enqueue(event,session){
    const task=job.then(()=>receive(event,session));job=task.catch(e=>{showForm();note.textContent=message(e);});
    return job;
  }
  form.addEventListener('submit',event=>{
    if(forward)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!canContinue(valid(identityValue())))return;
    act(async()=>{
      if(mode==='recovery'){
        check(await client.auth.updateUser({password:password.value}));password.value='';mode='login';await loadIdentity();return;
      }
      if(user){
        if(!hydrated||restoreFailed)return;
        const profile=await store.identity(identityValue());enter(profile);return;
      }
      const credentials={email:email.value.trim(),password:password.value};
      if(mode==='register'){
        const settings=await fetch(config.url+'/auth/v1/settings',{headers:{apikey:config.publishableKey}});
        if(!settings.ok)throw Error('Pengaturan pendaftaran belum dapat dimuat. Coba lagi.');
        if((await settings.json()).mailer_autoconfirm===false)throw Error('Pendaftaran langsung belum tersedia. Pengelola perlu menonaktifkan konfirmasi email pada Supabase. Akun belum dibuat.');
      }
      const data=mode==='login'?check(await client.auth.signInWithPassword(credentials)):
        check(await client.auth.signUp({...credentials,options:{data:{mufro_identity:identityValue()},emailRedirectTo:returnUrl}}));
      password.value='';
      if(!data.session){
        note.textContent='Supabase meminta konfirmasi email. Untuk masuk langsung setelah mendaftar, pengelola perlu menonaktifkan Confirm email.';
        return;
      }
      await enqueue('SIGNED_IN',data.session);
    });
  },true);
  note.textContent='Memuat layanan akun…';refresh();
  const script=document.createElement('script');script.src=new URL('supabase-client.js',base);
  script.onload=()=>{
    try{
      if(!config.url||!config.publishableKey)throw Error('Konfigurasi akun belum tersedia.');
      const sdk=window.MufroSupabaseSDK||window.supabase;
      client=sdk.createClient(config.url,config.publishableKey,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
      client.auth.onAuthStateChange((event,session)=>{
        // Exit the SDK auth lock before issuing database calls.
        setTimeout(async()=>{
          await enqueue(event,session);
          if(!initDone){initDone=true;initResolve();if(!user)note.textContent='';}
          refresh();
        },0);
      });
    }catch(e){note.textContent=message(e);initDone=true;initResolve();refresh();}
  };
  script.onerror=()=>{note.textContent='Klien akun belum dapat dimuat. Muat ulang halaman untuk mencoba kembali.';initDone=true;initResolve();refresh();};
  document.head.append(script);
})();
