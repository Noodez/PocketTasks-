// The local profile is future-compatible with a hosted account service.
// Share codes contain only a public identifier and display name, never tasks.
const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9-]{10,80}$/.test(x);
const newId=()=>globalThis.crypto?.randomUUID?.()||'local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const cleanName=x=>String(x||'Creature keeper').trim().slice(0,30)||'Creature keeper';
// Keeper XP is stored as durable, independent counters. Existing task and game progress is preserved.
// Tasks award 10 XP; brain games retain their existing 1–7 XP and streak multiplier;
// races award per event, and training awards per completed shared round.
export const PROGRESS_EPOCH=2,TASK_XP=10,GAME_XP=1,LEVEL_XP=50;
export const KEEPER_RACE_XP=Object.freeze({win:5,draw:3,loss:2}),KEEPER_TRAINING_XP=1;
const count=v=>Math.max(0,Math.min(1e8,Math.floor(Number(v)||0)));
export function normalizePlayer(raw){
 const keep=raw?.progressEpoch===PROGRESS_EPOCH;
 const player={id:validId(raw?.id)?raw.id:newId(),friends:[],progressEpoch:PROGRESS_EPOCH,completed:keep?count(raw.completed):0,gameXP:keep?count(raw.gameXP):0,raceXP:keep?count(raw.raceXP):0,trainingXP:keep?count(raw.trainingXP):0};
 if(Array.isArray(raw?.friends))for(const f of raw.friends.slice(0,200)){
   if(validId(f?.id)&&f.id!==player.id&&!player.friends.some(q=>q.id===f.id))player.friends.push({id:f.id,name:cleanName(f.name)});
 }
 return player;
}
export function friendCode(player,name){
 return 'PS1.'+Array.from(new TextEncoder().encode(JSON.stringify({id:player.id,name:cleanName(name)})),b=>b.toString(16).padStart(2,'0')).join('');
}
export function parseFriendCode(code){
 const input=String(code).trim();
 if(!/^PS1\.(?:[a-f0-9]{2}){1,500}$/i.test(input))throw Error('That does not look like a Pocket Stable friend card.');
 try{
   const card=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(input.slice(4).match(/../g),x=>parseInt(x,16))));
   if(!validId(card?.id)||typeof card.name!=='string')throw Error('Invalid');
   return {id:card.id,name:cleanName(card.name)};
 }catch{throw Error('This friend card is invalid. Ask your friend for a new code.')}
}
export function addFriend(player,code){
 const f=parseFriendCode(code);
 if(f.id===player.id)throw Error('That is your own friend card!');
 if(player.friends.length>=200&&!player.friends.some(q=>q.id===f.id))throw Error('Your local friend book is full.');
 const i=player.friends.findIndex(q=>q.id===f.id);
 if(i>=0)player.friends[i]=f;else player.friends.push(f);
 return f;
}
export const brainXP=player=>count(player?.completed)*TASK_XP+count(player?.gameXP)+count(player?.raceXP)+count(player?.trainingXP);
export const brainLevel=player=>1+Math.floor(brainXP(player)/LEVEL_XP);
export function completeBrainTask(state){
 const before=brainLevel(state.player);
 state.player.completed=count(state.player.completed)+1;
 const milestone=brainLevel(state.player)>before;
 if(milestone)state.treats++;
 return {completed:state.player.completed,milestone};
}
export function recordBrainGame(state,earnedXP=GAME_XP){
 const before=brainLevel(state.player);
 state.player.gameXP=count(state.player.gameXP)+Math.min(14,Math.max(1,count(earnedXP)));
 return brainLevel(state.player)>before;
}

function recordActivity(state,key,amount){
 const before=brainLevel(state.player),old=count(state.player[key]);
 state.player[key]=count(old+amount);
 const level=brainLevel(state.player);
 return {xp:state.player[key]-old,level,leveled:level>before};
}
// Called only by the race/training completion helpers, whose finished flag
// guards against duplicate payouts. Never multiply by team size or playback.
export function recordKeeperRace(state,outcome){
 if(!Object.hasOwn(KEEPER_RACE_XP,outcome))return {xp:0,level:brainLevel(state.player),leveled:false};
 return recordActivity(state,'raceXP',KEEPER_RACE_XP[outcome]);
}
export function recordKeeperTraining(state){return recordActivity(state,'trainingXP',KEEPER_TRAINING_XP)}
