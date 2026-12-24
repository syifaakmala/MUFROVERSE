(() => {
  'use strict';
  const $=q=>document.querySelector(q);
  const {planet,world}=document.body.dataset;
  const walker=$('.pilot-walker'),map=$('.map'),routes=$('.routes'),fly=$('.flyby');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const url='../../assets/nova/';
  const pilots=['77163d3250ee','7f7b56cc0524'];
  const pathData={
    memory:'M890 308 Q795 344 678 356 T560 405 L454 409 L310 400',
    word:'M890 308 Q850 275 697 248 T616 206 L493 163',
    letter:'M890 308 Q874 383 890 430 L890 530',
    sound:'M890 308 Q1012 366 1130 357 T1296 398 L1460 403',
    guardian:'M890 308 Q956 278 1078 255 T1179 202 L1284 164',
    learn:'M890 308 Q827 227 872 169 L887 80'
  };
  const paths={};
  for(const [game,d] of Object.entries(pathData)){
    const path=document.createElementNS(routes.namespaceURI,'path');
    path.setAttribute('d',d);path.dataset.route=game;paths[game]=path;routes.append(path);
    const b=$('[data-id="'+game+'"]');
    for(const action of ['pointerenter','focus'])b.addEventListener(action,()=>path.classList.add('lit'));
    for(const action of ['pointerleave','blur'])b.addEventListener(action,()=>path.classList.remove('lit'));
  }
  const identity=()=>{
    try{
      const user=parent.MufroAccount?.userId;
      return JSON.parse(localStorage.getItem('mufroverseExplorerIdentity'+(user?':'+user:'')))||{};
    }catch{try{return JSON.parse(localStorage.getItem('mufroverseExplorerIdentity'))||{};}catch{return {};}}
  };
  const info=identity(),female=info.gender==='Female';
  function pilot(button){
    const portrait=document.createElement('img'),copy=document.createElement('div'),name=document.createElement('b'),role=document.createElement('small');
    portrait.src='../../assets/identity/'+pilots[+female]+'.webp';portrait.alt='';
    name.textContent=info.name||'Explorer';role.textContent=info.role||'General Scientist';
    copy.append(name,role);button.append(portrait,copy);
  }
  pilot($('#passport'));walker.style.setProperty('--suit','url("'+url+(female?'site8':'site7')+'.webp")');
  document.body.style.setProperty('--landmark','url("'+url+'landmark'+world+'.webp")');
  document.body.style.setProperty('--tint',['0deg','24deg','-22deg','9deg','-14deg','48deg','-9deg','111deg','-33deg','33deg'][world-1]);
  let current=null,travelling=false;
  const direct=new URLSearchParams(location.search).get('aktivitas');
  if(paths[direct])current=direct;
  const point=(game,progress)=>paths[game].getPointAtLength(paths[game].getTotalLength()*progress);
  function place(p){
    walker.style.left=(100*p.x/1774)+'%';walker.style.top=(100*p.y/887)+'%';
  }
  place(current?point(current,1):{x:890,y:308});
  async function step(game,from,to){
    if(reduced.matches){place(point(game,to));return;}
    const path=paths[game],length=path.getTotalLength(),duration=Math.max(260,Math.min(920,length*1.35)*Math.abs(to-from));
    const begin=performance.now();
    let prev=point(game,from);
    path.classList.add('active');walker.classList.add('walking');
    await new Promise(resolve=>{
      function frame(now){
        const progress=Math.max(0,Math.min(1,(now-begin)/duration));
        const p=point(game,from+(to-from)*progress);
        if(Math.abs(p.x-prev.x)>.5)walker.classList.toggle('left',p.x<prev.x);
        place(p);prev=p;
        if(progress<1)requestAnimationFrame(frame);else resolve();
      }
      requestAnimationFrame(frame);
    });
    path.classList.remove('active');walker.classList.remove('walking');
  }
  function gate(game,active){$('.site[data-id="'+game+'"]').classList.toggle('entering',active);}
  async function walk(game,arrived){
    if(travelling)return;
    travelling=true;
    try{
      map.classList.add('in-transit');
      if(current&&current!==game)await step(current,.81,0);
      await step(game,current===game?.81:0,1);
      current=game;gate(game,true);
      walker.classList.add('inside');
      if(!reduced.matches)await new Promise(r=>setTimeout(r,245));
      arrived();
    }finally{travelling=false;map.classList.remove('in-transit');}
  }
  async function emerge(){
    if(!current||travelling||$('#modal').open||$('.shell').hidden)return;
    travelling=true;
    gate(current,false);walker.classList.remove('inside');
    await step(current,1,.81);
    travelling=false;
  }
  $('#modal').addEventListener('close',()=>{if(walker.classList.contains('inside'))emerge();});
  $('#study').onclick=()=>$('.site[data-id=learn]').click();
  $('#badges').onclick=()=>{if(!travelling)MufroLicense.open(planet);};
  function spark(x,y){
    if(reduced.matches)return;
    for(let j=0;j<12;j++){
      const s=document.createElement('i'),a=2*Math.PI*j/12;
      s.className='stardust';s.style.left=x+'px';s.style.top=y+'px';$('.shell').append(s);
      const anim=s.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+Math.cos(a)*60+'px,'+Math.sin(a)*55+'px) scale(.2)',opacity:0}],{duration:670,easing:'ease-out'});
      anim.onfinish=()=>s.remove();
    }
  }
  fly.onclick=()=>{
    const r=fly.getBoundingClientRect();spark(r.x+r.width/2,r.y+r.height/2);
    if(!reduced.matches)fly.firstElementChild.animate([{rotate:'0deg'},{rotate:'360deg'}],{duration:680,easing:'ease-in-out'});
    MufroAudio.effect('capture');
  };
  const water=$('.water');
  for(let i=0;i<15;i++){
    const drop=document.createElement('i');
    drop.style.cssText='left:'+Math.random()*98+'%;animation-delay:-'+Math.random()+'s;animation-duration:'+(0.6+Math.random()*.65)+'s';
    water.append(drop);
  }
  window.MufroMap={walk,emerge,pilot,identity:info,get busy(){return travelling;}};
})();

