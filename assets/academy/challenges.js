/* All activities use the active planet's CSV records. */
window.MufroChallenges = (() => {
  let random = Math.random;
  function seeded(seed, task) {
    const previous = random;
    let state = seed >>> 0;
    random = () => { state = (Math.imul(state,1664525)+1013904223) >>> 0; return state/4294967296; };
    try { return task(); } finally { random = previous; }
  }
  function shuffle(list) {
    const result = [...list];
    for (let i=result.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  function segments(text) {
    return text.normalize('NFC').match(/\P{M}\p{M}*/gu) || [];
  }
  const base = text => text.normalize('NFC').replace(/\p{M}/gu,'');
  const similar=['بتثنيى','جحخ','دذ','رز','سش','صض','طظ','عغ','فق','هة','اأإآ','ؤو','كک'];
  function memory(c, words, finish, onPair) {
    c.prime(words);
    const deck=shuffle(words.flatMap(w=>[{w,side:'image'},{w,side:'word'}]));
    const grid=c.el('div','mq-board');c.body.append(grid);
    let first=null,locked=false;
    const matched = c.draft.matched || [];
    let pairs=matched.length;
    function count(){
      const text=c.body.querySelector('.round-info span:last-child');
      if(!text)return;
      text.textContent=pairs+' / '+words.length+' pasangan ';
      const meter=c.el('i','pair-meter');for(let i=0;i<words.length;i++)meter.append(c.el('i',i<pairs?'on':''));text.append(meter);
    }
    count();
    for (const card of deck) {
      const b=c.button('','mq-card',()=>flip(card));card.b=b;
      b.setAttribute('aria-label','Buka kartu '+(grid.children.length+1));
      const back=c.el('span','mq-back'), logo=c.el('img');logo.src=c.root+'assets/identity/96278770b2bc.webp';logo.alt='MUFROVERSE';back.append(logo);
      const front=c.el('span','mq-front');front.append(card.side==='image'?c.image(card.w):c.ar(card.w.ar));
      b.append(back,front);grid.append(b);
      if(matched.includes(card.w.id)){b.disabled=true;b.classList.add('flipped','matched');}
    }
    function flip(card){
      if(locked||card.b.disabled)return;
      // Tapping the currently inspected card closes it without creating a match attempt.
      if(card===first){
        card.b.classList.remove('flipped');
        card.b.setAttribute('aria-label','Buka kartu '+(deck.indexOf(card)+1));
        first=null;
        return;
      }
      card.b.classList.add('flipped');card.b.setAttribute('aria-label',card.side==='image'?card.w.idn:card.w.ar);
      if(!first){first=card;return;}
      const other=first;first=null;
      if(other.w.id===card.w.id && other.side!==card.side){
        for(const item of [other,card]){item.b.disabled=true;item.b.classList.add('matched');}
        pairs++;count();matched.push(card.w.id);c.draft.matched=matched;if(onPair)onPair(card.w);else c.persist();c.feedback(pairs+' / '+words.length+' pasangan');locked=true;
        Promise.resolve(c.correct(card.w)).then(()=>c.later(()=>{if(pairs===words.length)finish();else locked=false;},100));
      }else{
        locked=true;for(const item of [other,card])item.b.classList.add('fx-wrong');c.mistake();c.effect('wrong');c.feedback('Belum berpasangan. Coba lagi.');
        c.later(()=>{for(const item of [other,card]){item.b.classList.remove('flipped','fx-wrong');item.b.setAttribute('aria-label','Buka kartu '+(deck.indexOf(item)+1));}locked=false;},850);
      }
    }
    if(pairs===words.length)c.later(finish,0);
  }

  function makeGrid(letters,n,words,level,rows=n){
    if(Math.max(n,rows)<letters.length||!letters.length)throw RangeError('Ukuran papan tidak sesuai');
    const directions=level===1?[[1,0],[0,1],[0,-1]]:[[1,0],[0,1],[0,-1],[1,1],[1,-1]];
    const [dx,dy]=shuffle(directions.filter(([x,y])=>(!x||n>=letters.length)&&(!y||rows>=letters.length)))[0];
    // A negative stride needs room before the starting cell.
    const origin=(d,size)=>Math.max(0,-d*(letters.length-1))+Math.floor(random()*(size-Math.abs(d)*(letters.length-1)));
    const x=origin(dx,n),y=origin(dy,rows);
    const path=letters.map((_,i)=>(y+i*dy)*n+x+i*dx);
    const alphabet=[...new Set(base(words.map(item=>item.ar).join('').normalize('NFKC')).replace(/[\sـ\u200c\u200d]/gu,''))];
    const cells=Array.from({length:n*rows},()=>alphabet[Math.floor(random()*alphabet.length)]);
    path.forEach((k,i)=>cells[k]=letters[i]);
    return {cells,path};
  }

  function explorer(c, w, level, finish) {
    // This constraint also applies when Guardian draws a Numbers puzzle.
    if(document.body.dataset.planet==='numbers')level=1;
    c.prime([w]);
    // Keep every word in the vocabulary expression in one continuous answer path.
    // Spaces are word boundaries, not selectable grid cells.
    const letters = Array.from(base(w.ar.trim().normalize('NFKC')).replace(/[\sـ\u200c\u200d]/gu,''));
    const shell = c.el('div','task-split');
    const pane = c.el('div','work-panel explorer-panel');
    shell.append(c.clue(w), pane);
    c.body.append(shell);
    const seed = Math.floor(random() * 0xffffffff);
    function build() {
      pane.replaceChildren();
      // One straight contiguous answer, sized before the first cell is filled.
      const rows=Math.max(5,letters.length+(letters.length<8?1:0));
      // A tall phone can fit a long number vertically without tiny touch targets.
      const narrow=document.body.dataset.planet==='numbers' && matchMedia('(max-width:520px) and (orientation:portrait)').matches;
      const n=narrow?Math.min(9,rows):rows;
      const {cells,path}=seeded(seed,()=>makeGrid(letters,n,c.words,level,rows));
      const help=c.el('p','task-hint','Telusuri seluruh kosakata secara berurutan dalam satu jalur, lalu lepaskan.');
      const board=c.el('div','word-grid'); board.dir='rtl'; board.style.setProperty('--n',n);
      const preview=c.ar('');preview.classList.add('word-selection');preview.setAttribute('aria-live','polite');
      const cancel=c.button('Batalkan jalur','secondary trace-cancel',clear);
      const nodes=[];let trace=[],invalid=false,busy=false,pointer=null,keyboard=false;
      let pointerStart=null,pointerOrigin=null,pointerGestureOrigin=null,pointerDirection=null;
      function clear(){
        if(busy)return;
        for(const i of trace)nodes[i].classList.remove('picked','trace-wrong','trace-right','trace-linked');
        trace=[];invalid=false;keyboard=false;pointer=null;pointerStart=null;pointerOrigin=null;pointerGestureOrigin=null;pointerDirection=null;preview.textContent='';

      }
      function extend(k){
        if(busy||invalid||k==null||trace.at(-1)===k)return;
        const last=trace.at(-1);
        if(last!==undefined){
          const dx=k%n-last%n,dy=Math.floor(k/n)-Math.floor(last/n);
          if(Math.abs(dx)>1||Math.abs(dy)>1||(!dx&&!dy)||(dx&&dy&&level===1)||trace.includes(k)||(trace.length>1&&k-last!==last-trace.at(-2))){
            invalid=true;return;
          }
        }
        if(last!==undefined){
          const dx=last%n-k%n,dy=Math.floor(k/n)-Math.floor(last/n);
          nodes[last].style.setProperty('--trace-angle',Math.atan2(dy,dx)+'rad');
          nodes[last].style.setProperty('--trace-length',dx&&dy?'149%':'108%');
          nodes[last].classList.add('trace-linked');
        }
        trace.push(k);nodes[k].classList.add('picked');preview.textContent=trace.map(i=>cells[i]).join('');
      }
      function submit(){
        if(!trace.length||busy)return;
        pointer=null;pointerStart=null;pointerOrigin=null;pointerGestureOrigin=null;pointerDirection=null;keyboard=false;busy=true;
        const right=!invalid && trace.length===path.length && trace.every((k,i)=>cells[k]===letters[i]);
        trace.forEach(i=>nodes[i].classList.add(right?'trace-right':'trace-wrong'));
        if(!right){
          c.mistake();c.effect('wrong');c.feedback('Jalur belum tepat. Coba telusuri lagi.');
          c.later(()=>{busy=false;clear();},360);return;
        }
        c.feedback('Kata ditemukan!');
        Promise.resolve(c.correct(w)).then(()=>c.later(finish,120));
      }
      function hit(x,y){
        const tile=document.elementFromPoint(x,y)?.closest('[data-cell]');
        return tile?.parentNode===board ? Number(tile.dataset.cell) : null;
      }
      let pitchX=1,pitchY=1,boardRect=null;
      function inferPointerDirection(e){
        if(pointerStart===null||!pointerGestureOrigin)return null;
        const deltaX=e.clientX-pointerGestureOrigin.x,deltaY=e.clientY-pointerGestureOrigin.y;
        const gx=deltaX/pitchX,gy=deltaY/pitchY;
        const ax=Math.abs(gx),ay=Math.abs(gy),small=Math.min(ax,ay),large=Math.max(ax,ay);
        if(large<0.65)return null;
        // Decide from the drag vector, not the first incidental cell hit. A
        // diagonal pointer often crosses a grid gap or corner before its next
        // diagonal tile; the old first-hit lock could mistake that for an axis.
        if(level>1&&small>=0.35&&large/small<=2.414){
          return {dx:deltaX>0?-1:1,dy:deltaY>0?1:-1,diagonal:true,pitchX,pitchY};
        }
        if(ax>=0.75&&(ay<0.30||ax/Math.max(ay,0.001)>2.414)){
          return {dx:deltaX>0?-1:1,dy:0,diagonal:false,pitchX,pitchY};
        }
        if(ay>=0.75&&(ax<0.30||ay/Math.max(ax,0.001)>2.414)){
          return {dx:0,dy:deltaY>0?1:-1,diagonal:false,pitchX,pitchY};
        }
        // Level one remains horizontal/vertical only; choose the dominant axis.
        if(level===1){
          return ax>=ay
            ? {dx:deltaX>0?-1:1,dy:0,diagonal:false,pitchX,pitchY}
            : {dx:0,dy:deltaY>0?1:-1,diagonal:false,pitchX,pitchY};
        }
        return null;
      }
      function visit(e){
        if(pointerStart===null||!pointerOrigin)return;
        if(!pointerDirection)pointerDirection=inferPointerDirection(e);
        if(!pointerDirection)return;

        const rect=boardRect;
        if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom){invalid=true;return;}
        const deltaX=Math.abs((e.clientX-pointerOrigin.x)/pointerDirection.pitchX);
        const deltaY=Math.abs((e.clientY-pointerOrigin.y)/pointerDirection.pitchY);
        const steps=pointerDirection.diagonal
          ? Math.min(Math.floor(deltaX+0.5),Math.floor(deltaY+0.5))
          : pointerDirection.dx!==0 ? Math.floor(deltaX+0.5) : Math.floor(deltaY+0.5);
        const startCol=pointerStart%n,startRow=Math.floor(pointerStart/n);
        for(let i=trace.length;i<=steps;i++){
          const col=startCol+pointerDirection.dx*i,row=startRow+pointerDirection.dy*i;
          if(col<0||col>=n||row<0||row>=rows){invalid=true;break;}
          extend(row*n+col);
          if(invalid)break;
        }
      }
      cells.forEach((letter,i)=>{
        const b=document.createElement('button');b.type='button';b.className='word-cell';b.dataset.cell=i;
        b.append(c.ar(letter));b.setAttribute('aria-label',letter+' · '+(Math.floor(i/n)+1)+', '+(i%n+1));
        b.tabIndex=i===0?0:-1;nodes.push(b);board.append(b);
      });
      board.addEventListener('pointerdown',e=>{
        if(busy||pointer!==null||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;
        const k=hit(e.clientX,e.clientY);if(k===null)return;
        e.preventDefault();clear();pointer=e.pointerId;pointerStart=k;
        const r=nodes[k].getBoundingClientRect();pointerOrigin={x:r.left+r.width/2,y:r.top+r.height/2};pointerGestureOrigin={...pointerOrigin};
        const style=getComputedStyle(board),bounds=board.getBoundingClientRect();
        pitchX=Math.max(1,r.width+(parseFloat(style.columnGap)||0));pitchY=Math.max(1,r.height+(parseFloat(style.rowGap)||0));
        boardRect={left:bounds.left,right:bounds.right,top:bounds.top,bottom:bounds.bottom};
        
        extend(k);
        try{board.setPointerCapture(e.pointerId);}catch{}
      });
      board.addEventListener('pointermove',e=>{if(pointer===e.pointerId)visit(e);});
      board.addEventListener('pointerup',e=>{if(pointer!==e.pointerId)return;visit(e);const end=hit(e.clientX,e.clientY);if(end===null){clear();return;}if(end!==trace.at(-1))invalid=true;submit();});
      for(const name of ['pointercancel','lostpointercapture'])board.addEventListener(name,e=>{if(pointer===e.pointerId)clear();});
      board.addEventListener('keydown',e=>{
        if(busy||pointer!==null)return;
        const k=Number(e.target.dataset.cell);if(!Number.isInteger(k))return;
        if(e.key==='Escape'){e.preventDefault();clear();return;}
        if(e.key===' '||e.key==='Enter'){e.preventDefault();if(keyboard)submit();else{clear();keyboard=true;extend(k);}return;}
        const dirs={ArrowRight:[-1,0],ArrowLeft:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],Home:[1,-1],End:[1,1],PageUp:[-1,-1],PageDown:[-1,1]};
        if(!dirs[e.key])return;e.preventDefault();if(level===1&&dirs[e.key].every(Boolean))return;const [dx,dy]=dirs[e.key],x=k%n+dx,y=Math.floor(k/n)+dy;
        if(x>=0&&x<n&&y>=0&&y<rows){const next=y*n+x;nodes[k].tabIndex=-1;nodes[next].tabIndex=0;nodes[next].focus();if(keyboard)extend(next);}
      });
      pane.append(help,board,preview,cancel);
    }
    build();
  }

  function forge(c,w,level,finish){
    c.prime([w]);
    const shell=c.el('div','task-split');shell.append(c.clue(w,false));const pane=c.el('div','work-panel');shell.append(pane);c.body.append(shell);
    const all=segments(w.ar),letters=all.filter(x=>x.trim());
    const required=letters.map(base);
    let extras=[];
    if(level===2){
      const viable=new Set(Array.from('ابتثجحخدذرزسشصضطظعغفقكلمنهويىئةأإآ'));
      const related=similar.filter(g=>required.some(x=>g.includes(x))).flatMap(g=>[...g]).filter(x=>viable.has(x)&&!required.includes(x));
      extras=shuffle([...new Set(related)]).slice(0,Math.min(3,Math.max(1,Math.floor(letters.length/3))));
    }
    const choices=shuffle([...letters,...extras]);let selected=[...(c.draft.selected||[])],completed=false;
    const display=c.ar('');display.classList.add('forge-answer');display.setAttribute('aria-label','Susunan jawaban');
    const tray=c.el('div','tile-tray');tray.dir='rtl';const controls=c.el('div','task-actions');
    const undo=c.button('Hapus huruf','secondary',()=>{if(!completed){selected.pop();c.draft.selected=selected;c.persist();refresh();}});
    const check=c.button('Periksa','primary',()=>{
      if(completed)return;
      if(selected.map(i=>choices[i]).join('').normalize('NFC')===letters.join('').normalize('NFC')){
        completed=true;display.classList.remove('fx-snap','fx-wrong');display.classList.add('fx-correct');display.textContent=w.ar;tray.querySelectorAll('button').forEach(b=>b.disabled=true);check.disabled=true;undo.disabled=true;c.feedback('Susunan tepat.');Promise.resolve(c.correct(w)).then(()=>c.later(finish,150));
      }else{display.classList.remove('fx-snap');display.classList.add('fx-wrong');c.mistake();c.effect('wrong');c.feedback('Susunannya belum tepat. Hapus huruf untuk memperbaiki.');}
    });
    function refresh(){
      let p=0;display.replaceChildren();
      display.style.setProperty('--tiles',Math.min(9,letters.length));
      for(const x of all){
        if(!x.trim()){display.append(c.el('i','break-word'));continue;}
        const filled=p<selected.length;
        display.append(c.el('span','answer-cell'+(filled?' filled':p===selected.length?' next':''),filled?choices[selected[p]]:''));
        p++;
      }
      [...tray.children].forEach((b,i)=>b.disabled=selected.includes(i)||selected.length>=letters.length);
      undo.disabled=!selected.length;check.disabled=selected.length!==letters.length;
    }
    choices.forEach((letter,i)=>{const b=c.button('','forge-tile',()=>{selected.push(i);display.classList.remove('fx-snap','fx-wrong');void display.offsetWidth;display.classList.add('fx-snap');c.draft.selected=selected;c.persist();refresh();});b.append(c.ar(letter));tray.append(b);});
    controls.append(undo,check);pane.append(c.el('p','task-hint','Susun huruf dari kanan ke kiri.'),display,tray,controls);refresh();
  }

  function sound(c,w,session,group,finish){
    const options=shuffle([w,...shuffle(group.filter(x=>x.id!==w.id)).slice(0,2)]);
    for(const alt of shuffle(c.words)){if(options.length>=3)break;if(!options.some(x=>x.id===alt.id))options.push(alt);}
    const alternatives=shuffle(options);c.prime(alternatives);let locked=false;
    const shell=c.el('div','sound-board');c.body.append(shell);
    const prompt=c.el('div','sound-prompt');
    if(session===3){prompt.append(c.image(w,true));}else{const listen=c.button('Dengarkan lagi','listen hero-audio',()=>c.speak(w));listen.prepend(c.speaker());
      const hero=c.button('','sound-hero',()=>c.speak(w));hero.setAttribute('aria-label','Dengarkan kosakata lagi');
      const headset=c.el('img');headset.src=c.root+'assets/nova/icon4.webp';headset.alt='';
      for(const side of [0,1]){
        const wave=c.el('span','eq');wave.setAttribute('aria-hidden','true');
        [9,15,23,35,55,77,100,76,54,34,21,12].forEach(h=>{const v=c.el('i');v.style.height=h+'%';wave.append(v);});
        hero.append(wave);if(!side)hero.append(headset);
      }
      prompt.append(hero,listen);}
    shell.append(prompt);
    if(session!==3)c.speak(w);
    const grid=c.el('div','sound-options');shell.append(grid);
    function answer(b,item){
      if(locked)return;
      if(item.id!==w.id){c.mistake();c.effect('wrong');b.classList.add('wrong');c.feedback('Belum cocok. Dengarkan kembali.');return;}
      locked=true;shell.querySelectorAll('button').forEach(button=>button.disabled=true);b.classList.add('correct');c.feedback('Tepat.');Promise.resolve(c.correct(w)).then(()=>c.later(finish,150));
    }
    alternatives.forEach((item,i)=>{
      if(session===3){
        const option=c.el('div','sound-option');const listen=c.button('Audio '+(i+1),'listen',()=>c.speak(item));listen.prepend(c.speaker());
        const pick=c.button('Pilih '+(i+1),'secondary',()=>answer(pick,item));option.append(listen,pick);grid.append(option);
      }else{
        const pick=c.button('','sound-choice',()=>answer(pick,item));
        if(session===1){
          pick.append(c.image(item,true));
        }else{
          pick.classList.add('sound-choice-with-meaning');
          const arabic=c.ar(item.ar),meaning=c.el('span','sound-meaning',item.idn);
          meaning.lang='id';meaning.dir='ltr';
          pick.append(arabic,meaning);
        }
        grid.append(pick);
      }
    });
  }
  return {seeded,shuffle,segments,base,memory,explorer,forge,sound};
})();
