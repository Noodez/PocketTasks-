import {STORE,SCHEMA,defaultCritterData,normalizeData} from './model.js?v=023046';
import {normalizePlayer,brainLevel,PROGRESS_EPOCH} from './player.js?v=023023';
export {STORE};
export const SAVE_VERSION=8;
export function freshCreatureSave(){
 return {creatureUpdate:SCHEMA,version:SAVE_VERSION,treats:3,coins:0,tasks:[],lists:{work:['Shift','Closing'],personal:['Personal','Goals']},games:{},wins:0,ranks:{},settings:{name:'',motion:true,reminders:true,brainDifficulty:'easy'},critters:defaultCritterData(),player:normalizePlayer()};
}
export function loadCreatureSave(raw){
 if(!raw||raw.creatureUpdate!==SCHEMA||!raw.critters)throw Error('This backup predates the Creature Update or is not a valid creature save.');
 if(!Array.isArray(raw.tasks)||!raw.tasks.every(t=>t&&typeof t.id==='string'&&typeof t.title==='string'&&['work','personal'].includes(t.group)&&Array.isArray(t.steps)&&Array.isArray(t.weekdays)&&t.progress&&typeof t.progress==='object')||!Array.isArray(raw.lists?.work)||!Array.isArray(raw.lists?.personal)||!raw.games||!raw.settings||![raw.treats,raw.coins].every(x=>Number.isFinite(x)&&x>=0))throw Error('This backup has incomplete progress records.');
 // Never silently discard a paid, unconverted championship from an archived save.
 if(raw.critters.tournament||raw.critters.raceSession?.tournamentId){
  const e=Error('This save still has an old championship. Open version 02.30.31 to convert it before importing.');e.code='OLD_CHAMPIONSHIP_SAVE';throw e;
 }
 const resetBrainProgress=raw.player?.progressEpoch!==PROGRESS_EPOCH;
 const player=normalizePlayer(raw.player);
 return {...freshCreatureSave(),...raw,version:SAVE_VERSION,settings:{...freshCreatureSave().settings,...raw.settings},games:resetBrainProgress?{}:raw.games,critters:normalizeData(raw.critters,Date.now(),brainLevel(player)),player};
}


