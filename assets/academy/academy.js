(() => {
  'use strict';
  const topic=document.currentScript.dataset.topic, words=window.MUFRO_WORDS[topic], C=window.MufroChallenges, shuffle=C.shuffle;
  const root='../../';
  const subject={'fruits':'Fruits','animals':'Animal','family-home':'Family and Home','school':'School','food':'Food','professions':'Profession','places':'Places','time-days':'Time and Days','numbers':'Numbers'}[topic];
  const games=['memory','word','letter','sound'];
  const titles={learn:'Learn Mufrodat',memory:'Memory Quest',word:'Word Explorer',letter:'Letter Forge',sound:'Sound Hunter',guardian:'Planet Guardian Challenge',catch:'Catch Character'};
  const briefs={
    learn:['Jelajahi kosakata','Lihat ilustrasi, baca tulisan Arab dan artinya, lalu pilih Dengarkan untuk mendengar pelafalan. Kamu bebas membuka kembali kartu mana pun.','Buka modul'],
    memory:['Cocokkan lima pasangan','Buka dua kartu. Pasangkan gambar dengan kata Arab yang tepat. Pasangan yang cocok tetap terbuka dan memperdengarkan kosakatanya. Kamu boleh mencoba lagi.','Mulai Memory Quest'],
    word:['Temukan kata di antara huruf','Gunakan gambar dan arti sebagai petunjuk. Mulai dari huruf pertama, lalu seret melewati kotak huruf yang bersebelahan secara berurutan hingga huruf terakhir. Level pertama memakai jalur mendatar dan vertikal; level kedua juga memakai diagonal.','Mulai Word Explorer'],
    letter:['Rangkai kata dari huruf','Gunakan gambar untuk menyusun huruf dari kanan ke kiri. Pada level pertama semua huruf terpakai. Pada level kedua ada huruf tambahan dengan bentuk mirip.','Mulai Letter Forge'],
    sound:['Kenali kata melalui pendengaran','Selesaikan tiga sesi dengan kosakata yang sama. Dengarkan dan pilih gambar, dengarkan dan pilih tulisan Arab, lalu cocokkan gambar dengan satu dari tiga rekaman.','Mulai Sound Hunter'],
    guardian:['Tantangan akhir planet','Selesaikan sepuluh tantangan acak dari empat game di planet ini. Setelah itu, lanjutkan ke Catch Character.','Mulai Guardian Challenge']
  };
  const sessionNames=['Listen & Find','Listen & Choose','Sound Match'];
  const $=s=>document.querySelector(s);
  function el(tag,cls='',text=''){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
  function button(label,cls,fn){const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
  function ar(text){const s=el('span','arabic notranslate',text);s.lang='ar';s.dir='rtl';s.translate=false;return s;}
  function image(w,neutral=false){const img=el('img','vocab-art');img.src=root+w.img;img.alt=neutral?'Ilustrasi kosakata':w.idn;img.decoding='async';return img;}
  function speaker(){const span=el('span','speaker');span.setAttribute('aria-hidden','true');span.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/></svg>';return span;}
  function clue(w,withMeaning=true){const panel=el('div','clue');panel.append(image(w));if(withMeaning)panel.append(el('h3','',w.idn));return panel;}
  const split=(list,n)=>Array.from({length:Math.ceil(list.length/n)},(_,k)=>list.slice(k*n,(k+1)*n));
  const rounds={memory:split(shuffle(words),5),word:split(shuffle(words),5),letter:split(shuffle(words),words.length===20?4:5),sound:split(shuffle(words),4)};
  let accountId=window.MufroAuth?.getAccountId?.()||localStorage.getItem('mufroverse:activeAccount')||'guest';
  let storageKey='mufroverse:academy:v2:'+accountId+':'+topic;
  const emptyState=()=>({done:{},roundScores:{},finalScores:{},final:null,guardianComplete:false});
  function loadAccountState(id){
    const key='mufroverse:academy:v2:'+id+':'+topic;
    try{const value=JSON.parse(localStorage.getItem(key)||'null');if(value&&value.done&&typeof value.done==='object')return {...emptyState(),...value};
      if(id==='guest'){const legacy=JSON.parse(localStorage.getItem('mufroverse:academy:v1:'+topic)||'null');if(legacy&&legacy.done)return {...emptyState(),...legacy};}
    }catch{}
    return emptyState();
  }
  let state=loadAccountState(accountId);
  function save(){
    state.updatedAt=Date.now();
    try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}
    if(accountId!=='guest'&&window.MufroAuth?.getAccountId?.()===accountId){try{const sync=window.MufroAuth?.savePlayerData?.({['planetProgress_'+topic]:state});if(sync&&typeof sync.catch==='function')sync.catch(()=>{});}catch{}}
  }
  async function syncRemoteState(){
    if(accountId==='guest'||!window.MufroAuth?.configured)return;
    try{
      await window.MufroAuth.whenReady;
      if(window.MufroAuth.getAccountId()!==accountId)return;
      const payload=await window.MufroAuth.loadPlayerData();
      const remote=payload?.['planetProgress_'+topic];
      if(remote&&(remote.updatedAt||0)>(state.updatedAt||0)){
        state={...emptyState(),...remote};localStorage.setItem(storageKey,JSON.stringify(state));refreshMap();
      }else if(state.updatedAt){const sync=window.MufroAuth.savePlayerData({['planetProgress_'+topic]:state});if(sync&&typeof sync.catch==='function')sync.catch(()=>{});}
    }catch(error){console.warn('[MUFROVERSE Academy] Account progress sync failed:',error);}
  }
  function switchAccount(){
    const next=window.MufroAuth?.getAccountId?.()||localStorage.getItem('mufroverse:activeAccount')||'guest';
    if(next!==accountId){save();accountId=next;storageKey='mufroverse:academy:v2:'+accountId+':'+topic;state=loadAccountState(accountId);refreshMap();}
    syncRemoteState();
  }
  window.addEventListener('mufro:auth-state',switchAccount);
  window.MufroAuth?.whenReady?.then(syncRemoteState);
  const scoreForMistakes=C.scoreForMistakes||((n)=>[100,80,60,40][Math.min(3,Math.max(0,Number(n)||0))]);
  const average=list=>list.length?list.reduce((sum,value)=>sum+Number(value||0),0)/list.length:0;
  function addAchievementFeedback(panel,result,finalScore){
    panel.append(el('p','','Skor akhir '+finalScore.toFixed(1)+' / 100.'));
    if(!result||!result.events?.length){
      panel.append(el('p','',finalScore<60?'Belum memperoleh badge. Minimal skor untuk badge adalah 60. Skor terbaik tetap tersimpan.':'Skor terbaik tersimpan. Badge tidak diduplikasi dan tidak diturunkan.'));
      return;
    }
    for(const event of result.events){
      const soundType=event.type==='game-badge'?'badge':event.type==='badge-upgrade'?'upgrade':event.type==='planet-master'?'planet':'galactic';
      window.MufroAchievementAudio?.enqueue?.(soundType);
      const title=event.type==='game-badge'?'ACHIEVEMENT UNLOCKED':event.type==='badge-upgrade'?'BADGE UPGRADED':event.type==='planet-master'?'PLANET MASTER EMBLEM UNLOCKED':'GALACTIC MASTER UNLOCKED';
      const detail=event.type==='planet-master'?event.planetName:event.type==='galactic-master'?'THE UNIVERSE IS YOURS':`${event.gameName} · ${event.planetName} · ${String(event.tier||'').toUpperCase()}`;
      panel.append(el('h3','achievement-event-title',title),el('p','achievement-event-copy',detail+'  ·  +'+event.xp+' XP'));
      panel.append(el('p','achievement-art-pending','Artwork asli achievement tidak ditemukan di ZIP sumber. Slot dan logika reward tersimpan; tidak ada gambar pengganti yang dibuat.'));
      const share=button('Share Achievement','secondary',()=>{}),download=button('Download Badge','secondary',()=>{});
      share.disabled=true;download.disabled=true;share.title='Menunggu artwork badge asli';download.title='Menunggu artwork badge asli';
      panel.append(share,download);
    }
  }
  const completed=g=>Math.min(rounds[g].length,Math.max(0,Number(state.done[g])||0));
  const unlockedGuardian=()=>games.every(g=>completed(g)===rounds[g].length);
  const scene=el('section','academy');scene.id='academy';scene.hidden=true;scene.setAttribute('aria-label','Program MUFROVERSE');document.body.append(scene);
  const modal=$('#modal'),shell=$('.shell'),back=$('#back'),passport=$('#passport'),logo=root+'assets/identity/96278770b2bc.webp';
  const bridges=[...document.querySelectorAll('.site[data-id]')];
  let generation=0,timers=new Set(),audio=null,resolveAudio=null,cleanup=null,program='',body,status,stageTitle,lastSite=null;
  function stopAudio(){
    if(audio){audio.onended=audio.onerror=null;audio.pause();audio=null;}
    if(resolveAudio){const r=resolveAudio;resolveAudio=null;r(false);}
  }
  function play(w){
    stopAudio();
    return new Promise(resolve=>{
      const a=new Audio(root+w.audio);audio=a;resolveAudio=resolve;
      function end(ok){
        if(audio!==a)return;
        audio=null;resolveAudio=null;a.onended=a.onerror=null;resolve(ok);
        if(!ok)feedback('Audio belum dapat diputar. Ketuk Dengarkan untuk mencoba lagi.');
      }
      a.onended=()=>end(true);a.onerror=()=>end(false);
      a.play().catch(()=>end(false));
    });
  }
  function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);return id;}
  function reset(){
    generation++;for(const t of timers)clearTimeout(t);timers.clear();stopAudio();
    if(cleanup){cleanup();cleanup=null;}
  }
  function feedback(text){if(status)status.textContent=text;}
  function hideMap(hide){shell.hidden=hide;scene.hidden=!hide;document.body.classList.toggle('in-academy',hide);window.scrollTo(0,0);}
  function refreshMap(){
    let count=0;
    for(const [i,s] of bridges.entries()){
      const g=s.dataset.id,done=g==='guardian'?state.guardianComplete:games.includes(g)&&completed(g)===rounds[g].length;
      const locked=g==='guardian'&&!unlockedGuardian();
      s.classList.toggle('done',!!done);s.classList.toggle('locked',locked);
      const badge=s.querySelector('.state');if(badge)badge.textContent=done?'✓':locked?'🔒':String(i+1);
      if(done)count++;
      s.setAttribute('aria-label',titles[g]+(locked?' · terkunci':''));
    }
    $('#count').textContent=count+' / 5';$('#bar').style.width=count/5*100+'%';
  }
  function leave(){
    reset();hideMap(false);scene.replaceChildren();document.title=originalTitle;refreshMap();lastSite?.focus({preventScroll:true});
  }
  const originalTitle=document.title;
  function openModal(title,kicker,desc,action,fn){
    $('#mtitle').textContent=title;$('#place').textContent=kicker;$('#mdesc').textContent=desc;
    const b=$('#action');b.textContent=action;b.disabled=false;
    b.onclick=()=>{modal.close();fn?.();};
    if(!modal.open)modal.showModal();
  }
  $('#close').onclick=()=>modal.close();
  back.onclick=()=>{if(window.parent!==window)parent.postMessage('mufro:orbit','*');else location.assign(root+'index.html#orbit');};
  passport.onclick=()=>openModal('Explorer Profile',subject+' Planet',games.map(g=>titles[g]+'  '+completed(g)+' / '+rounds[g].length).join('\n')+'\nGuardian  '+(state.guardianComplete?'Selesai':'Belum selesai'),'Kembali ke peta');
  bridges.forEach(s=>{s.onclick=()=>{
    lastSite=s;const g=s.dataset.id;
    if(g==='guardian'&&!unlockedGuardian()){openModal(titles[g],s.dataset.place,'Selesaikan seluruh ronde Memory Quest, Word Explorer, Letter Forge dan Sound Hunter di planet ini untuk membuka Guardian.','Kembali ke peta');return;}
    const [objective,detail,go]=briefs[g];
    openModal(titles[g],s.dataset.place,objective+'. '+detail,go,()=>{if(g==='learn')study();else if(g==='guardian')enterFinal();else roundMenu(g);});
  };});
  const learnLabel=document.querySelector('.site[data-id="learn"] .label strong');if(learnLabel)learnLabel.textContent=titles.learn;
  refreshMap();
  function screen(g,sub,title){
    reset();program=g;hideMap(true);scene.dataset.program=g;scene.replaceChildren();
    const top=el('header','ac-nav'),brand=el('div','ac-brand'),badge=el('img');badge.src=logo;badge.alt='';brand.append(badge,el('b','','MUFROVERSE'));
    top.append(brand,button('← Peta misi','map-return',leave));
    const inner=el('div','ac-wrap'),ey=el('div','ac-eyebrow',subject+' Planet'+(sub?'   /   '+sub:'')),h=el('h1','',title||titles[g]);h.tabIndex=-1;
    stageTitle=h;const heading=el('div','ac-heading');heading.append(ey,h);
    status=el('div','ac-feedback');status.setAttribute('role','status');status.setAttribute('aria-live','polite');body=el('div','ac-body');
    inner.append(heading,body,status);scene.append(top,inner);document.title=(title||titles[g])+' · '+subject+' | MUFROVERSE';
    scene.scrollTop=0;h.focus({preventScroll:true});
  }
  function context(){
    const epoch=generation;return {body,words,el,button,ar,image,clue,speaker,root,feedback,
      later:(fn,ms)=>later(()=>{if(generation===epoch)fn();},ms),speak:play};
  }
  function study(){
    screen('learn',words.length+' kosakata');
    const grid=el('div','learn-grid');
    words.forEach((w,i)=>{
      const card=el('article','learn-card'),art=el('div','image-well'),img=image(w);if(i>=8)img.loading='lazy';art.append(img);
      const details=el('div','learn-details'),listen=button('Dengarkan','listen',()=>{play(w);});listen.prepend(speaker());details.append(ar(w.ar),el('p','word-meaning',w.idn),listen);card.append(art,details);grid.append(card);
    });body.append(grid);
  }
  function roundMenu(g){
    screen(g,'Ronde');const length=rounds[g].length,total=completed(g);
    const top=el('div','progress-summary');top.append(el('strong','',total+' / '+length+' ronde selesai'));const meter=el('progress');meter.max=length;meter.value=total;top.append(meter);body.append(top);
    const grid=el('div','round-grid');
    rounds[g].forEach((items,i)=>{
      const b=button('','round-card',()=>runRound(g,i));b.disabled=i>total;
      b.append(el('span','round-state',i<total?'Selesai ✓':i===total?'Terbuka':'Terkunci'),el('strong','','Ronde '+(i+1)),el('span','',items.length+' kosakata'));grid.append(b);
    });body.append(grid);
  }
  function runRound(g,index){
    if(index>completed(g))return roundMenu(g);
    const group=rounds[g][index];let step=0,level=1;
    const max=g==='sound'?3:g==='memory'?1:2;
    const taskMistakes=new Map();let taskScores=[];
    function next(result){
      if(g==='memory'){
        const scores=Array.isArray(result)?result:[];
        return completeRound(g,index,average(scores));
      }
      if(g==='word'||g==='letter'){
        const word=group[step];taskMistakes.set(word.id,(taskMistakes.get(word.id)||0)+Math.max(0,Number(result)||0));
      }else if(g==='sound'){
        taskScores.push(scoreForMistakes(result));
      }
      if(++step>=group.length){
        step=0;
        if(++level>max){
          const scores=g==='sound'?taskScores:group.map(word=>scoreForMistakes(taskMistakes.get(word.id)||0));
          return completeRound(g,index,average(scores));
        }
      }
      show();
    }
    function show(){
      screen(g,'Ronde '+(index+1));
      const h=g==='sound'?sessionNames[level-1]:g==='memory'?'Lima pasangan':g==='word'?(level===1?'Horizontal & vertikal':'Horizontal, vertikal & diagonal'):(level===1?'Letter Builder':'Master Builder');
      const info=el('div','round-info');info.append(el('b','',h),el('span','',g==='memory'?'10 kartu':(g==='sound'?'Sesi ':'Level ')+level+' / '+max+'   ·   Kata '+(step+1)+' / '+group.length));body.append(info);
      const c=context();
      if(g==='memory')C.memory(c,group,next);
      if(g==='word')C.explorer(c,group[step],level,next);
      if(g==='letter')C.forge(c,group[step],level,next);
      if(g==='sound')C.sound(c,group[step],level,group,next);
    }
    show();
  }
  function completeRound(g,index,roundScore){
    state.roundScores=state.roundScores||{};state.roundScores[g]=state.roundScores[g]||[];
    const previous=Number(state.roundScores[g][index])||0;
    state.roundScores[g][index]=Math.max(previous,Math.max(0,Math.min(100,Number(roundScore)||0)));
    state.done[g]=Math.max(completed(g),index+1);save();refreshMap();
    let gameResult=null,finalScore=null;
    if(completed(g)===rounds[g].length){
      const completeScoreSet=rounds[g].every((_,i)=>state.roundScores[g][i]!==null&&state.roundScores[g][i]!==undefined&&Number.isFinite(Number(state.roundScores[g][i])));
      const scores=rounds[g].map((_,i)=>Number(state.roundScores[g][i])||0);
      if(!completeScoreSet){screen(g,'Skor belum lengkap','');body.append(el('p','result-pane','Progress ronde lama tetap dipertahankan. Selesaikan ulang semua ronde untuk menghasilkan skor akhir yang dapat dinilai.'));body.append(button('Daftar ronde','secondary',()=>roundMenu(g)));return;}
      finalScore=average(scores);
      state.finalScores=state.finalScores||{};
      state.finalScores[g]=Math.max(Number(state.finalScores[g])||0,finalScore);
      finalScore=state.finalScores[g];
      gameResult=window.MufroProgress?.recordGameResult({planetId:topic,gameId:g,score:finalScore})||null;
      save();
    }
    screen(g,'Ronde '+(index+1),'Ronde selesai');
    const panel=el('div','result-pane');
    panel.append(el('p','',titles[g]+'  ·  '+completed(g)+' dari '+rounds[g].length+' ronde selesai.'),el('p','','Skor ronde: '+Number(state.roundScores[g][index]).toFixed(1)+' / 100.'));
    if(finalScore!==null)addAchievementFeedback(panel,gameResult,finalScore);
    if(index+1<rounds[g].length)panel.append(button('Mulai ronde '+(index+2),'primary',()=>runRound(g,index+1)));
    panel.append(button('Daftar ronde','secondary',()=>roundMenu(g)));
    if(completed(g)===rounds[g].length)panel.append(button('Lanjutkan','primary',leave));
    body.append(panel);
  }
  function newGuardian(){
    const last=state.final?.quests?.map(q=>q.g+q.id).join('|');
    function generate(){return Array.from({length:10},()=>({g:shuffle(games)[0],id:shuffle(words)[0].id,level:1+Math.floor(Math.random()*2),session:1+Math.floor(Math.random()*3)}));}
    let quests=generate();if(quests.map(q=>q.g+q.id).join('|')===last)quests=generate();
    state.final={phase:'questions',i:0,quests,retry:0,quizScores:[]};save();guardian();
  }
  function enterFinal(){
    const f=state.final;
    if(!f||f.phase==='complete')return newGuardian();
    if(f.phase==='questions')return guardian();
    if(f.phase==='failed')return failed();
    if(f.phase==='running'){catchBrief(true);return;}
    catchBrief(false);
  }
  function guardian(){
    const f=state.final,q=f.quests[f.i],w=words.find(x=>x.id===q.id);
    screen('guardian','Tantangan '+(f.i+1)+' / 10');
    const d=el('div','round-info');d.append(el('b','',titles[q.g]),el('span','',q.g==='sound'?sessionNames[q.session-1]:q.g==='memory'?'Temukan pasangan':'Level '+q.level));body.append(d);
    const c=context();
    const next=result=>{
      const taskScore=Array.isArray(result)?average(result):scoreForMistakes(result);
      f.quizScores=f.quizScores||[];f.quizScores[f.i]=taskScore;
      if(++f.i===10){f.quizScore=average(f.quizScores);f.phase='brief';save();catchBrief(false);}else{save();guardian();}
    };
    if(q.g==='memory')C.memory(c,shuffle([w,...shuffle(words.filter(v=>v!==w)).slice(0,4)]),next);
    if(q.g==='word')C.explorer(c,w,q.level,next);
    if(q.g==='letter')C.forge(c,w,q.level,next);
    if(q.g==='sound')C.sound(c,w,q.session,words,next);
  }
  function catchBrief(resume){
    screen('catch','Mission Briefing','CATCH CHARACTER');const pane=el('div','result-pane');
    pane.append(el('p','','Dengarkan rekaman target tiga kali, lalu tangkap setiap gambar yang sesuai saat melintas dari kanan ke kiri. Ada lima kosakata dalam satu misi.'),
      el('p','','Misi gagal ketika target ketiga terlewat. Kamu mendapat satu kali retry. Jika gagal lagi, Guardian Challenge dimulai kembali dengan sepuluh soal baru.'),
      button(resume?'Lanjutkan misi':'START MISSION','primary',()=>catchMission(resume)));body.append(pane);
  }
  function failed(){
    screen('catch','Catch Character','MISSION FAILED');const pane=el('div','result-pane');
    if(!state.final.retry){pane.append(el('p','','Tiga target terlewat. Kamu masih memiliki satu percobaan.'),button('RETRY','primary',()=>{state.final.retry=1;state.final.phase='brief';save();catchBrief(false);}));}
    else{pane.append(el('p','','Percobaan ulang telah selesai. Mulai kembali sepuluh soal Guardian. Progres game utamamu tetap tersimpan.'),button('Mulai Guardian Challenge','primary',newGuardian));}
    body.append(pane);
  }
  function catchMission(resume){
    const f=state.final;if(!resume||!f.targets){f.targets=shuffle(words).slice(0,5).map(w=>w.id);f.targetIndex=0;f.misses=0;}
    f.phase='running';save();screen('catch','Misi penangkapan');
    const epoch=generation, hud=el('div','round-info'),counter=el('b'),miss=el('span'),field=el('div','catch-field'),msg=el('div','catch-msg');
    field.setAttribute('aria-label','Area tangkap');hud.append(counter,miss);body.append(hud,field,msg);
    const sync=()=>{counter.textContent='Target '+(f.targetIndex+1)+' / 5';miss.textContent='Terlewat '+f.misses+' / 3';};sync();
    const active=new Set();let live=false;
    cleanup=()=>{live=false;for(const anim of active)anim.cancel();active.clear();};
    async function wave(){
      if(generation!==epoch)return;
      sync();const w=words.find(v=>v.id===f.targets[f.targetIndex]);live=true;
      for(let n=1;n<=3;n++){
        msg.replaceChildren(document.createTextNode('Dengarkan target · '+n+' / 3'));
        const ok=await play(w);if(generation!==epoch)return;
        if(!ok){msg.replaceChildren(button('Dengarkan target','primary',wave));return;}
      }
      msg.textContent='Tangkap gambar yang sesuai.';
      const group=[w,...shuffle(words.filter(v=>v.id!==w.id)).slice(0,2)];
      const stream=shuffle(group.flatMap(item=>Array(2+Math.floor(Math.random()*3)).fill(item)));let remaining=stream.length,issued=0;
      function settle(targetMiss){
        if(!live||generation!==epoch)return;
        if(targetMiss){f.misses++;save();sync();if(f.misses>=3){f.phase='failed';save();failed();return;}}
        if(--remaining===0){
          if(++f.targetIndex>=5){
            const catchBase=[100,80,60][Math.min(2,f.misses)];
            const catchScore=Math.max(0,catchBase-(f.retry?10:0));
            f.catchScore=catchScore;f.phase='complete';state.guardianComplete=true;
            const quizScore=Number(f.quizScore)||average(f.quizScores||[]);
            const finalScore=Math.round((quizScore*.7+catchScore*.3)*100)/100;
            state.finalScores=state.finalScores||{};state.finalScores.guardian=Math.max(Number(state.finalScores.guardian)||0,finalScore);
            const savedScore=state.finalScores.guardian;
            const reward=window.MufroProgress?.recordGameResult({planetId:topic,gameId:'guardian',score:savedScore})||null;
            save();refreshMap();screen('guardian',subject+' Planet','Misi selesai');
            const result=el('div','result-pane');
            result.append(el('p','','Guardian Quiz: '+quizScore.toFixed(1)+' / 100.'),el('p','','Catch Character: '+catchScore+' / 100.'),el('p','','Guardian Final Score: '+savedScore.toFixed(1)+' / 100. (Quiz 70% + Catch Character 30%)'));
            if(f.retry)result.append(el('p','','Skor Catch Character telah dikurangi 10 poin karena berhasil pada percobaan ulang.'));
            addAchievementFeedback(result,reward,savedScore);
            result.append(button('Kembali ke peta','primary',leave));body.append(result);
          }
          else{save();wave();}
        }
      }
      function spawn(item,lane){
        let finished=false;
        const b=button('','flying-object',()=>{if(finished||!live)return;if(item!==w){b.classList.add('decoy');return;}finish(false);});
        b.setAttribute('aria-label',item.idn);b.append(image(item,true));b.style.top=lane+'%';field.append(b);
        const animation=b.animate([{transform:'translateX('+field.clientWidth+'px) rotate(-4deg)'},{transform:'translateX(-114px) rotate(4deg)'}],{duration:5200+Math.random()*900,easing:'linear',fill:'forwards'});active.add(animation);
        function finish(escaped){if(finished)return;finished=true;animation.onfinish=null;animation.cancel();active.delete(animation);b.remove();settle(escaped&&item===w);}
        animation.onfinish=()=>finish(true);
      }
      function release(){
        if(!live||generation!==epoch)return;
        const lanes=shuffle([8,36,65]),pair=Math.random()<.36?2:1;
        for(let i=0;i<pair&&issued<stream.length;i++)spawn(stream[issued++],lanes[i]);
        if(issued<stream.length)later(release,900+Math.random()*450);
      }
      release();
    }
    wave();
  }
})();
