(() => {
  'use strict';
  const worlds = [
  {
    "name": "Fruits",
    "info": "Kenali buah-buahan dari kebun luar angkasa.",
    "page": "planets/01-fruits/MUFROVERSE-Fruit-Planet(1).html",
    "topic": "fruits"
  },
  {
    "name": "Animal",
    "info": "Temui hewan di darat, air, dan udara.",
    "page": "planets/02-animals/MUFROVERSE-Animal-Planet(1).html",
    "topic": "animals"
  },
  {
    "name": "Family and Home",
    "info": "Kenali anggota keluarga dan benda di rumah.",
    "page": "planets/03-family/MUFROVERSE-House-Family (1).html",
    "topic": "family-home"
  },
  {
    "name": "School",
    "info": "Jelajahi kelas dan perlengkapan sekolah.",
    "page": "planets/04-school/mufroverse-school-revisi.html",
    "topic": "school"
  },
  {
    "name": "Food",
    "info": "Pelajari nama makanan dan minuman.",
    "page": "planets/05-food/mufroverse-food.html",
    "topic": "food"
  },
  {
    "name": "Profession",
    "info": "Kenali berbagai pekerjaan di sekitarmu.",
    "page": "planets/06-professions/MUFROVERSE-Profession-Planet(1).html",
    "topic": "professions"
  },
  {
    "name": "Places",
    "info": "Temukan tempat penting di sebuah kota.",
    "page": "planets/07-places/MUFROVERSE-Places-Planet(1).html",
    "topic": "places"
  },
  {
    "name": "Colors and Time",
    "info": "Kenali 13 warna dan empat waktu dalam sehari.",
    "page": "planets/08-time/MUFROVERSE-Planet-Time-Days-Magical-Island.html",
    "topic": "time-days"
  },
  {
    "name": "Seasons and Days",
    "info": "Pelajari empat musim, tujuh hari, dan sembilan kondisi cuaca.",
    "page": "planets/09-seasons/Seasons-and-Days.html",
    "topic": "seasons-days"
  },
  {
    "name": "Numbers",
    "info": "Belajar bilangan 1–100, ratusan, dan 1.000.",
    "page": "planets/09-numbers/MUFROVERSE-Planet-Numbers-Living-Kingdom-Polished-Responsive.html",
    "topic": "numbers"
  }
];
  const $=id=>document.getElementById(id);
  const orbit=$('orbitExperience'),track=$('skyTrack'),path=$('flightPath'),panel=$('planetPanel'),environment=$('planetEnvironment');
  const N=worlds.length,wrap=n=>(n%N+N)%N,pad=i=>String(i+1).padStart(2,'0');
  const small=matchMedia('(max-width:740px), (max-height:540px), (pointer:coarse) and (max-height:560px)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let view=0,goal=0,focus=0,drag=null,frame=0,wheelTimer=0,zoom=null,worldFrame=null,leaving=false;
  let geo={},ready=false;
  window.MufroWorlds=worlds;
  const islands=worlds.map((w,i)=>{
    const b=document.createElement('button'),img=new Image(),label=document.createElement('span'),num=document.createElement('b');
    b.type='button';b.className='sky-island';b.dataset.index=i;
    img.src='assets/nova/world'+(i+1)+'.webp';img.alt='';img.draggable=false;
    num.textContent=pad(i);label.append(num,document.createTextNode(w.name));b.append(img,label);
    b.onclick=e=>{if(!e.detail||performance.now()>suppressUntil)choose(i,true)};
    track.append(b);return b;
  });
  // Keep the v6 figure-eight and 48° perspective. Enlarge its projection within the viewport.
  // Half a step separates the two sides of the crossing for an even number of worlds.
  const step=2*Math.PI/N;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const line=document.createElementNS(svg.namespaceURI,'path');
  svg.append(line);path.append(svg);
  function project(a){
    const {rx,f,cos,sin,distance}=geo;
    const x=Math.sin(a)*rx,y=Math.sin(2*a)*3.1,z=Math.cos(a)*6.15;
    const scale=f/(distance-y*sin-z*cos);
    return {x:x*scale,y:(z*sin-y*cos)*scale*1.16,z,scale};
  }
  function measure(){
    orbit.classList.toggle('mobile-orbit',small.matches);
    islands.forEach((b,j)=>b.inert=!small.matches&&panel.classList.contains('open')&&focus!==j);
    const W=track.clientWidth,H=track.clientHeight;
    if(!W||!H)return;
    const f=innerHeight/(2*Math.tan(24*Math.PI/180)),distance=Math.hypot(20.5,.65);
    const d=Math.min(284,W*.164,innerHeight*.277);
    const baseRadius=Math.max(1.9, Math.min(12.2,20.5*innerWidth/(2*f)*.88-2.2));
    // Keep the widest labels on screen even at the tangent of the near arc.
    const margin=Math.max(87,d*.44)+9;
    const limit=(innerWidth/2-margin)*20.5/(f*1.05);
    const rx=Math.min(limit,baseRadius*(W<innerHeight?1.18:1.095));
    geo={W,H,d,rx,f,cos:20.5/distance,sin:.65/distance,distance};
    track.style.setProperty('--size',d+'px');
    if(!small.matches){
      svg.setAttribute('viewBox',[-W/2,-H/2,W,H].join(' '));
      const pts=Array.from({length:241},(_,k)=>project(k*Math.PI/120));
      line.setAttribute('d',pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+' '+p.y.toFixed(2)).join(' ')+'Z');
    }
    orbit.querySelector('.orbit-hint').textContent=small.matches?'SWIPE TO EXPLORE':'DRAG TO EXPLORE';
    draw();
  }
  function draw(){
    const {W,H,d}=geo;
    if(small.matches){
      islands.forEach((b,i)=>{
        b.hidden=i!==focus;b.style.transform='';b.style.zIndex='';b.style.removeProperty('--tag');
      });
      return;
    }
    const selected=orbit.classList.contains('has-selection');
    const positions=worlds.map((_,i)=>{
      const p=project((i-view-.5)*step);
      p.s=Math.min(1.13,Math.max(.72,p.scale*20.5/geo.f*.83));
      return p;
    });
    // Check the bends and the crossing, leaving room for the text beside each world.
    // During a drag, Z order handles the instant when the two arms cross.
    const tag=Math.min(46,Math.max(28,innerHeight*.044));
    for(let i=0;i<N;i++)for(let k=i+1;k<N;k++){
      const a=positions[i],b=positions[k];
      const room=Math.max(Math.abs(a.x-b.x)/(d+8),Math.abs(a.y-b.y)/(d+tag+9));
      if(room<(a.s+b.s)/2){
        const factor=2*room/(a.s+b.s);
        a.s=Math.max(.50,a.s*factor);b.s=Math.max(.50,b.s*factor);
      }
    }
    positions.forEach(({x,y,z,s},i)=>{
      const b=islands[i];b.hidden=false;
      if(selected){
        if(i===focus){x=-Math.min(4.55,geo.rx*.44)*geo.f/17;y=-4;s=Math.min(1.50,Math.abs(x)*1.57/d);z=9}
        else s*=.68;
      }
      b.style.setProperty('--tag',Math.min(1.6,1/Math.sqrt(s)).toFixed(3));
      b.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate(-50%,-50%) scale('+s.toFixed(4)+')';
      b.style.zIndex=String(100+Math.round(z*14));
    });
  }
  function update(i,open){
    const old=focus;focus=wrap(i);$('orbitCurrent').textContent=pad(focus);
    islands.forEach((b,j)=>b.setAttribute('aria-pressed',j===focus));
    if(old!==focus||!open)window.MufroAudio?.stop();
    const w=worlds[focus];
    if(panel.dataset.index!==String(focus)){
      $('planetTitle').textContent=w.name;
      $('planetEyebrow').textContent='PLANET '+pad(focus)+'   /   '+MUFRO_WORDS[w.topic].length+' KOSAKATA';
      $('planetDescription').textContent=w.info;
      $('planetPreviewImage').src=islands[focus].firstChild.src;
      window.MufroPreview(focus);panel.dataset.index=focus;
    }
    islands.forEach((b,j)=>b.inert=!small.matches&&open&&focus!==j);
    orbit.classList.toggle('has-selection',open);panel.classList.toggle('open',open);panel.inert=!open;
    if(small.matches){
      draw();
      if(old!==focus&&!reduced.matches)islands[focus].animate([{opacity:.2,translate:(wrap(focus-old)>5?'-':'')+'65px 0'},{opacity:1,translate:'0 0'}],{duration:305,easing:'ease-out'});
    }
  }
  function stop(){cancelAnimationFrame(frame);frame=0;clearTimeout(wheelTimer);}
  function choose(i,open=true,instant=false){
    if(worldFrame)return;
    stop();
    const start=view,diff=wrap(i-view+N/2)-N/2;
    goal=start+diff;update(i,open);
    if(open&&!small.matches)draw();
    if(instant||small.matches||reduced.matches||Math.abs(diff)<.001){view=goal;draw();return}
    const begin=performance.now(),duration=385+Math.abs(diff)*88;
    function tick(now){
      const t=Math.min(1,Math.max(0,(now-begin)/duration));
      view=start+diff*(t*t*(3-2*t));draw();
      if(t<1)frame=requestAnimationFrame(tick);else frame=0;
    }
    frame=requestAnimationFrame(tick);
  }
  function close(){if(!worldFrame){update(focus,false);draw();islands[focus].focus({preventScroll:true});}}
  $('closePlanet').onclick=close;
  $('orbitNext').onclick=()=>choose(focus+1);
  $('orbitPrev').onclick=()=>choose(focus-1);
  let suppressUntil=0;
  function steer(v){
    view=v;
    const index=wrap(Math.round(v));
    if(index!==focus||panel.classList.contains('open'))update(index,false);
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()});
  }
  orbit.addEventListener('pointerdown',e=>{
    if(worldFrame||!e.isPrimary||e.button!==0||e.target.closest('.planet-panel,.orbit-hud button,.orbit-profile'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,started:false,v:view};
  });
  orbit.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    const dx=e.clientX-drag.x;
    if(!drag.started){
      if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(e.clientY-drag.y))return;
      stop();drag.started=true;drag.v=view;orbit.setPointerCapture(e.pointerId);
    }
    if(small.matches)islands[focus].style.translate=Math.min(80,Math.max(-80,dx*.55))+'px 0';
    else steer(drag.v-dx/Math.max(100,geo.W*.155));
  });
  function endDrag(e){
    if(e.pointerId!==drag?.id||(e.type==='lostpointercapture'&&e.target!==orbit))return;
    const start=drag;drag=null;
    if(!start.started)return;
    suppressUntil=performance.now()+230;
    const dx=e.clientX-start.x;
    if(small.matches){
      islands[focus].style.translate='';
      if(e.type==='pointerup'&&Math.abs(dx)>32)choose(focus-Math.sign(dx));
    }else choose(Math.round(view),false);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])orbit.addEventListener(name,endDrag);
  orbit.addEventListener('wheel',e=>{
    if(worldFrame||drag||small.matches||e.ctrlKey)return;
    const dx=e.deltaX||-e.deltaY;
    if(!dx||e.target.closest('.planet-panel'))return;
    e.preventDefault();stop();
    steer(view+dx*(e.deltaMode===1?18:e.deltaMode===2?geo.W:1)/Math.max(135,geo.W*.16));
    wheelTimer=setTimeout(()=>choose(Math.round(view),false),145);
  },{passive:false});
  function enterPlanet(activity){
    if(worldFrame||!ready)return;
    stop();view=focus;draw();MufroAudio.stop();
    orbit.classList.remove('launching');orbit.classList.add('is-entering');
    const index=focus,p=worlds[index],b=islands[index];
    const child=worldFrame=document.createElement('iframe');child.title=p.name+' Planet';child.inert=true;
    const loaded=new Promise(resolve=>child.addEventListener('load',resolve,{once:true}));
    child.src=p.page+'?host=galaxy'+(activity?'&aktivitas='+encodeURIComponent(activity):'');
    environment.appendChild(child);
    const box=b.getBoundingClientRect();
    const dx=innerWidth/2-box.x-box.width/2,dy=innerHeight/2-box.y-box.height/2;
    b.style.zIndex='300';
    zoom=b.animate([{translate:'0 0',scale:1,opacity:1},{translate:dx+'px '+dy+'px',scale:Math.max(6,innerWidth/box.width),opacity:.18}],{duration:reduced.matches?20:1290,easing:'cubic-bezier(.45,0,.47,1)',fill:'forwards'});
    Promise.all([zoom.finished,loaded]).then(()=>{
      if(child!==worldFrame)return;
      environment.hidden=false;child.inert=false;
      orbit.classList.add('environment-open');orbit.classList.remove('is-entering');
      for(const el of [track,panel,$('orbitHud')])el.inert=true;
      try{if(history.state?.world!==index)history.pushState({world:index},'','#world-'+pad(index))}catch{}
      child.focus();
    }).catch(()=>{});
  }
  function returnToOrbit(){
    if(!worldFrame)return;
    leaving=false;environment.hidden=true;worldFrame.remove();worldFrame=null;
    zoom?.cancel();MufroAudio.mix(false);orbit.classList.remove('environment-open','is-entering');
    track.inert=$('orbitHud').inert=false;
    choose(focus,false,true);islands[focus].focus({preventScroll:true});
  }
  function exit(){
    if(!worldFrame||leaving)return;
    if(history.state?.world===focus){leaving=true;history.back()}else returnToOrbit();
  }
  addEventListener('message',e=>{if(e.source===worldFrame?.contentWindow&&e.data==='mufro:orbit')exit()});
  addEventListener('popstate',()=>{
    if(!ready)return;
    returnToOrbit();
    const i=history.state?.world;
    if(Number.isInteger(i)&&worlds[i]){choose(i,true,true);enterPlanet();}
  });
  $('enterPlanet').onclick=()=>enterPlanet();
  document.addEventListener('keydown',e=>{
    if(!ready||document.querySelector('dialog[open]')||orbit.classList.contains('collection-open'))return;
    if(e.key==='Escape')worldFrame?exit():close();
    if(worldFrame)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choose(focus+(e.key==='ArrowRight'?1:-1));}
    if(e.key==='Enter'&&e.target===document.body)choose(focus);
  });
  document.addEventListener('mufro:collection',e=>{
    orbit.classList.toggle('collection-open',!!e.detail);
    if(e.detail)window.MufroAudio?.stop();
  });
  new ResizeObserver(measure).observe(track);small.addEventListener('change',measure);
  window.startMufroverseOrbit=(identity={})=>{
    if(ready)return;
    ready=true;
    $('orbitProfileName').textContent=identity.name||'Explorer';
    $('orbitProfileRole').textContent=identity.role||'General Scientist';
    $('orbitAvatar').src=identity.avatarSrc||'assets/identity/'+(identity.gender==='Female'?'7f7b56cc0524':'77163d3250ee')+'.webp';
    window.MufroPilot=identity;
    $('experience').inert=$('landing').inert=true;
    $('experience').classList.add('departed');$('landing').classList.add('hidden');
    orbit.classList.add('active','launching');
    measure();choose(0,false,true);
    setTimeout(()=>orbit.classList.remove('launching'),reduced.matches?0:560);
    setTimeout(()=>document.body.classList.add('orbit-settled'),950);
  };
  async function restore(){
    await MufroAccount.ready;
    const match=location.hash.match(/^#world-(0[1-9]|10)$/);
    if(!match&&location.hash!=='#orbit')return;
    if(MufroAccount.requiresLogin&&!MufroAccount.entered){document.addEventListener('mufro:entered',restore,{once:true});return;}
    let profile;try{profile=JSON.parse(localStorage.getItem('mufroverseExplorerIdentity'+(MufroAccount.userId?':'+MufroAccount.userId:'')))}catch{}
    startMufroverseOrbit(profile||{});
    const game=new URLSearchParams(location.search).get('aktivitas');
    try{history.replaceState(null,'',location.pathname)}catch{}
    if(match){choose(Number(match[1])-1,true,true);enterPlanet(['memory','word','letter','sound','learn'].includes(game)?game:null)}
  }
  addEventListener('DOMContentLoaded',restore,{once:true});
})();
