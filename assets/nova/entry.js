(() => {
  const $=q=>document.querySelector(q);
  const short=$('#collectionShortcut'),orbit=$('#orbitExperience');
  function tally(){short.querySelector('b').textContent=MufroLicense.collectionStats().badges+' / 60';}
  short.onclick=()=>MufroLicense.open(window.MufroWorlds[Number($('#orbitCurrent').textContent)-1]?.topic);
  new MutationObserver(tally).observe(orbit,{attributes:true,attributeFilter:['class']});
  tally();
  const topics=window.MufroWorlds.map(w=>w.topic);
  window.MufroPreview=i=>{
    const words=MUFRO_WORDS[topics[i]],samples=$('#wordSamples');samples.replaceChildren();
    for(const index of i===0?[0,3,2]:i===7?[0,2,16]:i===8?[0,4,12]:i===9?[0,49,108]:[0,1,2]){
      const w=words[index],b=document.createElement('button'),ar=document.createElement('strong'),meaning=document.createElement('span'),art=new Image();
      b.type='button';b.title='Dengarkan '+w.idn;b.onclick=()=>MufroAudio.speak(w.audio);
      ar.lang='ar';ar.dir='rtl';ar.textContent=w.ar;meaning.textContent=w.idn;
      art.alt='';art.src=w.img;b.append(art,ar,meaning);samples.append(b);
    }
  };
})();

(() => {
  const profile=document.querySelector('.orbit-profile');
  profile.tabIndex=0;profile.setAttribute('role','button');profile.setAttribute('aria-label','Profil pemain');
  function showProfile(){
    const dialog=document.createElement('dialog');
    dialog.className='profile-sheet';dialog.setAttribute('aria-labelledby','pilotName');
    dialog.innerHTML='<button class="panel-close" aria-label="Tutup profil">×</button><img alt="Avatar"><h2 id="pilotName"></h2><dl><dt>Role</dt><dd></dd><dt>Email</dt><dd></dd><dt>Karakter</dt><dd></dd></dl><button class="glass leave"></button><p role="status"></p>';
    const p=window.MufroPilot||{};
    dialog.querySelector('img').src=document.getElementById('orbitAvatar').src;
    dialog.querySelector('h2').textContent=p.name||'Explorer';
    const fields=dialog.querySelectorAll('dd');
    fields[0].textContent=p.role||'General Scientist';
    fields[1].textContent=MufroAccount.email||'Mode lokal';
    fields[2].textContent=p.gender==='Female'?'Astronaut perempuan':'Astronaut laki-laki';
    const exit=dialog.querySelector('.leave');
    exit.textContent=MufroAccount.userId?'Keluar dari akun':'Keluar dari latihan';
    exit.onclick=async()=>{
      exit.disabled=true;
      try{await MufroAccount.signOut()}catch(e){dialog.querySelector('[role=status]').textContent=e.message}finally{exit.disabled=false}
    };
    dialog.querySelector('.panel-close').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
  }
  profile.onclick=showProfile;
  profile.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showProfile()}};
})();
