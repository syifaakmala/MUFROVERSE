(()=>{ const $=s=>document.querySelector(s);  // Custom rocket cursor: follows the pointer with smooth easing and leaves a subtle cyan trail.
  document.body.classList.add('rocket-mode');
  const cursor=$('#rocketCursor');
  const dialog=document.querySelector('dialog');
  if(dialog && cursor){
    const sync=()=>{const host=dialog.open?dialog:document.body;if(cursor.parentNode!==host)host.append(cursor);};
    new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  }
  const finePointer=window.matchMedia('(pointer:fine)').matches;
  if(finePointer){
    let targetX=-100,targetY=-100,currentX=-100,currentY=-100,lastSpark=0;
    const interactive='button,input,[role="button"],a';
    document.addEventListener('pointermove',(e)=>{
      targetX=e.clientX; targetY=e.clientY; cursor.classList.add('visible');
      const now=performance.now();
      if(now-lastSpark>48){
        const spark=document.createElement('i'); spark.className='cursor-spark';
        spark.style.left=(targetX+4)+'px'; spark.style.top=(targetY+5)+'px';
        spark.style.setProperty('--sx',(Math.random()*18-9)+'px'); spark.style.setProperty('--sy',(Math.random()*18+8)+'px');
        (dialog?.open?dialog:document.body).appendChild(spark); window.setTimeout(()=>spark.remove(),620); lastSpark=now;
      }
      const hit=e.target.closest(interactive); cursor.classList.toggle('hot',!!hit);
    },{passive:true});
    document.addEventListener('pointerleave',()=>cursor.classList.remove('visible'));
    const follow=()=>{currentX+=(targetX-currentX)*.24;currentY+=(targetY-currentY)*.24;cursor.style.transform=`translate3d(${currentX-11}px,${currentY-17}px,0)`;requestAnimationFrame(follow)};
    requestAnimationFrame(follow);
  }
})();