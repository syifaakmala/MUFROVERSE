(() => {
  'use strict';
  const root = new URL('../../', document.currentScript.src);
  const games={memory:'Memory Quest',word:'Word Explorer',letter:'Letter Forge',sound:'Sound Hunter',guardian:'Guardian Challenge',catch:'Catch Character',master:'Planet Master Emblem'};
  const planets={fruits:'Fruits',animals:'Animal','family-home':'Family and Home',school:'School',food:'Food',professions:'Profession',places:'Places','time-days':'Colors and Time','seasons-days':'Seasons and Days',numbers:'Numbers'};
  function key(topic){
    let user;
    try{user=(window.parent.MufroAccount||window.MufroAccount)?.userId;}catch{}
    return 'mufroverse:academy:v1:'+topic+(user?':'+user:'');
  }
  const tier=score=>score>=90?'gold':score>=75?'silver':score>=60?'bronze':'locked';
  const xpByTier={locked:0,bronze:100,silver:150,gold:200};
  const xpForTier=rank=>xpByTier[rank]||0;
  const gameKeys=['memory','word','letter','sound','guardian','catch'];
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
    if(window.MufroMap?.identity.name)return MufroMap.identity.name;
    try{return window.parent.document.getElementById('orbitProfileName')?.textContent || document.getElementById('orbitProfileName')?.textContent || 'Explorer';}catch{return 'Explorer';}
  }
  const keys=Object.keys(planets);
  const icon=(index)=>{const img=node('img');img.alt='';img.src=new URL('assets/nova/icon'+index+'.webp',root);return img;};
  let collection,chosen=0;
  function open(topic){
    if(collection?.open)return;
    if(keys.includes(topic))chosen=keys.indexOf(topic);
    const caller=document.activeElement;
    const dialog=collection ||= node('dialog','license-page nova-gallery');dialog.id='licenseCollection';
    dialog.setAttribute('aria-label','Achievement Collection');
    if(!dialog.isConnected)document.body.append(dialog);
    const content=node('div','gallery-shell'),header=node('header','gallery-head');
    const close=button(window.MufroMap?'←  Kembali':'←  Galaxy Map','glass',()=>dialog.close());
    const title=node('h1','nova-title','Achievement Collection'),total=node('div','my-xp');
    const stats=collectionStats();
    total.append(icon(7),node('b','',stats.xp.toLocaleString('id-ID')+' XP'));
    header.append(close,title,total);
    const tabs=node('nav','nova-tabs');tabs.setAttribute('aria-label','Kategori koleksi');
    const area=node('div','gallery-content'),foot=node('footer','gallery-footer');
    const sync=node('span'),summary=node('span','',stats.primary+' / 70 pencapaian utama');
    function stateLabel(){
      const account=window.MufroAccount||null;
      sync.textContent=account?.userId?account.syncStatus:location.protocol==='file:'?'Latihan lokal · '+playerName():playerName();
    }
    stateLabel();foot.append(summary,sync);
    if(window.MufroAccount?.userId){
      foot.append(button('Keluar dari akun','signout',async()=>{try{await MufroAccount.signOut();}catch(e){sync.textContent=e.message;}}));
    }
    content.append(header,tabs,area,foot);dialog.replaceChildren(content);
    const category=['Game Badges','Planet Master Emblems','Galactic Master'];
    category.forEach((label,i)=>{
      const b=button(label+(i===0?'  '+stats.badges+'/60':i===1?'  '+stats.masters+'/10':''),'',()=>render(i));
      b.prepend(icon([1,7,8][i]));tabs.append(b);
    });
    function render(tab){
      area.replaceChildren();
      Array.from(tabs.children).forEach((t,j)=>{t.classList.toggle('active',j===tab);t.setAttribute('aria-pressed',j===tab);});
      if(tab===0){
        const key=keys[chosen],p=readProgress(key),name=planets[key];
        const count=gameKeys.filter(game=>tier(p.achievements?.[game]?.best)!=='locked').length;
        const nav=node('div','planet-switch'),center=node('div');
        const change=delta=>{chosen=(chosen+delta+keys.length)%keys.length;render(0);area.querySelector(delta>0?'.forward':'.previous').focus({preventScroll:true});};
        const prev=button('‹','previous glass',()=>change(-1)),next=button('›','forward glass',()=>change(1));
        prev.setAttribute('aria-label','Planet sebelumnya');next.setAttribute('aria-label','Planet berikutnya');
        center.append(node('h2','',name+' Planet'),node('small','',count+' / 6 Badges'));nav.append(prev,center,next);
        const grid=node('div','trophies'),master=button('','master-strip',()=>render(1)),copy=node('div');
        copy.append(node('b','',name+' Planet Master'),node('small','',p.master?'Terbuka · 500 XP':count+' / 6 badge · Hadiah 500 XP'));
        master.append(image(key,'master',p.master?'unlocked':'locked'),copy,node('span','',p.master?'✓':'›'));
        for(const game of gameKeys){
          const best=p.achievements?.[game]?.best,rank=tier(best);
          const b=button('','trophy '+rank,()=>preview(key,game,rank,best));
          b.append(image(key,game,rank),node('strong','',games[game]),node('small','',rank==='locked'?'Terkunci':cap(rank)+' · '+xpForTier(rank)+' XP'));
          grid.append(b);
        }
        area.append(nav,grid,node('p','browse-note','Pilih badge untuk melihat desain tiap tingkat dan skor terbaikmu.'),master);
      }else if(tab===1){
        const grid=node('div','masters');
        keys.forEach((key,i)=>{
          const unlocked=!!readProgress(key).master;
          const b=button('','trophy '+(unlocked?'gold':'locked'),()=>{chosen=i;render(0);});
          b.append(image(key,'master',unlocked?'unlocked':'locked'),node('strong','',planets[key]),node('small','',unlocked?'✓ 500 XP':'Terkunci'));
          grid.append(b);
        });
        area.append(grid,node('p','browse-note','Pilih planet untuk membuka koleksinya. Setiap emblem bernilai 500 XP.'));
      }else{
        const wrap=node('section','supreme');
        wrap.append(galacticImage(stats.galactic),node('h2','','Galactic Master'),node('b','',stats.galactic?'Terbuka · 1.000 XP':'Kumpulkan 60 badge dan 10 emblem untuk memperoleh 1.000 XP.'));
        area.append(wrap);
      }
      dialog.scrollTop=0;
    }
    function preview(key,game,rank,best){
      const modal=node('dialog','badge-detail'),art=image(key,game,rank==='locked'?'gold':rank);
      const dismiss=button('×','glass',()=>modal.close());dismiss.setAttribute('aria-label','Tutup pratinjau');
      const row=node('div','nova-tabs'),text=node('p');
      function change(r){
        art.src=MufroBadgeArt.url(key,game,r);
        Array.from(row.children).forEach(t=>t.classList.toggle('active',t.dataset.rank===r));
        text.textContent='Skor minimal '+({bronze:60,silver:75,gold:90}[r])+' · '+xpForTier(r)+' XP';
      }
      for(const r of ['bronze','silver','gold']){
        const t=button(cap(r),'',()=>change(r));t.dataset.rank=r;row.append(t);
      }
      modal.append(dismiss,node('div','kicker','Pratinjau · '+planets[key]),art,node('h2','',games[game]),node('p','',rank==='locked'?'Belum terbuka'+(Number.isFinite(best)?' · '+best+'/100':''):cap(rank)+' · Skor terbaik '+best+' / 100'),row,text);
      if(game==='catch')modal.append(node('small','','Tuntaskan Catch Character setelah 10 soal Guardian. Skor dihitung dari target terlewat dan retry.'));
      document.body.append(modal);change(rank==='locked'?'gold':rank);modal.showModal();
      modal.onclose=()=>modal.remove();
    }
    render(0);
    window.addEventListener('mufro:sync',stateLabel);
    dialog.onclose=()=>{
      if(dialog.open)return;
      window.removeEventListener('mufro:sync',stateLabel);
      document.dispatchEvent(new CustomEvent('mufro:collection',{detail:false}));caller?.focus({preventScroll:true});
    };
    dialog.showModal();close.focus({preventScroll:true});
    document.dispatchEvent(new CustomEvent('mufro:collection',{detail:true}));
  }
  function result(parent,info,done){
    const {topic,game,score,tier:rank,newTier,first,master,galactic,persisted,xp=0,badgeXP=0,masterXP=0,galacticXP=0,completionEvent=true}=info;
    const panel=node('section','award-panel'),group=node('div','award-copy');
    const earned=rank!=='locked',bonus=info.bonus;
    const heading=document.querySelector('.ac-heading h1');
    if(heading)heading.textContent=newTier||bonus?.upgraded?'Achievement Unlocked':completionEvent?'Game Completed':'Achievement Updated';
    panel.append(image(topic,game,earned?rank:'locked'));
    const title=newTier?(first?'ACHIEVEMENT UNLOCKED!':'BADGE UPGRADED!'):(completionEvent?(earned?'GAME COMPLETED':'GAME COMPLETED · KEEP PRACTISING'):'ACHIEVEMENT UPDATED');
    const name=games[game];
    const points=node('strong','award-score','0 / 100');
    group.append(node('h2','award-title',name),node('strong','award-tier',earned?cap(rank)+' · +'+badgeXP+' XP':'Skor minimal 60 untuk Bronze'),points);
    if(bonus){
      const extra=node('div','award-extra'),copy=node('div');
      copy.append(node('b','','Catch Character'),node('small','',bonus.score+'/100 · '+(bonus.rank==='locked'?'Butuh 60 untuk Bronze':cap(bonus.rank)+' · +'+(persisted?bonus.xp:0)+' XP')));
      extra.append(image(topic,'catch',bonus.rank),copy);group.append(extra);
    }
    group.append(node('p','award-note',persisted?'Total hadiah sesi ini +'+xp+' XP':'Penyimpanan browser tidak tersedia. Hasil sesi ini belum tersimpan.'));
    if(master){const extra=node('div','award-extra'),copy=node('div');copy.append(node('b','','PLANET MASTER EMBLEM'),node('small','', '+500 XP · Enam game badge planet ini telah diperoleh.'));extra.append(image(topic,'master','unlocked'),copy);group.append(extra);}
    if(galactic){const extra=node('div','award-extra'),copy=node('div');copy.append(node('b','','GALACTIC MASTER'),node('small','', '+1,000 XP · Seluruh 70 pencapaian utama telah lengkap.'));extra.append(galacticImage(true),copy);group.append(extra);}
    const actions=node('div','award-actions'),status=node('p','award-note');status.setAttribute('role','status');
    const hasNewAchievement=!!(newTier||master||galactic||bonus?.upgraded);
    const sounds=[...(completionEvent?['gameComplete']:[]),...(hasNewAchievement?['achievement']:[])];
    if(sounds.length&&window.MufroAudio?.effectSequence)window.MufroAudio.effectSequence(sounds);
    else if(sounds.length)for(const sound of sounds)window.MufroAudio?.effect(sound);
    let finishReveal;
    const revealDone=new Promise(resolve=>{finishReveal=resolve;});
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
      revealDone.then(()=>panel.isConnected?prepare():undefined);
      actions.append(share,download);
    }
    if(persisted&&newTier){
      addCardActions('Game Badge',()=>makeCard({kind:'game',name:playerName(),topic,game,rank,score,xp:badgeXP??xp}),
        'MUFROVERSE-'+topic+'-'+game+'-Badge.png');
    }
    if(persisted&&bonus?.upgraded){
      addCardActions('Catch Character',()=>makeCard({kind:'game',name:playerName(),topic,game:'catch',rank:bonus.rank,score:bonus.score,xp:bonus.xp}),'MUFROVERSE-'+topic+'-Catch-Character.png');
    }
    if(persisted&&master){
      addCardActions('Planet Master',()=>makeCard({kind:'planet-master',name:playerName(),topic,xp:masterXP??500}),
        'MUFROVERSE-'+topic+'-Planet-Master.png');
    }
    if(persisted&&galactic){
      addCardActions('Galactic Master',()=>makeCard({kind:'galactic-master',name:playerName(),xp:galacticXP??1000}),
        'MUFROVERSE-Galactic-Master.png');
    }
    const choices=node('div','award-choices');
    choices.append(button('Lihat koleksi','secondary',()=>open(topic)),button(game==='guardian'?'Peta Misi':'Daftar ronde','primary',done));
    group.append(choices,actions,status);panel.append(group);parent.append(panel);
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
      subline='ALL TEN PLANETS · 70 / 70 PRIMARY ACHIEVEMENTS';scoreLine='ULTIMATE ACHIEVEMENT';
    }else if(kind==='planet-master'){
      src=MufroBadgeArt.url(topic,'master','unlocked');achievement='PLANET MASTER EMBLEM';
      subline=planets[topic]+' Planet · 6 / 6 Game Badges';scoreLine='MASTER ACHIEVEMENT';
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
})();
