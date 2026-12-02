(() => {
  'use strict';
  const root = new URL('../../', document.currentScript.src);
  const games={memory:'Memory Quest',word:'Word Explorer',letter:'Letter Forge',sound:'Sound Hunter',guardian:'Guardian Challenge',master:'Planet Master Emblem'};
  const planets={fruits:'Fruits',animals:'Animals','family-home':'Family & Home',school:'School',food:'Food',professions:'Professions',places:'Places','time-days':'Time & Days',numbers:'Numbers'};
  function key(topic){
    let user;
    try{user=(window.parent.MufroAccount||window.MufroAccount)?.userId;}catch{}
    return 'mufroverse:academy:v1:'+topic+(user?':'+user:'');
  }
  const tier=score=>score>=90?'gold':score>=75?'silver':score>=60?'bronze':'locked';
  const xpByTier={locked:0,bronze:100,silver:150,gold:200};
  const xpForTier=rank=>xpByTier[rank]||0;
  const gameKeys=['memory','word','letter','sound','guardian'];
  const galacticStorageKey=()=>{let user;try{user=(window.parent.MufroAccount||window.MufroAccount)?.userId;}catch{}return 'mufroverse:galactic-master:v1'+(user?':'+user:'');};
  function readProgress(topic){try{return JSON.parse(localStorage.getItem(key(topic)))||{};}catch{return {};}}
  function readGalactic(){try{return localStorage.getItem(galacticStorageKey())==='true';}catch{return false;}}
  function syncGalacticMaster(){
    const already=readGalactic();
    const complete=Object.keys(planets).every(topic=>{const p=readProgress(topic);return gameKeys.every(game=>tier(p.achievements?.[game]?.best)!=='locked')&&!!p.master;});
    if(!complete)return {unlocked:already,newlyUnlocked:false,persisted:true};
    if(already)return {unlocked:true,newlyUnlocked:false,persisted:true};
    try{localStorage.setItem(galacticStorageKey(),'true');return {unlocked:true,newlyUnlocked:true,persisted:true};}
    catch{return {unlocked:false,newlyUnlocked:false,persisted:false};}
  }
  function collectionStats(){
    let badges=0,masters=0,xp=0;
    for(const topic of Object.keys(planets)){const p=readProgress(topic);for(const game of gameKeys){const rank=tier(p.achievements?.[game]?.best);if(rank!=='locked'){badges++;xp+=xpForTier(rank);}}if(p.master){masters++;xp+=500;}}
    const galactic=readGalactic();if(galactic)xp+=1000;
    return {badges,masters,primary:badges+masters,xp,galactic};
  }
  const cap=text=>text.charAt(0).toUpperCase()+text.slice(1);
  function node(tag,cls,text){
    const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
  }
  function button(text,cls,fn){
    const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;
  }
  function image(topic,game,rank){
    const img=node('img','license-medal');img.alt='';img.decoding='async';img.src=MufroBadgeArt.url(topic,game,rank);return img;
  }
  function galacticImage(unlocked){
    const img=node('img','license-medal galactic-medal');img.alt='Galactic Master achievement badge';img.decoding='async';img.src=MufroBadgeArt.galacticUrl(!!unlocked);return img;
  }
  function playerName(){
    try{return window.parent.document.getElementById('orbitProfileName')?.textContent || document.getElementById('orbitProfileName')?.textContent || 'Explorer';}catch{return 'Explorer';}
  }
  let collection;
  function createCollection(profile){
    const dialog=node('dialog','license-page');dialog.id='licenseCollection';dialog.setAttribute('aria-labelledby','licenseTitle');
    const content=node('div','license-inner'),close=button('←  Back to planets','license-back',()=>dialog.close());
    const heading=node('header','license-heading'),avatar=node('img');avatar.alt='';
    const intro=node('div'),title=node('h1','','MUFRO LICENSE'),name=node('strong','license-player');
    title.id='licenseTitle';intro.append(node('p','license-kicker','YOUR GALACTIC ACHIEVEMENTS'),title,name);
    heading.append(avatar,intro);
    const totals=node('p','license-totals'),status=node('p','license-local');
    status.setAttribute('role','status');content.append(close,heading,totals,status);
    const groups=new Map();
    Object.entries(planets).forEach(([topic,label],i)=>{
      const group=node('section','license-group'),row=node('header','license-world');
      const pic=node('i','license-globe');pic.style.backgroundImage='url("'+new URL('assets/orbit/globe-'+String(i+1).padStart(2,'0')+'.webp',root).href+'")';
      const tally=node('span','license-count');row.append(pic,node('h2','',label+' Planet'),tally);
      const grid=node('div','license-slots'),slots=new Map();
      for(const [game,label] of Object.entries(games)){
        const slot=node('div','license-slot'),badge=node('img','license-medal'),detail=node('small');
        badge.alt='';badge.loading='lazy';badge.decoding='async';slot.append(badge,node('b','',label),detail);
        slots.set(game,{slot,badge,detail});grid.append(slot);
      }
      groups.set(topic,{slots,tally});group.append(row,grid);content.append(group);
    });
    const galactic=node('section','license-galactic'),medal=node('img','license-medal galactic-medal');
    medal.alt='Galactic Master achievement badge';medal.loading='lazy';medal.decoding='async';
    const info=node('div','license-galactic-copy'),reward=node('p'),hint=node('small');
    info.append(node('p','license-kicker','ULTIMATE ACHIEVEMENT'),node('h2','','GALACTIC MASTER'),reward,hint);
    galactic.append(medal,info);content.append(galactic);
    const logout=button('Keluar dari akun','license-back',async()=>{try{await window.MufroAccount.signOut();}catch(e){status.textContent=e.message;}});
    content.append(logout);dialog.append(content);document.body.append(dialog);
    dialog.addEventListener('close',()=>{
      if(dialog.open)return;
      document.dispatchEvent(new CustomEvent('mufro:collection',{detail:false}));profile.focus({preventScroll:true});
    });
    return {dialog,close,groups,name,avatar,totals,status,galactic,medal,reward,hint,logout};
  }
  function open(){
    const profile=document.querySelector('.orbit-profile');
    if(!profile||collection?.dialog.open)return;
    const ui=collection ||= createCollection(profile);
    const set=(target,text)=>{if(target.textContent!==text)target.textContent=text;};
    const src=document.querySelector('#orbitAvatar').src;if(ui.avatar.src!==src)ui.avatar.src=src;
    set(ui.name,playerName());let xp=0,badges=0,masters=0;
    for(const [topic,{slots,tally}] of ui.groups){
      const progress=readProgress(topic);let owned=0;
      for(const [game,cell] of slots){
        const best=progress.achievements?.[game]?.best;
        const rank=game==='master'?(progress.master?'unlocked':'locked'):tier(best);
        if(rank!=='locked'){
          owned++;if(game==='master'){masters++;xp+=500;}else{badges++;xp+=xpForTier(rank);}
        }
        if(cell.rank===rank && cell.best===best)continue;
        if(cell.rank!==rank){cell.slot.className='license-slot '+rank;cell.badge.src=MufroBadgeArt.url(topic,game,rank);}
        cell.best=best;cell.rank=rank;
        set(cell.detail,game==='master'?(rank==='unlocked'?'Unlocked · +500 XP':'Locked · 500 XP'):(cap(rank)+(Number.isFinite(best)&&rank!=='locked'?' · '+best+'/100 · '+xpForTier(rank)+' XP':'')));
      }
      set(tally,owned+' / 6');
    }
    const unlocked=readGalactic();if(unlocked)xp+=1000;
    set(ui.totals,xp+' XP   ·   '+(badges+masters)+' / 54 primary achievements   ·   '+badges+' / 45 game badges   ·   '+masters+' / 9 planet emblems');
    if(ui.unlocked!==unlocked){
      ui.unlocked=unlocked;ui.galactic.className='license-galactic '+(unlocked?'unlocked':'locked');
      ui.medal.src=MufroBadgeArt.galacticUrl(unlocked);
      set(ui.reward,unlocked?'Unlocked · +1,000 XP':'Locked · Unlock all 45 Game Badges and 9 Planet Master Emblems.');
      set(ui.hint,unlocked?'All 54 primary achievements completed.':'Complete all primary achievements to unlock this final badge.');
    }
    const syncStatus=()=>set(ui.status,window.MufroAccount?.userId?window.MufroAccount.syncStatus:'Koleksi latihan pada browser ini.');
    if(!ui.listening){ui.listening=true;window.addEventListener('mufro:sync',syncStatus);}
    syncStatus();ui.logout.hidden=!window.MufroAccount?.userId;
    document.dispatchEvent(new CustomEvent('mufro:collection',{detail:true}));
    ui.dialog.showModal();ui.dialog.scrollTop=0;ui.close.focus({preventScroll:true});
  }
  function result(parent,info,done){
    const {topic,game,score,tier:rank,newTier,first,master,galactic,persisted,xp=0,badgeXP=0,masterXP=0,galacticXP=0,completionEvent=true}=info;
    const panel=node('section','award-panel'),group=node('div','award-copy');
    const earned=rank!=='locked';
    panel.append(image(topic,game,earned?rank:'locked'));
    const title=newTier?(first?'ACHIEVEMENT UNLOCKED!':'BADGE UPGRADED!'):(completionEvent?(earned?'GAME COMPLETED':'GAME COMPLETED · KEEP PRACTISING'):'ACHIEVEMENT UPDATED');
    const name=games[game]+' Badge';
    const points=node('strong','award-score','0 / 100');
    group.append(node('span','license-kicker',planets[topic]+' Planet'),points,node('h2','award-title',title),node('p','award-complete',completionEvent?'MISSION STATUS · COMPLETED':'REPLAY · ACHIEVEMENT UPDATED'),node('p','',earned?name+' · '+cap(rank):'Raih skor minimal 60 untuk membuka lencana '+games[game]+'.'));
    group.append(node('p','award-note',persisted?'+'+xp+' XP · Hasil tersimpan pada browser ini.':'Penyimpanan browser tidak tersedia. Hasil sesi ini belum tersimpan.'));
    if(master){const extra=node('div','award-extra'),copy=node('div');copy.append(node('b','','PLANET MASTER EMBLEM'),node('small','', '+500 XP · Lima game badge planet ini telah diperoleh.'));extra.append(image(topic,'master','unlocked'),copy);group.append(extra);}
    if(galactic){const extra=node('div','award-extra'),copy=node('div');copy.append(node('b','','GALACTIC MASTER'),node('small','', '+1,000 XP · Seluruh 54 primary achievements telah lengkap.'));extra.append(galacticImage(true),copy);group.append(extra);}
    const actions=node('div','award-actions'),status=node('p','award-note');status.setAttribute('role','status');
    const hasNewAchievement=!!(newTier||master||galactic);
    const sounds=[...(completionEvent?['gameComplete']:[]),...(hasNewAchievement?['achievement']:[])];
    if(sounds.length&&window.MufroAudio?.effectSequence)window.MufroAudio.effectSequence(sounds);
    else if(sounds.length)for(const sound of sounds)window.MufroAudio?.effect(sound);
    let finishReveal;
    let exportQueue=new Promise(resolve=>{finishReveal=resolve;});
    function addCardActions(label, createCard, filename){
      let file;
      const prepare=()=>createCard().then(blob=>{
        file=new File([blob],filename,{type:'image/png'});
        download.disabled=false;share.disabled=false;
      }).catch(()=>{status.textContent=location.protocol==='file:'?'Buka MUFROVERSE melalui HTTP atau HTTPS untuk mengunduh atau membagikan kartu PNG di browser ini.':'Kartu '+label+' belum dapat dibuat pada browser ini.';});
      const download=button('Download '+label,'secondary',async()=>{
        if(!file)return;
        const url=URL.createObjectURL(file),link=node('a');link.href=url;link.download=file.name;link.click();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
      });
      const share=button('Share '+label,'secondary',async()=>{
        if(!file)return;
        if(!navigator.canShare?.({files:[file]})){status.textContent='Gunakan Download '+label+', lalu bagikan gambarnya dari galeri.';return;}
        try{await navigator.share({files:[file],title:'MUFROVERSE · '+label});status.textContent='Kartu '+label+' dibagikan.';}
        catch(e){status.textContent=e.name==='AbortError'?'Berbagi dibatalkan.':'Berbagi belum berhasil. Gunakan Download '+label+'.';}
      });
      // Prepare after the reveal so native sharing can keep its user activation.
      share.disabled=download.disabled=true;
      exportQueue=exportQueue.then(()=>panel.isConnected?prepare():undefined);
      actions.append(share,download);
    }
    if(persisted&&newTier){
      addCardActions('Game Badge',()=>makeCard({kind:'game',name:playerName(),topic,game,rank,score,xp:badgeXP??xp}),
        'MUFROVERSE-'+topic+'-'+game+'-Badge.png');
    }
    if(persisted&&master){
      addCardActions('Planet Master',()=>makeCard({kind:'planet-master',name:playerName(),topic,xp:masterXP??500}),
        'MUFROVERSE-'+topic+'-Planet-Master.png');
    }
    if(persisted&&galactic){
      addCardActions('Galactic Master',()=>makeCard({kind:'galactic-master',name:playerName(),xp:galacticXP??1000}),
        'MUFROVERSE-Galactic-Master.png');
    }
    actions.append(button('Continue','primary',done));group.append(actions,status);panel.append(group);parent.append(panel);
    const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:680;
    function reveal(now){const t=duration?Math.max(0,Math.min(1,(now-start)/duration)):1;points.textContent=Math.round(t*score)+' / 100';if(t<1&&points.isConnected)requestAnimationFrame(reveal);else finishReveal();}
    requestAnimationFrame(reveal);
  }
  async function makeCard({kind='game',name,topic,game,rank,score,xp=0}){
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=900;
    const ctx=canvas.getContext('2d'),grad=ctx.createLinearGradient(0,0,1200,900);
    grad.addColorStop(0,'#112e47');grad.addColorStop(.55,'#101b36');grad.addColorStop(1,'#241d42');ctx.fillStyle=grad;ctx.fillRect(0,0,1200,900);
    const halo=ctx.createRadialGradient(600,320,40,600,320,470);
    halo.addColorStop(0,'rgba(57,229,255,.18)');halo.addColorStop(1,'rgba(57,229,255,0)');ctx.fillStyle=halo;ctx.fillRect(0,0,1200,900);
    ctx.strokeStyle='#508c9f';ctx.lineWidth=2;ctx.strokeRect(33,33,1134,834);
    let src,achievement,subline,scoreLine;
    if(kind==='galactic-master'){
      src=MufroBadgeArt.galacticUrl(true);achievement='GALACTIC MASTER';
      subline='ALL NINE PLANETS · 54 / 54 PRIMARY ACHIEVEMENTS';scoreLine='ULTIMATE ACHIEVEMENT';
    }else if(kind==='planet-master'){
      src=MufroBadgeArt.url(topic,'master','unlocked');achievement='PLANET MASTER EMBLEM';
      subline=planets[topic]+' Planet · 5 / 5 Game Badges';scoreLine='MASTER ACHIEVEMENT';
    }else{
      src=MufroBadgeArt.url(topic,game,rank);achievement=games[game]+' Badge';
      subline=planets[topic]+' Planet · '+cap(rank);scoreLine='Skor '+score+' / 100';
    }
    const art=new Image();art.src=src;await art.decode();
    const maxW=440,maxH=440,scale=Math.min(maxW/art.naturalWidth,maxH/art.naturalHeight);
    const artW=art.naturalWidth*scale,artH=art.naturalHeight*scale;
    ctx.drawImage(art,(1200-artW)/2,92+(maxH-artH)/2,artW,artH);
    ctx.textAlign='center';
    function line(text,y,size,color,weight='600'){ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui, sans-serif';ctx.fillText(text,600,y,1060);}
    line('M U F R O V E R S E',83,32,'#9de0e7');line(name||'Explorer',575,43,'#ffffff');
    line(achievement,650,54,'#ffffff','800');line(subline,710,31,'#b0dbe5');
    line(scoreLine,770,36,'#86eee1');line('XP REWARD  +'+xp,835,40,'#f4d58b');
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG unavailable')),'image/png'));
  }
  window.MufroLicense={key,tier,xpForTier,syncGalacticMaster,collectionStats,open,result};
  const profile=document.querySelector('.orbit-profile');
  if(profile){profile.setAttribute('role','button');profile.tabIndex=0;profile.setAttribute('aria-label','Buka Mufro License dan koleksi pencapaian');profile.onclick=open;profile.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};}
})();