// Position routes and their interactive endpoints together on narrow screens.
(() => {
  const portrait=matchMedia('(max-width:720px) and (orientation:portrait)');
  const coords={word:[23,24],guardian:[77,24],memory:[20,55],sound:[80,55],learn:[50,10],letter:[50,78]};
  const links=Object.entries(coords).map(([name,[x,y]])=>{
    const path=document.querySelector('[data-route="'+name+'"]'),site=document.querySelector('.site[data-id="'+name+'"]');
    const old=[path.getAttribute('d'),site.style.cssText];
    return ()=>{
      if(!portrait.matches){path.setAttribute('d',old[0]);site.style.cssText=old[1];return}
      site.style.setProperty('--x',x+'%');site.style.setProperty('--y',y+'%');
      path.setAttribute('d','M890 308 Q'+(890+(x-50)*13)+' '+((y+34)*4.435)+' '+(x*17.74)+' '+(y*8.87));
    };
  });
  const adapt=()=>links.forEach(apply=>apply());
  adapt();portrait.addEventListener('change',adapt);
  if(document.body.dataset.planet==='seasons-days'){
    const layer=document.createElement('div');layer.className='weather';layer.setAttribute('aria-hidden','true');
    for(let i=0;i<24;i++){
      const p=document.createElement('i');
      p.style.cssText='left:'+((i*37)%101)+'%;animation-delay:-'+i*1.35+'s;animation-duration:'+(6+i%6)+'s';
      layer.append(p);
    }
    document.querySelector('.shell').prepend(layer);
  }
})();
