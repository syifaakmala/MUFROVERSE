(() => {
  'use strict';
  const form=document.getElementById('passportForm'),next=document.getElementById('continueBtn');
  if(!form||!next)return;
  const config=window.MUFRO_ACCOUNT_CONFIG||{},base=new URL('.',document.currentScript.src);
  const local=location.protocol==='file:';
  const returnUrl=new URL(location.pathname,location.href).href;
  const params=new URLSearchParams(location.search);
  const connecting=params.has('ganti-akun')||params.has('masuk');
  let exiting=false;
  let awaitingRecovery=params.has('mufro-reset')&&params.has('code');
  const recoveryUrl=returnUrl+'?mufro-reset=1';
  const legacy={General:'General Scientist',Scientist:'General Scientist',Adventurer:'Adventure Captain',Captain:'Adventure Captain'};
  let client,user=null,store=null,mode=connecting?'login':'register',busy=false,entered=false,restoreFailed=false,hydrated=false,forward=false;
  let initResolve,initDone=false,job=Promise.resolve(),version=0;
  const ready=new Promise(resolve=>{initResolve=resolve;});
  const area=document.createElement('section');area.className='mufro-account';
  const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
  area.innerHTML=`
   <div class="connect-title">Choose how to connect</div>
   <h3>Or connect with email</h3>
   <div class="account-fields">
    <label>${icon('M2 5h20v14H2z M2 6l10 8 10-8')}Email Address<input name="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false"></label>
    <label>${icon('M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3')}Password<input name="password" type="password" autocomplete="new-password"><button type="button" class="reveal-secret" aria-label="Tampilkan kata sandi" aria-pressed="false">${icon('M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0a3 3 0 0 1 6 0')}</button></label>
   </div>
   <section class="file-guide" hidden>
    <h4>Masuk dengan email atau Google</h4>
    <p>Untuk membuka formulir akun, jalankan <b>Mulai-Windows.bat</b> atau <b>Mulai-Mac.command</b> di folder MUFROVERSE. Gunakan Python 3 dan koneksi internet.</p>
    <a class="local-link" href="http://localhost:8765/index.html?masuk=1">Buka login jika server sudah berjalan →</a>
    <p>Kamu juga bisa berlatih tanpa akun. Progres latihan tersimpan di browser ini.</p>
   </section>
   <div class="account-actions"></div><p role="status" aria-live="polite"></p>
   <div class="auth-provider">${icon('M12 2l9 4v6q0 6-9 10-9-4-9-10V6z M8 12l3 3 5-6')}Gunakan akun untuk menyimpan progres dan lencana</div>`;
  form.insertBefore(area,next);
  const email=area.querySelector('[name=email]'),password=area.querySelector('[name=password]'),actions=area.querySelector('.account-actions'),note=area.querySelector('[role=status]');
  let profileStep=false;
  const secret=area.querySelector('.reveal-secret'),guide=area.querySelector('.file-guide');
  function reveal(show){
    password.type=show?'text':'password';
    secret.setAttribute('aria-pressed',show);
    secret.setAttribute('aria-label',show?'Sembunyikan kata sandi':'Tampilkan kata sandi');
  }
  secret.onclick=()=>{reveal(password.type==='password');password.focus()};
  const progress=document.createElement('div');progress.className='steps';
  form.querySelector('.passport-head').after(progress);
  const back=document.createElement('button');back.type='button';back.className='previous-step';back.textContent='← Kembali ke akun';
  back.onclick=()=>{profileStep=false;note.textContent='';refresh();if(!local)email.focus();};
  form.insertBefore(back,next);
  const identityValue=()=>{
    const selected=k=>form.querySelector('[data-'+k+'][aria-pressed="true"]')?.dataset[k];
    const gender=selected('gender');return {name:form.playerName.value.trim(),gender,avatarGender:gender,role:selected('role')};
  };
  const valid=p=>!!(p?.name?.trim() && ['Male','Female'].includes(p.gender) && [...form.querySelectorAll('[data-role]')].some(b=>b.dataset.role===(legacy[p.role]||p.role)));
  function button(label,action){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;actions.append(b);return b;
  }
  function canContinue(identityReady){
    if(local)return !profileStep||identityReady;
    if(!client||busy||!initDone||entered||restoreFailed)return false;
    if(mode==='recovery')return password.value.length>0;
    if(user)return hydrated&&identityReady;
    return (mode==='login'||!profileStep||identityReady)&&!!email.value.trim()&&email.validity.valid&&!!password.value;
  }
  const modeButton=button('',()=>{profileStep=false;password.value='';reveal(false);mode=mode==='login'?'register':'login';note.textContent='';refresh();});
  const forgot=button('Lupa kata sandi',()=>act(async()=>{
    if(!email.value.trim()||!email.validity.valid){email.focus();throw Error('Masukkan alamat email akun Anda.');}
    check(await client.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:recoveryUrl}));
    note.textContent='Jika alamat ini terdaftar, tautan pemulihan telah dikirim.';
  }));
  const google=button('Continue with Google',()=>act(async()=>check(await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:returnUrl,queryParams:{prompt:'select_account'}}}))));
  const retry=button('Muat ulang profil',()=>act(async()=>loadIdentity()));
  const logout=button('Keluar dari akun',()=>act(signOut));
  google.classList.add('google');area.querySelector('h3').before(google);
  google.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.99.66-2.24 1.05-3.71 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23"/><path fill="#FBBC05" d="M5.84 14.1a6.58 6.58 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z"/><path fill="#EA4335" d="M12 5.37c1.61 0 3.06.55 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9A6.55 6.55 0 0 1 12 5.37"/></svg>`);
  modeButton.className='switch-mode';next.after(modeButton);
  forgot.className='forgot';
  email.placeholder='Enter your email...';password.placeholder='••••••••••';
  function refresh(){
    const signed=!!user,recovery=mode==='recovery';
    const profile=!recovery&&(signed||profileStep),connect=!profile&&!recovery&&!local;
    form.dataset.step=profile?'profile':'account';
    form.dataset.mode=local?'local':mode;
    back.hidden=!profileStep||signed;
    progress.innerHTML=`<strong>Step ${profile?'2':'1'} · ${profile?(local?'Profil lokal':'Galactic Profile'):recovery?'Kata sandi baru':'Connect Account'}</strong>
      <div class="step-line"><span class="first">${profile?'✓':'1'}</span><i></i><span>2</span></div>
      <div class="step-labels"><b>Connect Account</b><b>Galactic Profile</b></div>`;
    next.firstChild.nodeValue=(profile?'Create Galactic License':local?'Lanjutkan latihan lokal':recovery?'Simpan kata sandi':mode==='login'?'Masuk':'Next: Profile Setup')+'  ';
    email.parentElement.hidden=!connect;password.parentElement.hidden=!(connect||recovery);
    for(const b of [modeButton,forgot,google])b.hidden=!connect;
    google.disabled=busy||!client;modeButton.disabled=busy;
    area.querySelector('.account-fields').hidden=!connect&&!recovery;
    guide.hidden=!local||profile;
    for(const el of area.querySelectorAll('h3,.connect-title,.auth-provider'))el.hidden=!connect;
    modeButton.innerHTML=mode==='login'?'Belum punya akun? <b>Buat akun baru</b>':'Sudah punya akun? <b>Masuk</b>';
    password.placeholder=mode==='login'?'Masukkan kata sandi':recovery?'Kata sandi baru':'••••••••••';
    password.autocomplete=mode==='login'?'current-password':'new-password';
    email.disabled=password.disabled=secret.disabled=local||busy||!client;
    retry.hidden=!restoreFailed||!user;logout.hidden=!user;
    for(const b of actions.children)b.disabled=busy||!client;
    actions.hidden=![...actions.children].some(b=>!b.hidden);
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
    if(entered||exiting)return;
    if(!valid(profile))throw Error('Identitas tersimpan perlu diperiksa oleh pengelola. Data akun tetap tersimpan.');
    form.playerName.value=profile.name;form.playerName.dispatchEvent(new Event('input',{bubbles:true}));
    for(const [k,v] of [['gender',profile.gender],['role',legacy[profile.role]||profile.role]])[...form.querySelectorAll('[data-'+k+']')].find(b=>b.dataset[k]===v)?.click();
    // Forward once to the original form handler with the restored values.
    entered=true;forward=true;
    try{
      // The restored profile has been validated above. Deliver it once, including
      // when a cached response arrives in the original form's submit event.
      form.dispatchEvent(new SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:next}));
    }finally{forward=false;}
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
      showForm();note.textContent='Lengkapi identitas untuk akun ini, lalu lanjutkan.';
    }
    hydrated=true;restoreFailed=false;refresh();
  }
  function endSession(){
    if(exiting)return;
    exiting=true;
    version++;store?.close();store=null;user=null;entered=false;
    email.value=password.value='';reveal(false);
    // A fresh document discards the previous player's UI and any open game.
    location.replace(returnUrl+'?ganti-akun=1');
  }
  let confirming=null;
  function confirmExit(){
    if(confirming)return Promise.resolve(false);
    const d=document.createElement('dialog');
    d.className='profile-sheet exit-sheet';
    d.innerHTML='<h2>Keluar dari MUFROVERSE?</h2><p>Progres dan lencana tetap tersimpan. Kamu akan kembali ke tahap 1 untuk memilih akun.</p><form method="dialog"><button class="glass" value="stay">Batal</button><button class="glass leave" value="exit">Keluar</button></form>';
    document.body.append(d);
    confirming=new Promise(resolve=>{
      d.onclose=()=>{confirming=null;d.remove();resolve(d.returnValue==='exit')};
      d.showModal();
    });
    return confirming;
  }
  async function signOut(){
    if(!local&&(!client||!user))return;
    if(!await confirmExit())return;
    if(local){endSession();return;}
    // Pending entries are user-scoped and durable even if connectivity is lost.
    try{await store?.flush();}catch{}
    check(await client.auth.signOut({scope:'local'}));endSession();
  }
  Object.defineProperty(window,'MufroAccount',{value:Object.freeze({
    ready,canContinue,signOut,get requiresLogin(){return !local;},get entered(){return entered;},
    get email(){return user?.email||"";},get userId(){return user?.id||null;},get syncStatus(){return store?.status||'';},
    savePlanet:(topic,snapshot)=>store?.save(topic,snapshot)
  })});
  if(connecting){
    try{history.replaceState(null,'',returnUrl)}catch{}
    showForm();
    document.getElementById('brandTitle').classList.add('show','docked');
    document.getElementById('experience').classList.add('panel-ready','direct-connect');
  }
  if(local){
    form.addEventListener('submit',event=>{
      if(profileStep)return;
      event.preventDefault();event.stopImmediatePropagation();
      profileStep=true;refresh();form.playerName.focus();
    },true);
    initDone=true;initResolve();refresh();return;
  }
  // All auth changes, including the SDK event during signUp, share one queue.
  function receive(event,session){
    const nextUser=session?.user;
    if(!nextUser){
      if(user){endSession();return;}
      return;
    }
    if(user&&nextUser.id!==user.id){store?.close();location.reload();return;}
    const fresh=!user;
    if(fresh){user=nextUser;version++;store=window.createMufroStore(client,user.id);}
    if(event==='PASSWORD_RECOVERY'){
      awaitingRecovery=false;restoreFailed=false;mode='recovery';history.replaceState(null,'',location.pathname);showForm();password.value='';note.textContent='Masukkan kata sandi baru, lalu lanjutkan.';refresh();return;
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
    if(!user && mode==='register' && !profileStep){
      profileStep=true;reveal(false);note.textContent='';refresh();form.playerName.focus();return;
    }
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
      password.value='';reveal(false);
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
