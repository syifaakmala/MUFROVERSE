// Adapter for the existing mufroverse_player_data payload. All calls run in
// the top document so closing a planet iframe does not discard pending saves.
(() => {
  'use strict';
  const topics=['fruits','animals','family-home','school','food','professions','places','time-days','seasons-days','numbers'];
  const games=['memory','word','letter','sound','guardian','catch'];
  const xp={locked:0,none:0,bronze:100,silver:150,gold:200};
  const tier=n=>n>=90?'gold':n>=75?'silver':n>=60?'bronze':'locked';
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const scoped=(topic,id)=>'mufroverse:academy:v1:'+topic+':'+id;
  const galactic=id=>'mufroverse:galactic-master:v1:'+id;
  const read=(key,fallback)=>{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):fallback;};
  const owner=()=>window.MufroAccount?.userId;
  const stamp=()=>new Date().toISOString();
  function highest(target,source){
    target.done={...target.done};target.achievements={...target.achievements};
    for(const g of games){
      if(source?.done?.[g]>0&&!(target.archiveV6&&target.contentV7&&!source.contentV7))target.done[g]=Math.max(target.done[g]||0,source.done[g]);
      const best=source?.achievements?.[g]?.best;
      if(Number.isFinite(best)&&best>(target.achievements[g]?.best??-1))target.achievements[g]={...target.achievements[g],best};
    }
    if(source?.guardianUnlocked)target.guardianUnlocked=true;
    if(source?.master)target.master=true;
    if(source?.guardianComplete)target.guardianComplete=true;
    return target;
  }
  function project(payload,topic){
    const saved=payload['planetProgress_'+topic]||{}, ledger=payload.achievements||{};
    const planet=highest({...saved},saved);
    for(const g of games){
      const badge=ledger.badges?.[topic+':'+g];
      const historical=saved.finalScores?.[g];
      const best=Math.max(planet.achievements[g]?.best??-1,badge?.bestScore??-1,
        Number.isFinite(historical)?historical:-1,{bronze:60,silver:75,gold:90}[badge?.tier]??-1);
      if(best>=0)planet.achievements[g]={...planet.achievements[g],best};
    }
    if(ledger.planetMasters?.[topic]?.unlocked)planet.master=true;
    if(saved.roundScores && !saved.tracks){
      // Keep the old round records. The game fills the shuffle order on entry.
      planet.roundScores={...saved.roundScores};
    }
    return planet;
  }
  // Apply edits against their observed version. Independent games merge. A
  // conflicting active run remains coherent (deck, seed and draft stay together).
  function reconcile(remote,base,local){
    const next={...remote};
    for(const k of Object.keys(local)){
      if(['done','achievements','tracks','updatedAt','master','guardianComplete'].includes(k)||equal(base[k],local[k]))continue;
      if(equal(remote[k],base[k])||remote[k]===undefined)next[k]=local[k];
    }
    if(local.tracks){
      next.tracks={...remote.tracks};
      for(const [g,track] of Object.entries(local.tracks)){
        const old=base.tracks?.[g],other=remote.tracks?.[g];
        if(equal(old,track))continue;
        if(!other||equal(old,other)||(!remote.contentV7&&local.contentV7)){next.tracks[g]=track;continue;}
        if(!equal(other.order,track.order)){
          if((local.done?.[g]||0)>(remote.done?.[g]||0))next.tracks[g]=track;
          continue;
        }
        const merged={...other,active:{...other.active},scores:{...other.scores}};
        for(const field of ['active','scores']){
          for(const key of new Set([...Object.keys(old?.[field]||{}),...Object.keys(track[field]||{})])){
            if(equal(old?.[field]?.[key],track[field]?.[key]))continue;
            if(equal(other[field]?.[key],old?.[field]?.[key])||other[field]?.[key]===undefined){
              if(track[field]?.[key]===undefined)delete merged[field][key];else merged[field][key]=track[field][key];
            }
          }
        }
        for(const key of Object.keys(merged.scores))delete merged.active[key];
        merged.completedOnce=!!(other.completedOnce||track.completedOnce);
        merged.finished=!!(other.finished||track.finished);
        next.tracks[g]=merged;
      }
    }
    if(local.contentV7&&local.archiveV6&&!remote.contentV7)next.done={...local.done};
    return highest(highest(next,remote),local);
  }
  function updateLedger(payload,topic,planet,id){
    const ledger=payload.achievements ||= {version:1,accountId:id,xp:0,badges:{},planetMasters:{},galacticMaster:false,history:[]};
    ledger.badges ||= {};ledger.planetMasters ||= {};let total=0;
    for(const g of games){
      const key=topic+':'+g,prev=ledger.badges[key],score=planet.achievements?.[g]?.best;
      if(!Number.isFinite(score)||tier(score)==='locked'||(prev?.bestScore??-1)>=score)continue;
      ledger.badges[key]={...prev,planetId:topic,gameId:g,tier:tier(score),bestScore:score,lastScore:score,updatedAt:stamp()};
    }
    if(planet.master&&!ledger.planetMasters[topic]?.unlocked)ledger.planetMasters[topic]={...ledger.planetMasters[topic],unlocked:true,awarded:true,unlockedAt:stamp()};
    for(const t of topics){
      for(const g of games)total+=xp[ledger.badges[t+':'+g]?.tier]||0;
      if(ledger.planetMasters[t]?.unlocked)total+=500;
    }
    if(!ledger.galacticMaster && topics.every(t=>ledger.planetMasters[t]?.unlocked && games.every(g=>(xp[ledger.badges[t+':'+g]?.tier]||0)>0)))ledger.galacticMaster={unlocked:true,awarded:true,unlockedAt:stamp()};
    if(ledger.galacticMaster===true||ledger.galacticMaster?.unlocked)total+=1000;
    ledger.xp=Math.max(ledger.xp||0,total);ledger.updatedAt=Date.now();
  }
  window.createMufroStore=(client,id)=>{
    const table=()=>client.from('mufroverse_player_data');
    const pendingPrefix='mufroverse:pending:v1:'+id+':';
    const tab=crypto.randomUUID?.()||String(Math.random()).slice(2);
    const bases=new Map();
    let payload={},running=null,timer=0,backoff=1000,closed=false,loaded=false;
    let status='Memuat progres akun…';
    const notify=text=>{if(text===status)return;status=text;window.dispatchEvent(new Event('mufro:sync'));};
    function active(){if(closed||owner()!==id)throw Error('Sesi akun telah berubah.');}
    async function row(){
      active();
      const {data,error}=await table().select('payload,updated_at').eq('user_id',id).maybeSingle();
      if(error)throw error;active();return data;
    }
    // Compare-and-swap protects updates from other devices between read and
    // write. Inserts never upsert over another registration or existing identity.
    async function change(edit){
      for(let attempt=0;attempt<7;attempt++){
        const before=await row();
        const next=edit(structuredClone(before?.payload||{}));
        if(!next){payload=before?.payload||{};return payload;}
        const version=new Date(Math.max(Date.now(),(Date.parse(before?.updated_at)||0)+1)).toISOString();
        const value={payload:next,updated_at:version};
        const result=before?await table().update(value).eq('user_id',id).eq('updated_at',before.updated_at).select('updated_at')
          :await table().insert({...value,user_id:id}).select('updated_at');
        active();
        if(result.error && result.error.code!=='23505')throw result.error;
        if(result.data?.length){payload=next;return next;}
      }
      throw Error('Akun sedang diperbarui dari perangkat lain. Sinkronisasi akan dicoba kembali.');
    }
    const pendingKeys=()=>Object.keys(localStorage).filter(k=>k.startsWith(pendingPrefix));
    async function flush(){
      if(running)return running;
      clearTimeout(timer);
      running=(async()=>{
        for(const key of pendingKeys()){
          const raw=localStorage.getItem(key);if(!raw)continue;
          const {topic,base,local}=JSON.parse(raw);
          await change(data=>{
            const p=reconcile(project(data,topic),base,local);
            p.updatedAt=Date.now();data['planetProgress_'+topic]=p;updateLedger(data,topic,p,id);return data;
          });
          const latest=localStorage.getItem(key);
          if(latest===raw)localStorage.removeItem(key);
          else if(latest){const pending=JSON.parse(latest);pending.base=local;localStorage.setItem(key,JSON.stringify(pending));}
        }
        backoff=1000;notify(pendingKeys().length?'Menyinkronkan progres…':'Progres akun tersinkron.');
      })().catch(error=>{
        notify('Progres tersimpan di perangkat ini. Sinkronisasi akun tertunda.');backoff=Math.min(60000,backoff*2);throw error;
      }).finally(()=>{running=null;if(!closed&&pendingKeys().length)schedule(backoff);});
      return running;
    }
    function schedule(ms=550){clearTimeout(timer);timer=setTimeout(()=>flush().catch(()=>{}),ms);}
    const retry=()=>{if(loaded&&pendingKeys().length)schedule(0);};
    window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry);
    return {
      get status(){return status;},
      async load(){
        payload=(await row())?.payload||{};
        if(pendingKeys().length)await flush();
        const oldLedger=read('mufroverse:achievements:v1:'+id,null);
        if(oldLedger?.accountId===id && !payload.achievements && (oldLedger.xp||oldLedger.history?.length)){
          await change(data=>{if(data.achievements)return null;data.achievements=structuredClone(oldLedger);return data;});
        }
        for(const topic of topics){
          const remote=project(payload,topic),cached=read(scoped(topic,id),null);
          // Local v4 data predating cloud connection has no pending journal.
          // Import it only into the matching account, preserving remote wins.
          const legacyLocal=read('mufroverse:academy:v2:'+id+':'+topic,null);
          const historical=project({['planetProgress_'+topic]:legacyLocal||{},achievements:oldLedger?.accountId===id?oldLedger:{}},topic);
          const merged=highest(highest({...historical,...cached,...remote,tracks:(remote.tracks||cached?.tracks)?{...cached?.tracks,...remote.tracks}:undefined},historical),cached);
          if(!merged.tracks)delete merged.tracks;
          bases.set(topic,merged);localStorage.setItem(scoped(topic,id),JSON.stringify(merged));
          if(!equal(remote,merged))queue(topic,remote,merged);
        }
        if(payload.achievements?.galacticMaster===true||payload.achievements?.galacticMaster?.unlocked || topics.every(t=>{const p=bases.get(t);return p.master&&games.every(g=>tier(p.achievements[g]?.best)!=='locked');}))localStorage.setItem(galactic(id),'true');
        loaded=true;notify(pendingKeys().length?'Menyinkronkan progres…':'Progres akun tersinkron.');
        return payload.identity||read('mufroverseExplorerIdentity:'+id,null);
      },
      async identity(draft){
        active();if(payload.identity)return payload.identity;
        const next=await change(data=>{if(data.identity)return null;data.identity={...draft,userId:id,createdAt:stamp()};return data;});
        return next.identity;
      },
      save(topic,snapshot){
        if(!loaded||closed||owner()!==id||!topics.includes(topic))return;
        const local=JSON.parse(snapshot),base=bases.get(topic)||{};
        if(equal(base,local))return;
        queue(topic,base,local);bases.set(topic,local);
      },
      flush,close(){closed=true;clearTimeout(timer);window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry);}
    };
    function queue(topic,base,local){
      const key=pendingPrefix+tab+':'+topic,old=read(key,null);
      localStorage.setItem(key,JSON.stringify({topic,base:old?.base||base,local}));
      notify('Menyinkronkan progres…');schedule();
    }
  };
})();
