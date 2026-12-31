// Session-local automatic racing; NEVER repeats after a browser reload or navigation.
export const newAutoRun=()=>({enabled:true,nextAt:0,stopReason:'',races:0,wins:0,seconds:0,thirds:0,coins:0,fees:0,xp:0,keeperXP:0,lastRaceId:null});
export function stopAutoRun(session,reason='Auto racing off'){
 if(!session?.autoRun)return false;
 const a=session.autoRun,changed=a.enabled||a.nextAt;
 a.enabled=false;a.nextAt=0;a.stopReason=reason;return !!changed;
}
export function scoreAutoRace(session){
 const a=session?.autoRun;
 if(!a||session.training||!session.finished||a.lastRaceId===session.id)return false;
 a.lastRaceId=session.id;a.races++;a.wins+=Number(session.placement===1);a.seconds+=Number(session.placement===2);a.thirds+=Number(session.placement===3);a.coins+=session.reward?.coins||0;a.fees+=session.entryFee||0;a.xp+=(session.entries||[]).filter(e=>e.team==='you').reduce((sum,e)=>sum+(e.earned?.xp||0),0);a.keeperXP+=session.keeper?.xp||0;return true;
}
export function repeatBlock(next,coins){
 if(!next?.valid||next.fee===null)return 'Next racer unavailable';
 if(!next.prepaid&&coins<next.fee)return 'Not enough coins for next entry';
 return '';
}
export function scheduleAutoRace(session,next,coins,now=Date.now()){
 if(!session?.finished||!session.autoRun?.enabled)return false;
 const blocked=repeatBlock(next,coins);if(blocked){stopAutoRun(session,blocked);return false;}
 session.autoRun.nextAt=now+5000;return true;
}
export const autoRaceSeconds=(session,now=Date.now())=>Math.max(0,Math.ceil(((session?.autoRun?.nextAt||0)-now)/1000));
