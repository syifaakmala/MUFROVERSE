(() => {
  'use strict';
  const cursor=document.getElementById('rocketCursor');
  if(!cursor)return;
  document.body.classList.add('rocket-mode');
  const pointer=matchMedia('(any-pointer:fine)');
  let frame=0, x=0, y=0, hot=false, lastSpark=-Infinity;
  let host=document.body;
  const dialogs=new Set();
  function syncHost(){
    const open=[...dialogs].filter(dialog=>dialog.open && dialog.isConnected);
    host=open.at(-1)||document.body;
    if(cursor.parentNode!==host)host.append(cursor);
  }
  const watcher=new MutationObserver(records=>{
    for(const {target} of records){
      dialogs.delete(target);
      if(target.isConnected)dialogs.add(target);
    }
    syncHost();
  });
  function watch(dialog){
    if(dialogs.has(dialog))return;
    dialogs.add(dialog);watcher.observe(dialog,{attributes:true,attributeFilter:['open']});
  }
  document.querySelectorAll('dialog').forEach(watch);
  new MutationObserver(records=>{
    let changed=false;
    for(const record of records){
      for(const node of record.addedNodes)if(node.tagName==='DIALOG'){watch(node);changed=true;}
      for(const node of record.removedNodes)if(dialogs.delete(node))changed=true;
    }
    if(changed)syncHost();
  }).observe(document.body,{childList:true});
  function paint(now){
    frame=0;
    cursor.style.transform='translate3d('+(x-11)+'px,'+(y-17)+'px,0)';
    cursor.classList.add('visible');cursor.classList.toggle('hot',hot);
    if(now-lastSpark<=48)return;
    lastSpark=now;
    const spark=document.createElement('i');spark.className='cursor-spark';
    spark.style.left=(x+4)+'px';spark.style.top=(y+5)+'px';
    spark.style.setProperty('--sx',(Math.random()*18-9)+'px');
    spark.style.setProperty('--sy',(Math.random()*18+8)+'px');
    host.append(spark);setTimeout(()=>spark.remove(),620);
  }
  function hide(){
    cancelAnimationFrame(frame);frame=0;cursor.classList.remove('visible');
  }
  document.addEventListener('pointermove',event=>{
    if(!pointer.matches||event.pointerType==='touch'){hide();return;}
    x=event.clientX;y=event.clientY;
    hot=!!event.target.closest?.('button,input,[role="button"],a');
    if(!frame)frame=requestAnimationFrame(paint);
  },{passive:true});
  document.addEventListener('pointerleave',hide);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
  window.addEventListener('blur',hide);
})();
