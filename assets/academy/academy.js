(() => {
  'use strict';
  const topic=document.currentScript.dataset.topic, words=window.MUFRO_WORDS[topic], C=window.MufroChallenges, shuffle=C.shuffle;
  const root='../../';
  // Standalone HTTP links enter the same account session as the orbit iframe.
  if(window===window.top && location.protocol!=='file:'){
    const topics=['fruits','animals','family-home','school','food','professions','places','time-days','seasons-days','numbers'];
    const url=new URL(root+'index.html',location.href);
    const game=new URLSearchParams(location.search).get('aktivitas');
    if(['memory','word','letter','sound','learn'].includes(game))url.searchParams.set('aktivitas',game);
    url.hash='world-'+String(topics.indexOf(topic)+1).padStart(2,'0');location.replace(url);return;
  }
  const subject={'fruits':'Fruits','animals':'Animal','family-home':'Family and Home','school':'School','food':'Food','professions':'Profession','places':'Places','time-days':'Colors and Time','seasons-days':'Seasons and Days','numbers':'Numbers'}[topic];
  const games=['memory','word','letter','sound'];
  const titles={learn:'Learn Mufrodat',memory:'Memory Quest',word:'Word Explorer',letter:'Letter Forge',sound:'Sound Hunter',guardian:'Planet Guardian Challenge',catch:'Catch Character'};
  const briefs={
    learn:['Jelajahi kosakata','Lihat ilustrasi, baca tulisan Arab dan artinya, lalu pilih Dengarkan untuk mendengar pelafalan. Kamu bebas membuka kembali kartu mana pun.','Buka modul'],
    memory:['Cocokkan lima pasangan','Buka dua kartu. Pasangkan gambar dengan kata Arab yang tepat. Pasangan yang cocok tetap terbuka dan memperdengarkan kosakatanya. Kamu boleh mencoba lagi.','Mulai Memory Quest'],
    word:['Temukan kata di antara huruf','Gunakan gambar dan arti sebagai petunjuk. Telusuri huruf satu per satu dengan jari atau mouse, lalu lepaskan di huruf terakhir. Level pertama memakai jalur mendatar dan vertikal. Level kedua juga memakai diagonal. Temukan tiap bagian frasa secara berurutan.','Mulai Word Explorer'],
    letter:['Rangkai kata dari huruf','Gunakan gambar untuk menyusun huruf dari kanan ke kiri. Pada level pertama semua huruf terpakai. Pada level kedua ada huruf tambahan dengan bentuk mirip.','Mulai Letter Forge'],
    sound:['Kenali kata melalui pendengaran','Selesaikan tiga sesi dengan kosakata yang sama. Dengarkan dan pilih gambar, dengarkan dan pilih tulisan Arab, lalu cocokkan gambar dengan satu dari tiga rekaman.','Mulai Sound Hunter'],
    guardian:['Tantangan akhir planet','Selesaikan sepuluh tantangan acak dari empat game di planet ini. Setelah itu, lanjutkan ke Catch Character.','Mulai Guardian Challenge']
  };
  if(topic==='numbers')briefs.word[1]='Temukan nama bilangan dalam bahasa Arab. Di kedua level, jalur hanya mendatar atau vertikal. Geser dari huruf pertama ke huruf terakhir tanpa berbelok.';
  const sessionNames=['Listen & Find','Listen & Choose','Sound Match'];
  const $=s=>document.querySelector(s);
  function el(tag,cls='',text=''){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
  function button(label,cls,fn){const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
  function ar(text){const s=el('span','arabic notranslate',text);s.lang='ar';s.dir='rtl';s.translate=false;return s;}
  function image(w,neutral=false){const img=el('img','vocab-art');img.src=root+w.img;img.alt=neutral?'Ilustrasi kosakata':w.idn;img.decoding='async';return img;}
  function speaker(){const span=el('span','speaker');span.setAttribute('aria-hidden','true');span.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/></svg>';return span;}
  function clue(w,withMeaning=true){const panel=el('div','clue');panel.append(image(w));if(withMeaning||w.group==='days')panel.append(el('h3','',w.idn));return panel;}
  const split=(list,n)=>Array.from({length:Math.ceil(list.length/n)},(_,k)=>list.slice(k*n,(k+1)*n));
  const sizes={memory:5,word:5,letter:words.length===20?4:5,sound:4};
  const byId=new Map(words.map(w=>[w.id,w]));
  const storageKey=window.MufroLicense.key(topic);
  const randomSeed=()=>Math.floor(Math.random()*0xffffffff);
  const taskScore=mistakes=>mistakes<=0?100:mistakes===1?80:mistakes===2?60:40;
  const average=list=>list.length?list.reduce((sum,value)=>sum+value,0)/list.length:0;
  const storedRoundScore=value=>{
    if(Number.isFinite(value))return value;
    if(Array.isArray(value)&&value.length){const mean=average(value);return mean<=1?mean*100:mean;}
    if(value&&Number.isFinite(value.score))return value.score;
    return 0;
  };
  let state={done:{},final:null,guardianComplete:false,tracks:{},achievements:{}};
  try{const value=JSON.parse(localStorage.getItem(storageKey));if(value&&value.done&&typeof value.done==='object')state={...state,...value};}catch{}
  // Topic IDs are stable account keys. Keep v6 scores and unlocks while replacing
  // only decks that refer to retired clock or day clues.
  if(!state.contentV7 && (topic==='time-days'||topic==='numbers')){
    const oldTotal=g=>Math.ceil((topic==='numbers'?50:35)/sizes[g]);
    if(games.every(g=>state.done[g]>=oldTotal(g)))state.guardianUnlocked=true;
    if(topic==='time-days'){
      if(Object.keys(state.tracks).length||state.final||state.roundScores||Object.keys(state.done).length){
        state.archiveV6={tracks:state.tracks,roundScores:state.roundScores,bags:state.bags,final:state.final,done:{...state.done}};
      }
      state.tracks={};state.roundScores={};state.bags={};state.final=null;
    }
    state.contentV7=true;
  }
  // Dismiss obsolete incomplete drafts only when their referenced items have retired.
  if(state.final?.quests?.some(q=>!byId.has(q.id))||state.final?.targets?.some(id=>!byId.has(id)))state.final=null;
  const tracks=state.tracks;
  const rounds={};
  function groups(g,track){
    const list=track.order.map(id=>byId.get(id));
    const result=track.legacySound ? [...split(list.slice(0,50),4),...split(list.slice(50),4)] : split(list,sizes[g]);
    // A closing Memory round always has five different pairs.
    const last=result.at(-1);
    if(g==='memory'&&last.length<5)last.push(...list.filter(w=>!last.includes(w)).slice(0,5-last.length));
    return result;
  }
  for(const g of games){
    const historical=Object.fromEntries(Object.entries(state.roundScores?.[g]||{}).filter(([,score])=>Number.isFinite(score)));
    const track=tracks[g] ||= {order:shuffle(words.map(w=>w.id)),active:{},scores:historical,finished:Number.isFinite(state.finalScores?.[g]),completedOnce:Number.isFinite(state.finalScores?.[g])};
    track.scores ||= {};track.active ||= {};
    const valid=[...new Set((track.order||[]).filter(id=>byId.has(id)))];
    const missing=words.filter(w=>!valid.includes(w.id)).map(w=>w.id);
    if(topic==='numbers'&&valid.length===50&&g==='sound')track.legacySound=true;
    if(missing.length||track.order?.length!==valid.length){
      track.order=[...valid,...shuffle(missing)];
      track.finished=false;
    }
    for(const [i,run] of Object.entries(track.active)){
      if(run.ids?.some(id=>!byId.has(id))||g==='memory'&&run.ids?.length!==5)delete track.active[i];
    }
    rounds[g]=groups(g,track);
    if(topic==='time-days'&&state.archiveV6&&!state.archiveV6.mapped){
      const old=Math.ceil(35/sizes[g]);
      const done=state.done[g]||0,total=rounds[g].length;
      state.done[g]=done>=old?total:Math.min(total-1,Math.ceil(done*total/old));
    }
  }
  if(state.archiveV6)state.archiveV6.mapped=true;
  let lastSnapshot=null;
  function save(){
    try{
      const raw=localStorage.getItem(storageKey);
      const stored=raw!==lastSnapshot && raw?JSON.parse(raw):null;
      if(stored){
        state.master=!!(stored.master || state.master);
        state.guardianComplete=!!(stored.guardianComplete || state.guardianComplete);
        for(const g of [...games,'guardian','catch']){
          const best=stored.achievements?.[g]?.best;
          if(Number.isFinite(best)&&best>(state.achievements[g]?.best??-1))state.achievements[g]={best};
          if(stored.done?.[g]&&(!state.archiveV6||stored.contentV7))state.done[g]=Math.max(stored.done[g],state.done[g]||0);
        }
      }
      const snapshot=JSON.stringify(state);if(raw===snapshot){lastSnapshot=snapshot;return true;}
      localStorage.setItem(storageKey,snapshot);lastSnapshot=snapshot;
      try{window.parent.MufroAccount?.savePlanet(topic,snapshot);}catch{}
      return true;
    }catch{return false;}
  }
  save();
  const completed=g=>Math.min(rounds[g].length,Math.max(0,Number(state.done[g])||0));
  const unlockedGuardian=()=>state.guardianUnlocked||state.guardianComplete||games.every(g=>completed(g)===rounds[g].length);
  const scene=el('section','academy');scene.id='academy';scene.hidden=true;scene.setAttribute('aria-label','Program MUFROVERSE');document.body.append(scene);
  const modal=$('#modal'),shell=$('.shell'),back=$('#back'),passport=$('#passport'),logo=root+'assets/identity/96278770b2bc.webp';
  const bridges=[...document.querySelectorAll('.site[data-id]')];
  let generation=0,timers=new Set(),cleanup=null,program='',body,status,stageTitle,lastSite=null;
  const soundManager=window.MufroAudio;
  function stopAudio(){soundManager.stop();}
  function play(w){return soundManager.speak(root+w.audio);}
  function prime(list){soundManager.prime(list.map(w=>root+w.audio));}
  function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);return id;}
  function reset(){
    generation++;for(const t of timers)clearTimeout(t);timers.clear();stopAudio();
    if(cleanup){cleanup();cleanup=null;}
  }
  function feedback(text){if(status)status.textContent=text;}
  function hideMap(hide){if(shell.hidden!==hide)soundManager.mix(hide);if(shell.hidden!==hide){shell.hidden=hide;document.dispatchEvent(new Event('mufro:map-visibility'));}scene.hidden=!hide;document.body.classList.toggle('in-academy',hide);window.scrollTo(0,0);}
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
    $('#badges span').textContent=[...games,'guardian','catch'].filter(g=>MufroLicense.tier(state.achievements[g]?.best)!=='locked').length+' / 6';
    $('#count').textContent=count+' / 5';$('#bar').style.width=count/5*100+'%';
  }
  function leave(){
    reset();hideMap(false);scene.replaceChildren();document.title=originalTitle;refreshMap();MufroMap.emerge();lastSite?.focus({preventScroll:true});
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
  passport.onclick=()=>{if(MufroMap.busy)return;$('.mission-icon').hidden=true;openModal('MUFRO LICENSE',subject+' Planet',games.map(g=>titles[g]+'  '+completed(g)+' / '+rounds[g].length).join('\n')+'\nGuardian  '+(state.guardianComplete?'Selesai':'Belum selesai'),'Kembali ke peta');};
  bridges.forEach(s=>{s.onclick=()=>{
    if(MufroMap.busy)return;
    lastSite=s;const g=s.dataset.id;
    const icon=$('.mission-icon');
    icon.hidden=false;icon.src=s.querySelector('.building').src;
    if(g==='guardian'&&!unlockedGuardian()){openModal(titles[g],s.dataset.place,'Selesaikan seluruh ronde Memory Quest, Word Explorer, Letter Forge dan Sound Hunter di planet ini untuk membuka Guardian.','Kembali ke peta');return;}
    const [objective,detail,go]=briefs[g];
    MufroMap.walk(g,()=>openModal(titles[g],s.dataset.place,objective+'. '+detail,go,()=>{if(g==='learn')study();else if(g==='guardian')enterFinal();else roundMenu(g);}));
  };});
  const learnLabel=document.querySelector('.site[data-id="learn"] .label strong');if(learnLabel)learnLabel.textContent=titles.learn;
  refreshMap();
  const direct=new URLSearchParams(location.search).get('aktivitas');
  if(direct==='learn')queueMicrotask(study);
  if(games.includes(direct))queueMicrotask(()=>runRound(direct,Math.min(completed(direct),rounds[direct].length-1)));
  function screen(g,sub,title){
    reset();program=g;hideMap(true);scene.dataset.program=g;
    let eyebrow=scene.querySelector('.ac-eyebrow');
    if(!eyebrow){
      const top=el('header','ac-nav'),brand=el('div','ac-brand'),badge=el('img');badge.src=logo;badge.alt='';brand.append(badge,el('b','','MUFROVERSE'));
      const pilot=button('','pilot',()=>MufroLicense.open(topic));pilot.setAttribute('aria-label','Koleksi pencapaian');
      MufroMap.pilot(pilot);
      top.append(brand,pilot,button('←  Peta Misi','map-return',leave));
      const inner=el('div','ac-wrap'),heading=el('div','ac-heading');
      eyebrow=el('div','ac-eyebrow');stageTitle=el('h1');stageTitle.tabIndex=-1;heading.append(eyebrow,stageTitle);
      status=el('div','ac-feedback');status.setAttribute('role','status');status.setAttribute('aria-live','polite');body=el('div','ac-body');
      inner.append(heading,body,status);scene.append(top,inner);
    }else{body.replaceChildren();status.textContent='';}
    const index=['memory','word','letter','sound','guardian'].indexOf(g)+1;
    const live=!title&&sub&&(/^(Ronde |Tantangan |Misi )/.test(sub));
    scene.dataset.stage=live?'live':'menu';
    scene.dataset.activity=g;
    eyebrow.textContent=g==='catch'?'Planet Guardian Challenge':subject+' Planet'+(live&&index?'   /   0'+index:(sub?'   /   '+sub:''));
    stageTitle.textContent=title||titles[g];
    document.title=stageTitle.textContent+' · '+subject+' | MUFROVERSE';
    scene.scrollTop=0;stageTitle.focus({preventScroll:true});
  }
  function instructions(g,session){
    scene.dataset.activity=g;
    const text={memory:'Pasangkan gambar dengan kata Arab yang tepat.',word:'Telusuri huruf untuk membentuk kata.',letter:'Susun huruf dari kanan ke kiri.',sound:['Dengarkan dan pilih gambar yang tepat.','Dengarkan dan pilih kata Arab yang tepat.','Pilih rekaman yang sesuai dengan gambar.'][session-1],catch:'Tangkap gambar yang sesuai.'};
    body.append(el('div','objective',text[g]));
  }
  function context(){
    const epoch=generation;return {body,words,el,button,ar,image,clue,speaker,root,feedback,
      later:(fn,ms)=>later(()=>{if(generation===epoch)fn();},ms),speak:play,prime,correct:w=>soundManager.correct(root+w.audio,program==='guardian'),effect:kind=>soundManager.effect(kind)};
  }
  function study(){
    screen('learn',words.length+' kosakata');
    const grid=el('div','learn-grid');
    words.forEach((w,i)=>{
      const card=el('article','learn-card'),art=el('div','image-well'),img=image(w);if(i>=8)img.loading='lazy';art.append(img);
      const details=el('div','learn-details'),listen=button('Dengarkan','listen',async()=>{const epoch=generation;const played=await play(w);if(!played && epoch===generation && document.activeElement===listen)feedback('Audio belum dapat diputar. Ketuk Dengarkan untuk mencoba lagi.');});listen.prepend(speaker());details.append(ar(w.ar),el('p','word-meaning',w.idn),listen);card.append(art,details);grid.append(card);
    });body.append(grid);
  }
  function roundMenu(g){
    screen(g,'Ronde');const length=rounds[g].length,total=completed(g);
    const top=el('div','progress-summary');top.append(el('strong','',total+' / '+length+' ronde selesai'));const meter=el('progress');meter.max=length;meter.value=total;top.append(meter);body.append(top);
    const grid=el('div','round-grid');
    rounds[g].forEach((items,i)=>{
      const b=button('','round-card',()=>runRound(g,i));b.disabled=i>total;
      const hasScore=tracks[g].scores[i]!==undefined;
      b.append(el('span','round-state',hasScore?'Dinilai · '+Math.round(storedRoundScore(tracks[g].scores[i]))+'/100':tracks[g].active[i]?'Lanjutkan':i<total?'Terbuka · pernah selesai':i===total?'Terbuka':'Terkunci'),el('strong','','Ronde '+(i+1)),el('span','',items.length+' kosakata'));grid.append(b);
    });body.append(grid);
  }
  function freshRun(g, index){
    return {scoreSchema:2,level:1,step:0,seed:randomSeed(),ids:rounds[g][index].map(w=>w.id),
      errors:0,taskErrors:{},taskScores:[],sessionScores:[],draft:{}};
  }
  function flash(node,cls){
    if(!node)return;
    node.classList.remove(cls);void node.offsetWidth;node.classList.add(cls);
    later(()=>node.classList.remove(cls),480);
  }
  function stageContext(run,game){
    const ctx=context(),playCorrect=ctx.correct;
    return Object.assign(ctx,{
      draft:run.draft,
      persist:save,
      mistake(){
        if(game==='guardian'||game==='memory')run.errors=(run.errors||0)+1;
        else if(game==='word'||game==='letter'){
          run.taskErrors ||= {};
          run.taskErrors[run.step]=(run.taskErrors[run.step]||0)+1;
        }else if(game==='sound'){
          run.taskErrors ||= {};
          const key=run.level+':'+run.step;
          run.taskErrors[key]=(run.taskErrors[key]||0)+1;
        }
        save();if(game==='guardian')flash(body.querySelector('.round-info'),'fx-wrong');
      },
      completeTask(){
        run.taskScores ||= [];
        run.taskScores.push(taskScore(run.errors||0));
        run.errors=0;save();
      },
      correct(w){if(game==='guardian')flash(body.querySelector('.round-info'),'fx-correct');return playCorrect(w);},
    });
  }
  function runRound(g,index){
    if(index>completed(g))return roundMenu(g);
    const track=tracks[g];
    if(track.finished){
      track.order=C.shuffle(words.map(w=>w.id));track.scores={};track.active={};track.finished=false;
      delete track.legacySound;rounds[g]=groups(g,track);
    }
    let run=track.active[index];
    if(!run||run.scoreSchema!==2){
      const previous=run;
      run=freshRun(g,index);
      if(previous){
        if(Array.isArray(previous.ids)&&previous.ids.length)run.ids=previous.ids;
        if(Number.isFinite(previous.seed))run.seed=previous.seed;
        run.migrationNotice=true;
      }
      track.active[index]=run;save();
    }
    const group=run.ids.map(id=>byId.get(id)).filter(Boolean);
    const max=g==='sound'?3:g==='memory'?1:2;
    function finishRound(roundScore){
      track.scores[index]=roundScore;
      delete track.active[index];
      return completeRound(g,index);
    }
    function show(){
      screen(g,'Ronde '+(index+1));
      const {step,level}=run;
      const h=g==='sound'?sessionNames[level-1]:g==='memory'?'Cocokkan pasangan':g==='word'?(level===1||topic==='numbers'?'Horizontal & vertikal':'Horizontal, vertikal & diagonal'):(level===1?'Letter Builder':'Master Builder');
      instructions(g,level);
      const info=el('div','round-info');info.append(el('b','','Ronde '+(index+1)+' / '+rounds[g].length),el('span','mode-name',h),el('span','',g==='memory'?(group.length*2)+' kartu':(g==='sound'?'Sesi ':'Level ')+level+' / '+max+'   ·   Kata '+(step+1)+' / '+group.length));body.append(info);
      if(run.migrationNotice){body.append(el('p','task-hint','Aturan penilaian diperbarui. Ronde yang sedang berjalan dimulai ulang; ronde selesai dan badge terbaik tetap disimpan.'));run.migrationNotice=false;save();}
      const c=stageContext(run,g);
      function next(){
        run.draft={};
        if(g==='memory'){
          return finishRound(average(run.taskScores||[]));
        }
        run.step++;
        if(run.step>=group.length){
          run.step=0;
          if(g==='sound'){
            const sessionTasks=group.map((_,i)=>taskScore(run.taskErrors?.[level+':'+i]||0));
            run.sessionScores ||= [];run.sessionScores[level-1]=average(sessionTasks);
          }
          run.level++;
        }
        if(run.level>max){
          const roundScore=g==='sound'?average(run.sessionScores||[]):average(group.map((_,i)=>taskScore(run.taskErrors?.[i]||0)));
          return finishRound(roundScore);
        }
        save();show();
      }
      C.seeded(run.seed+level*107+step*1009,()=>{
        if(g==='memory')C.memory(c,group,next,()=>c.completeTask());
        if(g==='word')C.explorer(c,group[step],level,next);
        if(g==='letter')C.forge(c,group[step],level,next);
        if(g==='sound')C.sound(c,group[step],level,group,next);
      });
    }
    show();
  }
  function completeRound(g,index){
    const previouslyCompleted=!!tracks[g].completedOnce || completed(g)===rounds[g].length;
    state.done[g]=Math.max(completed(g),index+1);
    const track=tracks[g];
    const roundScore=storedRoundScore(track.scores[index]);
    track.finished=Object.keys(track.scores).length===rounds[g].length;
    save();refreshMap();
    if(track.finished){
      const finalScore=Math.round(average(Object.values(track.scores).map(storedRoundScore)));
      track.completedOnce=true;save();
      return showScore(g,finalScore,()=>roundMenu(g),!previouslyCompleted);
    }
    screen(g,'Ronde '+(index+1),'Ronde selesai');
    const panel=el('div','result-pane');panel.append(el('p','',titles[g]+' · Skor ronde '+Math.round(roundScore)+' / 100 · '+Object.keys(track.scores).length+' dari '+rounds[g].length+' ronde dinilai pada siklus ini.'));
    if(index+1<rounds[g].length)panel.append(button('Mulai ronde '+(index+2),'primary',()=>runRound(g,index+1)));
    panel.append(button('Daftar ronde','secondary',()=>roundMenu(g)));body.append(panel);
  }
  function showScore(g,score,backToGame,completionEvent=true,catchScore=null){
    let bonus=null;
    if(Number.isFinite(catchScore)){
      const previous=state.achievements.catch?.best||0, best=Math.max(previous,catchScore);
      const rank=MufroLicense.tier(best),old=MufroLicense.tier(previous);
      state.achievements.catch={best};
      bonus={score:catchScore,best,rank,upgraded:rank!==old,xp:MufroLicense.xpForTier(rank)-MufroLicense.xpForTier(old)};
    }
    const before=state.achievements[g]?.best||0, beforeTier=MufroLicense.tier(before);
    const best=Math.max(before,score), tier=MufroLicense.tier(best);
    state.achievements[g]={best};
    const masterBefore=!!state.master;
    if([...games,'guardian','catch'].every(game=>MufroLicense.tier(state.achievements[game]?.best)!=='locked'))state.master=true;
    const persisted=save();
    const master=persisted&&!masterBefore&&state.master;
    const galacticResult=persisted?MufroLicense.syncGalacticMaster():{newlyUnlocked:false,unlocked:false};
    const badgeXP=persisted?Math.max(0,MufroLicense.xpForTier(tier)-MufroLicense.xpForTier(beforeTier)):0;
    const masterXP=master?500:0, galacticXP=galacticResult.newlyUnlocked?1000:0;
    const xp=badgeXP+masterXP+galacticXP+(persisted?bonus?.xp||0:0);
    const newTier=persisted&&beforeTier!==tier, galactic=!!galacticResult.newlyUnlocked;
    if(!completionEvent&&!newTier&&!master&&!galactic&&!bonus?.upgraded){
      screen(g,'Replay result','Hasil replay');
      const panel=el('div','result-pane');
      panel.append(el('p','',titles[g]+' selesai dimainkan kembali.'),el('strong','replay-score','Skor sesi ini: '+score+' / 100'),el('p','',tier==='locked'?'Belum ada badge baru. Raih minimal 60 untuk membuka Bronze.':'Badge terbaik saat ini: '+tier.toUpperCase()+' ('+best+'/100). Tidak ada hadiah XP baru pada replay ini.'),button('Kembali ke daftar ronde','primary',backToGame));
      if(bonus)panel.prepend(el('p','','Catch Character · '+bonus.score+' / 100 · '+(bonus.rank==='locked'?'Belum terbuka':bonus.rank.toUpperCase())));
      body.append(panel);return;
    }
    screen(g,completionEvent?'Game completed':'Achievement upgrade',completionEvent?'Permainan selesai':'Pencapaian diperbarui');
    scene.dataset.stage='award';
    MufroLicense.result(body,{topic,game:g,bonus,score,tier,newTier,first:beforeTier==='locked',master,galactic,completionEvent,badgeXP,masterXP,galacticXP,xp,persisted},backToGame);
  }
  function drawCycle(key,count){
    state.bags ||= {};
    let bag=state.bags[key]=(state.bags[key]||[]).filter(id=>byId.has(id));
    const drawn=[];
    while(drawn.length<count){
      if(!bag.length){
        const shuffled=shuffle(words.map(w=>w.id));
        // Keep a session distinct even when it straddles two complete cycles.
        bag.push(...shuffled.filter(id=>!drawn.includes(id)),...shuffled.filter(id=>drawn.includes(id)));
      }
      drawn.push(bag.shift());
    }
    return drawn;
  }
  function newGuardian(){
    const deck=drawCycle('guardian',10);
    const types=shuffle([...games,...games,...shuffle(games).slice(0,2)]);
    const quests=deck.map((id,i)=>({id,g:types[i],level:1+Math.floor(Math.random()*2),session:1+Math.floor(Math.random()*3)}));
    state.final={scoreSchema:2,phase:'questions',i:0,quests,retry:0,marks:[],seed:randomSeed(),draft:{},errors:0};save();guardian();
  }
  function enterFinal(){
    const f=state.final;
    if(!f||f.phase==='complete'||f.scoreSchema!==2)return newGuardian();
    if(f.phase==='questions')return guardian();
    if(f.phase==='failed')return failed();
    if(f.phase==='running'){catchBrief(true);return;}
    catchBrief(false);
  }
  function guardian(){
    const f=state.final,q=f.quests[f.i],w=words.find(x=>x.id===q.id);
    screen('guardian','Tantangan '+(f.i+1)+' / 10');
    instructions(q.g,q.session);
    const d=el('div','round-info');d.append(el('b','','Soal '+(f.i+1)+' / 10'),el('span','',titles[q.g]),el('span','',q.g==='sound'?sessionNames[q.session-1]:q.g==='memory'?'Temukan pasangan':'Level '+q.level));body.append(d);
    f.draft ||= {};f.errors ||= 0;f.marks ||= [];f.seed ||= randomSeed();save();
    const c=stageContext(f,'guardian');c.prime([w]);
    const next=()=>{f.marks.push(taskScore(f.errors||0));f.errors=0;f.draft={};if(++f.i===10){f.phase='brief';save();catchBrief(false);}else{save();guardian();}};
    C.seeded(f.seed + f.i*1009,()=>{
    if(q.g==='memory')C.memory(c,shuffle([w,...shuffle(words.filter(v=>v!==w)).slice(0,4)]),next);
    if(q.g==='word')C.explorer(c,w,q.level,next);
    if(q.g==='letter')C.forge(c,w,q.level,next);
    if(q.g==='sound')C.sound(c,w,q.session,words,next);
    });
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
    const f=state.final;if(!resume||!f.targets){f.targets=drawCycle('catch',5);f.targetIndex=0;f.misses=0;}
    f.phase='running';save();screen('catch','Misi penangkapan');prime(words.filter(w=>f.targets.includes(w.id)));
    instructions('catch');
    const epoch=generation, hud=el('div','round-info'),counter=el('b'),miss=el('span'),field=el('div','catch-field'),msg=el('div','catch-msg');
    const targetPanel=el('div','catch-target'),targetCaption=el('span','catch-target-label','TARGET VOCABULARY'),targetArabic=ar('');
    const replay=button('','replay-target',()=>{const w=byId.get(f.targets[f.targetIndex]);if(w)play(w);});
    replay.setAttribute('aria-label','Dengarkan target lagi');replay.append(speaker());replay.disabled=true;
    targetPanel.append(replay,targetCaption,targetArabic);
    field.setAttribute('aria-label','Area tangkap');hud.append(counter,miss);body.append(hud,targetPanel,field,msg);
    const sync=()=>{const target=words.find(v=>v.id===f.targets[f.targetIndex]);counter.textContent='Target '+(f.targetIndex+1)+' / 5';miss.textContent='Terlewat '+f.misses+' / 3  '+'♥'.repeat(3-f.misses);if(target)targetArabic.textContent=target.ar;};sync();
    const active=new Set();let live=false,releasePending=null;
    const audioDialog=$('.muf-audio-dialog');
    const paused=()=>document.hidden||audioDialog?.open||$('#licenseCollection')?.open;
    const syncPause=()=>{
      for(const anim of active)if(anim.playState!=='finished')paused()?anim.pause():anim.play();
      if(!paused()&&releasePending){const resume=releasePending;releasePending=null;resume();}
    };
    const watch=new MutationObserver(syncPause);
    watch.observe(audioDialog,{attributes:true,attributeFilter:['open']});
    document.addEventListener('visibilitychange',syncPause);
    document.addEventListener('mufro:collection',syncPause);
    cleanup=()=>{live=false;watch.disconnect();releasePending=null;
      document.removeEventListener('visibilitychange',syncPause);document.removeEventListener('mufro:collection',syncPause);
      for(const anim of active)anim.cancel();active.clear();};
    // A forgiving margin on empty space helps taps just beyond a moving disc.
    field.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||e.target.closest('.flying-object')||paused())return;
      let nearest=null,distance=e.pointerType==='touch'?22:14;
      for(const b of field.querySelectorAll('.flying-object')){
        const r=b.getBoundingClientRect(),d=Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)-r.width/2;
        if(d<distance){distance=d;nearest=b;}
      }
      if(nearest){e.preventDefault();nearest.click();}
    });
    async function wave(){
      if(generation!==epoch)return;
      sync();replay.disabled=true;const w=words.find(v=>v.id===f.targets[f.targetIndex]);live=true;
      const group=[w,...shuffle(words.filter(v=>v.id!==w.id)).slice(0,2)];
      // Decode this wave's three artworks while the existing prompt plays.
      const artworks=group.map(item=>{const img=new Image();img.src=root+item.img;img.decode().catch(()=>{});return img;});
      for(let n=1;n<=3;n++){
        msg.replaceChildren(document.createTextNode('Dengarkan target · '+n+' / 3'));
        const ok=await play(w);if(generation!==epoch)return;
        if(!ok){msg.replaceChildren(button('Dengarkan target','primary',()=>{msg.replaceChildren();wave();}));return;}
      }
      msg.textContent='Ketuk semua gambar yang cocok.';replay.disabled=false;
      const stream=shuffle(group.flatMap(item=>Array(2+Math.floor(Math.random()*3)).fill(item)));let remaining=stream.length,issued=0;
      const total=stream.filter(v=>v===w).length;
      let caught=0,passed=0;
      function showCount(){
        msg.textContent='Tertangkap '+caught+' / '+total+'  ·  '+(caught+passed<total?'Ketuk gambar yang cocok.':'Gelombang selesai.');
      }
      showCount();
      function settle(targetMiss){
        if(!live||generation!==epoch)return;
        if(targetMiss){passed++;showCount();flash(field,'fx-miss');soundManager.effect('wrong');f.misses++;save();sync();if(f.misses>=3){f.phase='failed';save();failed();return;}}
        if(--remaining===0){
          if(++f.targetIndex>=5){f.phase='complete';const firstGuardianCompletion=!state.guardianComplete;state.guardianComplete=true;save();refreshMap();if(f.marks?.length===10){
            const quiz=average(f.marks||[]);
            const catchBaseByMisses=[100,80,60,40];
            const catchBase=Math.max(0,catchBaseByMisses[Math.min(3,f.misses)]-10*(f.retry||0));
            showScore('guardian',Math.round(.7*quiz+.3*catchBase),leave,firstGuardianCompletion,catchBase);
          }else{screen('guardian',subject+' Planet','Misi selesai');body.append(el('p','','Progres lama tersimpan. Mainkan Guardian kembali untuk memperoleh skor lengkap.'),button('Ke peta','primary',leave));}}
          else{save();wave();}
        }
      }
      function spawn(item,lane){
        let finished=false;
        const b=el('button','flying-object');b.type='button';b.dataset.lane=lane;
        function catchObject(){if(finished||!live||generation!==epoch||paused())return;if(item!==w){if(!b.classList.contains('decoy'))soundManager.effect('wrong');b.classList.add('decoy');return;}
          const hit=b.getBoundingClientRect(),bounds=field.getBoundingClientRect(),spark=el('span','catch-particles');
          spark.style.left=(hit.left-bounds.left+hit.width/2)+'px';spark.style.top=(hit.top-bounds.top+hit.height/2)+'px';
          field.append(spark);later(()=>spark.remove(),450);
          caught++;showCount();soundManager.effect('capture');flash(field,'fx-capture');finish(false);
        }
        b.addEventListener('pointerdown',event=>{
          if(!event.isPrimary||event.button!==0)return;
          event.preventDefault();catchObject();
        });
        // Keyboard and assistive activation have no preceding pointer press.
        b.addEventListener('click',event=>{catchObject();});
        b.setAttribute('aria-label',item.idn);const artwork=artworks[group.indexOf(item)].cloneNode(false);artwork.className='vocab-art';artwork.alt='Ilustrasi kosakata';artwork.decoding='async';artwork.draggable=false;b.append(artwork);b.style.top=((lane+.5)*100/3)+'%';field.append(b);
        const width=field.clientWidth,size=b.offsetWidth;
        const duration=Math.min(9600,Math.max(7200,(width+size)*5.7));
        const start=CSS.supports('width','100cqw')?'100cqw':width+'px';
        const animation=b.animate([{transform:'translateX('+start+')'},{transform:'translateX(-100%)'}],{duration,easing:'linear',fill:'forwards'});active.add(animation);
        if(paused())animation.pause();
        function finish(escaped){if(finished)return;finished=true;animation.onfinish=null;animation.cancel();active.delete(animation);b.remove();settle(escaped&&item===w);}
        animation.onfinish=()=>finish(true);
      }
      // Only release into a clear lane. Resizing, a paused tab or touch input
      // cannot spawn two targets on top of one another.
      function release(){
        if(!live||generation!==epoch)return;
        if(paused()){releasePending=release;return;}
        const right=field.getBoundingClientRect().right;
        const free=shuffle([0,1,2]).filter(n=>[...field.querySelectorAll('[data-lane="'+n+'"]')].every(b=>b.getBoundingClientRect().right<right-22));
        if(free.length)spawn(stream[issued++],free[0]);
        if(issued<stream.length)later(release,free.length?1080:180);
      }
      release();
    }
    wave();
  }
})();
