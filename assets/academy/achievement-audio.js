/* Original MUFROVERSE achievement tones synthesized locally with Web Audio. */
(() => {
  'use strict';
  const queue=[];
  let context=null,playing=false;
  const volumeKey='mufroverse:settings:achievementVolume';
  function getVolume(){const raw=localStorage.getItem(volumeKey);if(raw===null)return 0.42;const value=Number(raw);return Number.isFinite(value)&&value>=0?Math.min(1,value):0.42;}
  function audioContext(){const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return null;if(!context)context=new Ctx();return context;}
  function tone(ctx,frequency,start,duration,{wave='sine',gain=.16,detune=0,filter=5000}={}){
    const osc=ctx.createOscillator(),amp=ctx.createGain(),low=ctx.createBiquadFilter();
    osc.type=wave;osc.frequency.setValueAtTime(frequency,start);osc.detune.setValueAtTime(detune,start);
    low.type='lowpass';low.frequency.setValueAtTime(filter,start);
    const level=gain*getVolume();amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,level),start+.025);amp.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(low);low.connect(amp);amp.connect(ctx.destination);osc.start(start);osc.stop(start+duration+.04);
  }
  function impact(ctx,start,duration=.7){
    const osc=ctx.createOscillator(),amp=ctx.createGain(),filter=ctx.createBiquadFilter();
    osc.type='triangle';osc.frequency.setValueAtTime(92,start);osc.frequency.exponentialRampToValueAtTime(38,start+duration);
    filter.type='lowpass';filter.frequency.setValueAtTime(420,start);filter.frequency.exponentialRampToValueAtTime(90,start+duration);
    amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime(.22*getVolume(),start+.018);amp.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(filter);filter.connect(amp);amp.connect(ctx.destination);osc.start(start);osc.stop(start+duration+.04);
  }
  const patterns={
    badge:{duration:1.05,run(ctx,t){[[523.25,0],[659.25,.16],[783.99,.32],[1046.5,.52]].forEach(([f,d],i)=>{tone(ctx,f,t+d,.46,{wave:'sine',gain:.18});tone(ctx,f*2.01,t+d,.23,{wave:'triangle',gain:.035,detune:i%2?5:-5,filter:9000});});}},
    upgrade:{duration:1.35,run(ctx,t){[392,493.88,587.33,698.46,880,1174.66].forEach((f,i)=>{tone(ctx,f,t+i*.13,.48,{wave:'triangle',gain:.15});if(i>2)tone(ctx,f*1.5,t+i*.13,.28,{wave:'sine',gain:.035,filter:8500});});}},
    planet:{duration:2.0,run(ctx,t){impact(ctx,t,.85);[[261.63,.18],[392,.42],[523.25,.68],[659.25,.94],[783.99,1.2]].forEach(([f,d])=>{tone(ctx,f,t+d,.75,{wave:'sine',gain:.14});tone(ctx,f*2,t+d,.38,{wave:'triangle',gain:.035,filter:9500});});}},
    galactic:{duration:3.7,run(ctx,t){impact(ctx,t,.95);const chords=[[130.81,164.81,196],[146.83,185,220],[164.81,207.65,246.94],[196,246.94,293.66]];chords.forEach((chord,i)=>chord.forEach((f,j)=>tone(ctx,f,t+.45+i*.58,.95,{wave:j===0?'triangle':'sine',gain:j===0?.09:.075,filter:7600})));[523.25,659.25,783.99,1046.5,1318.51].forEach((f,i)=>tone(ctx,f,t+1.1+i*.32,.7,{wave:'sine',gain:.08,filter:10000}));}}
  };
  async function drain(){
    if(playing)return;playing=true;
    while(queue.length){
      const type=queue.shift(),pattern=patterns[type];if(!pattern)continue;
      const ctx=audioContext();if(!ctx)continue;
      try{if(ctx.state==='suspended')await ctx.resume();pattern.run(ctx,ctx.currentTime+.04);await new Promise(resolve=>setTimeout(resolve,pattern.duration*1000));}catch(error){console.warn('[MUFROVERSE Audio] Achievement sound skipped:',error);}
    }
    playing=false;
  }
  function enqueue(type){if(!patterns[type])return;queue.push(type);drain();}
  window.MufroAchievementAudio={enqueue,setVolume(value){const v=Math.max(0,Math.min(1,Number(value)||0));localStorage.setItem(volumeKey,String(v));},getVolume};
})();
