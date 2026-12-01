/* MUFROVERSE activity mechanics. Each function reports mistakes only when a submitted answer is wrong. */
window.MufroChallenges = (() => {
  function shuffle(list) {
    const result = [...list];
    for (let i=result.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  function segments(text) { return text.normalize('NFC').match(/\P{M}\p{M}*/gu) || []; }
  function base(text) { return text.normalize('NFC').replace(/\p{M}/gu,''); }
  function scoreForMistakes(mistakes) { return [100,80,60,40][Math.min(3,Math.max(0,Number(mistakes)||0))]; }
  const similar=['بتثنيى','جحخ','دذ','رز','سش','صض','طظ','عغ','فق','هة','اأإآ','ؤو','كک'];

  function memory(c, words, finish) {
    const deck=shuffle(words.flatMap(w=>[{w,side:'image'},{w,side:'word'}]));
    const grid=c.el('div','mq-board');c.body.append(grid);
    const pairMistakes=new Map(words.map(w=>[w.id,0]));
    let first=null,locked=false,pairs=0;
    for (const card of deck) {
      const b=c.button('','mq-card',()=>flip(card));card.b=b;
      b.setAttribute('aria-label','Buka kartu '+(grid.children.length+1));
      const back=c.el('span','mq-back'),logo=c.el('img');logo.src=c.root+'assets/identity/96278770b2bc.webp';logo.alt='MUFROVERSE';back.append(logo);
      const front=c.el('span','mq-front');front.append(card.side==='image'?c.image(card.w):c.ar(card.w.ar));
      b.append(back,front);grid.append(b);
    }
    function flip(card){
      if(locked||card===first||card.b.disabled)return;
      card.b.classList.add('flipped');card.b.setAttribute('aria-label',card.side==='image'?card.w.idn:card.w.ar);
      if(!first){first=card;return;}
      const other=first;first=null;
      if(other.w.id===card.w.id && other.side!==card.side){
        for(const item of [other,card]){item.b.disabled=true;item.b.classList.add('matched');}
        pairs++;c.feedback(pairs+' / '+words.length+' pasangan');
        const playback=c.speak(card.w);
        if(pairs===words.length)Promise.resolve(playback).then(()=>c.later(()=>finish(words.map(w=>scoreForMistakes(pairMistakes.get(w.id)||0)),pairMistakes),180));
      }else{
        // One two-card mismatch is one mistake, attributed to the first selected pair only.
        pairMistakes.set(other.w.id,(pairMistakes.get(other.w.id)||0)+1);
        locked=true;c.feedback('Belum berpasangan. Coba lagi.');
        c.later(()=>{for(const item of [other,card]){item.b.classList.remove('flipped');item.b.setAttribute('aria-label','Buka kartu '+(deck.indexOf(item)+1));}locked=false;},850);
      }
    }
  }

  function explorer(c,w,level,finish) {
    const parts=w.ar.trim().split(/\s+/u);
    const shell=c.el('div','task-split');shell.append(c.clue(w));const pane=c.el('div','work-panel');shell.append(pane);c.body.append(shell);
    let part=0,mistakes=0;
    function build(){
      pane.replaceChildren();
      const letters=segments(parts[part]),n=Math.max(5,letters.length+1);
      const directions=level===1?[[1,0],[0,1]]:[[1,0],[0,1],[1,1],[-1,1]];
      const dir=shuffle(directions)[0];
      const randomStart=d=>d===0?Math.floor(Math.random()*n):d>0?Math.floor(Math.random()*(n-letters.length+1)):letters.length-1+Math.floor(Math.random()*(n-letters.length+1));
      const sx=randomStart(dir[0]),sy=randomStart(dir[1]);
      const idx=(x,y)=>y*n+x,path=letters.map((_,i)=>idx(sx+dir[0]*i,sy+dir[1]*i));
      const alphabet=shuffle([...new Set(c.words.flatMap(word=>segments(word.ar.replace(/\s/g,''))))]);
      const cells=Array.from({length:n*n},()=>alphabet[Math.floor(Math.random()*alphabet.length)]);
      path.forEach((cellIndex,i)=>{cells[cellIndex]=letters[i];});
      const help=c.el('p','task-hint','Mulai dari huruf pertama, lalu geser berurutan sampai huruf terakhir.'+(parts.length>1?' Bagian '+(part+1)+' dari '+parts.length+'.':''));
      const board=c.el('div','word-grid');board.dir='rtl';board.style.setProperty('--n',n);board.style.touchAction='none';
      let activePointer=null,selected=[],done=false;
      const preview=c.ar('');preview.classList.add('word-selection');preview.setAttribute('aria-live','polite');
      function cellFromPoint(x,y){const hit=document.elementFromPoint(x,y)?.closest('[data-cell]');return hit&&board.contains(hit)?Number(hit.dataset.cell):null;}
      function mark(){
        [...board.children].forEach((node,i)=>node.classList.toggle('picked',selected.includes(i)));
        preview.textContent=selected.map(i=>cells[i]).join('');
      }
      function clearSelection(){selected=[];mark();}
      function begin(event){
        if(done||activePointer!==null)return;
        const cell=event.target.closest('[data-cell]');if(!cell||!board.contains(cell))return;
        event.preventDefault();activePointer=event.pointerId;selected=[Number(cell.dataset.cell)];
        try{board.setPointerCapture(event.pointerId);}catch{}
        mark();
      }
      function move(event){
        if(done||activePointer!==event.pointerId)return;
        event.preventDefault();
        const next=cellFromPoint(event.clientX,event.clientY);
        if(next===null||selected.includes(next))return;
        const previous=selected[selected.length-1];
        const dx=(next%n)-(previous%n),dy=Math.floor(next/n)-Math.floor(previous/n);
        const validStep=(Math.abs(dx)<=1&&Math.abs(dy)<=1&&(dx!==0||dy!==0))&&(level===2||dx===0||dy===0);
        if(validStep){selected.push(next);mark();}
      }
      function release(event){
        if(activePointer!==event.pointerId)return;
        event.preventDefault();
        const finalCell=cellFromPoint(event.clientX,event.clientY);
        if(finalCell!==null&&!selected.includes(finalCell)&&selected.length){
          const previous=selected[selected.length-1],dx=(finalCell%n)-(previous%n),dy=Math.floor(finalCell/n)-Math.floor(previous/n);
          if(Math.abs(dx)<=1&&Math.abs(dy)<=1&&(dx!==0||dy!==0)&&(level===2||dx===0||dy===0))selected.push(finalCell);
        }
        activePointer=null;mark();
        const correct=selected.length===path.length&&selected.every((cellIndex,i)=>cellIndex===path[i]);
        if(!correct){mistakes++;c.feedback('Urutan belum tepat. Coba lagi.');clearSelection();return;}
        done=true;c.feedback('Urutan huruf tepat.');
        c.later(()=>{if(++part<parts.length)build();else Promise.resolve(c.speak(w)).then(()=>c.later(()=>finish(mistakes),120));},420);
      }
      board.addEventListener('pointerdown',begin);
      board.addEventListener('pointermove',move);
      board.addEventListener('pointerup',release);
      board.addEventListener('pointercancel',event=>{if(activePointer===event.pointerId){activePointer=null;clearSelection();}});
      cells.forEach((letter,i)=>{
        const cell=c.button('','word-cell',()=>{});cell.dataset.cell=i;cell.append(c.ar(letter));board.append(cell);
      });
      pane.append(help,board,preview);
    }
    build();
  }

  function forge(c,w,level,finish){
    const shell=c.el('div','task-split');shell.append(c.clue(w,false));const pane=c.el('div','work-panel');shell.append(pane);c.body.append(shell);
    const all=segments(w.ar),letters=all.filter(x=>x.trim()),requiredBase=letters.map(base);
    let mistakes=0,extras=[];
    if(level===2){
      const requiredSet=new Set(requiredBase);
      const related=similar.filter(group=>[...requiredSet].some(letter=>group.includes(letter)))
        .flatMap(group=>[...group]).map(base).filter(letter=>letter&&!requiredSet.has(letter));
      extras=shuffle([...new Set(related)]).slice(0,Math.min(3,Math.max(1,Math.floor(letters.length/3))));
    }
    const choices=shuffle([...letters,...extras]),selected=[];let completed=false;
    const display=c.ar('');display.classList.add('forge-answer');display.setAttribute('aria-label','Susunan jawaban');
    const tray=c.el('div','tile-tray');tray.dir='rtl';const controls=c.el('div','task-actions');
    const undo=c.button('Hapus huruf','secondary',()=>{if(!completed){selected.pop();refresh();}});
    const check=c.button('Periksa','primary',()=>{
      if(completed)return;
      if(selected.map(i=>choices[i]).join('').normalize('NFC')===letters.join('').normalize('NFC')){
        completed=true;display.textContent=w.ar;tray.querySelectorAll('button').forEach(b=>b.disabled=true);check.disabled=true;undo.disabled=true;c.feedback('Susunan tepat.');Promise.resolve(c.speak(w)).then(()=>c.later(()=>finish(mistakes),150));
      }else{mistakes++;c.feedback('Susunannya belum tepat. Hapus huruf untuk memperbaiki.');}
    });
    function refresh(){
      let p=0;display.textContent=all.map(x=>x.trim()?(p<selected.length?choices[selected[p++]]:'ـ '):x).join('');
      [...tray.children].forEach((b,i)=>b.disabled=selected.includes(i)||selected.length>=letters.length);
      undo.disabled=!selected.length;check.disabled=selected.length!==letters.length;
    }
    choices.forEach((letter,i)=>{const b=c.button('','forge-tile',()=>{selected.push(i);refresh();});b.append(c.ar(letter));tray.append(b);});
    controls.append(undo,check);pane.append(c.el('p','task-hint','Pilih huruf sesuai urutan kata dari kanan.'),display,tray,controls);refresh();
  }

  function sound(c,w,session,group,finish){
    const options=shuffle([w,...shuffle(group.filter(x=>x.id!==w.id)).slice(0,2)]);
    for(const alt of shuffle(c.words)){if(options.length>=3)break;if(!options.some(x=>x.id===alt.id))options.push(alt);}
    const alternatives=shuffle(options);let locked=false,mistakes=0;const wrongAnswers=new Set();
    const shell=c.el('div','sound-board');c.body.append(shell);
    const prompt=c.el('div','sound-prompt');
    if(session===3){prompt.append(c.image(w,true));}else{const listen=c.button('Dengarkan lagi','listen hero-audio',()=>c.speak(w));listen.prepend(c.speaker());prompt.append(listen);c.speak(w);}
    shell.append(prompt);
    const grid=c.el('div','sound-options');shell.append(grid);
    function answer(button,item){
      if(locked||button.disabled)return;
      if(item.id!==w.id){
        if(!wrongAnswers.has(item.id)){wrongAnswers.add(item.id);mistakes++;}
        button.classList.add('wrong');button.disabled=true;c.feedback('Belum cocok. Dengarkan kembali.');return;
      }
      locked=true;button.classList.add('correct');c.feedback('Tepat.');Promise.resolve(c.speak(w)).then(()=>c.later(()=>finish(mistakes),150));
    }
    alternatives.forEach((item,i)=>{
      if(session===3){
        const option=c.el('div','sound-option');const listen=c.button('Audio '+(i+1),'listen',()=>c.speak(item));listen.prepend(c.speaker());
        const pick=c.button('Pilih '+(i+1),'secondary',()=>answer(pick,item));option.append(listen,pick);grid.append(option);
      }else{
        const pick=c.button('','sound-choice',()=>answer(pick,item));pick.append(session===1?c.image(item,true):c.ar(item.ar));grid.append(pick);
      }
    });
  }
  return {shuffle,segments,base,scoreForMistakes,memory,explorer,forge,sound};
})();
