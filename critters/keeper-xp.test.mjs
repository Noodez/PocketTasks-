import assert from 'node:assert/strict';
import * as M from './model.js';
import {brainXP,brainLevel,completeBrainTask,recordBrainGame,LEVEL_XP,KEEPER_RACE_XP,KEEPER_TRAINING_XP,PROGRESS_EPOCH} from './player.js';
import {freshCreatureSave,loadCreatureSave} from './save.js';
const s=freshCreatureSave(),d=s.critters;
s.player.completed=100;
const party=M.TRAITS.map(t=>M.addPet(d,M.founder(t,()=>.5)));
for(const size of [1,2,3]){
 for(const outcome of ['win','draw','loss']){
  const event=M.makeRace(d,party.slice(0,size).map(p=>p.id),'meadow',()=>.5);
  // Test all payout branches, independently of the random course result.
  event.outcome=outcome;event.reward.keeperXP=KEEPER_RACE_XP[outcome];
  event.playback=size===2?2:1;
  const before=brainXP(s.player),raceBefore=s.player.raceXP;
  assert(M.completeRace(s,event));assert(!M.completeRace(s,event));
  assert.equal(brainXP(s.player)-before,KEEPER_RACE_XP[outcome]);
  assert.equal(s.player.raceXP-raceBefore,KEEPER_RACE_XP[outcome]);assert.equal(event.keeper.xp,KEEPER_RACE_XP[outcome]);
 }
}
for(const size of [1,2,5]){
 const event=M.makeTraining(d,party.slice(0,size).map(p=>p.id),'focus',M.keeperCap(s),31);
 event.playback=2;const before=brainXP(s.player);assert.equal(event.reward.keeperXP,1);
 assert(M.completeTraining(s,event));assert(!M.completeTraining(s,event));assert.equal(brainXP(s.player)-before,KEEPER_TRAINING_XP);
}
const snapshot=JSON.parse(JSON.stringify(s)),loaded=loadCreatureSave(snapshot);
assert.equal(brainXP(loaded.player),brainXP(s.player));assert.equal(loaded.player.raceXP,s.player.raceXP);assert.equal(loaded.player.trainingXP,s.player.trainingXP);
delete snapshot.player.raceXP;delete snapshot.player.trainingXP;
const old=loadCreatureSave(snapshot);assert.equal(old.player.raceXP,0);assert.equal(old.player.trainingXP,0);assert.equal(old.player.progressEpoch,PROGRESS_EPOCH);assert.equal(old.player.completed,s.player.completed);
assert.equal(old.player.id,s.player.id);assert.equal(old.critters.pets.length,s.critters.pets.length);
const t=freshCreatureSave(),p=M.addPet(t.critters,M.founder('runner'));
t.player.gameXP=LEVEL_XP-KEEPER_RACE_XP.win;
p.xp=M.xpCeiling(1);const race=M.makeRace(t.critters,[p.id],'meadow',()=>.5);race.outcome='win';race.reward.xp=30;
assert.equal(M.keeperCap(t),1);assert(M.completeRace(t,race));assert.equal(M.keeperCap(t),2);
assert(race.keeper.leveled);assert.equal(race.keeper.level,2);assert(race.entries[0].earned.xp>0);assert(p.xp<=M.xpCeiling(2));
const u=freshCreatureSave(),q=M.addPet(u.critters,M.founder('runner'));u.player.gameXP=49;
q.xp=M.xpCeiling(1)-1;const training=M.makeTraining(u.critters,[q.id],'speed',1);M.completeTraining(u,training);assert(training.keeper.leveled);assert.equal(M.keeperCap(u),2);assert(q.xp<=M.xpCeiling(2));
const before=brainXP(u.player);completeBrainTask(u);recordBrainGame(u,5);assert.equal(brainXP(u.player),before+15);
assert.equal(brainLevel(u.player),2);
console.log('PASS keeper XP once per event, equal payouts across team sizes and playback, win/draw/loss, training, immediate cap unlock, prior-save preservation, independent task and Brain-game XP.');
// Scaling, matchmaking and catch-up behavior.
const field=freshCreatureSave();field.player.completed=600;
const low=M.addPet(field.critters,M.founder('runner',()=>.5)),high=M.addPet(field.critters,M.founder('swimmer',()=>.5));
low.xp=M.xpForLevel(10);high.xp=M.xpForLevel(90);
const lowRace=M.makeRace(field.critters,[low.id],'meadow',()=>.5,121),highRace=M.makeRace(field.critters,[high.id],'meadow',()=>.5,121);
assert.equal(lowRace.level,10);assert.equal(highRace.level,90);assert(highRace.plan.distance>lowRace.plan.distance);
assert(highRace.entries.find(e=>e.team==='rival').level>=85);
const mixed=M.makeRace(field.critters,[low.id,high.id],'meadow',()=>.5,121);
assert.equal(mixed.level,50);assert.equal(mixed.level,M.averageLevel(mixed.entries.map(e=>e.level)));
assert(mixed.entries[0].xpReward>mixed.entries[1].xpReward);
assert(mixed.entries[0].timeline.difficultyPace<mixed.entries[1].timeline.difficultyPace);
assert(mixed.entries.filter(e=>e.team==='rival').every(e=>M.STATS.every(k=>M.skillLevel(e.p,k)<=Math.min(100,e.level))));
assert.equal(M.weightedActivityXP(30,1,1),30);
assert(M.weightedActivityXP(30,50,25)>M.weightedActivityXP(30,50,50));
assert(M.weightedActivityXP(30,50,50)>M.weightedActivityXP(30,50,75));
assert(M.weightedActivityXP(30,100,100)>M.weightedActivityXP(30,50,50));
assert(M.weightedActivityXP(30,10,90)<M.weightedActivityXP(30,10,10));
const mixedBefore=field.critters.pets.map(p=>p.xp);M.completeRace(field,mixed);
assert.equal(low.xp-mixedBefore[0],mixed.entries[0].xpReward);
assert.equal(high.xp-mixedBefore[1],mixed.entries[1].xpReward);
const trainingMixed=M.makeTraining(field.critters,[low.id,high.id],'focus',121,1,()=>.5);
assert.equal(trainingMixed.plan.distance,640);assert(trainingMixed.entries[0].xpReward>trainingMixed.entries[1].xpReward);
assert(trainingMixed.entries[0].timeline.difficultyPace<trainingMixed.entries[1].timeline.difficultyPace);
const capped=M.makeRace(field.critters,[high.id],'meadow',()=>.5,1);assert.equal(capped.level,1);assert(capped.entries.every(e=>e.level===1));
// NPC heritage is retained but the stored NPC itself is not changed by matchmaking.
const npc=M.founder('flier',()=>.5);field.critters.npcPool=[npc];
const npcBefore=JSON.stringify(npc),npcRace=M.makeRace(field.critters,[high.id],'meadow',()=>.1,121);
assert.equal(npcRace.entries.find(e=>e.team==='rival').p.id,npc.id);assert.equal(JSON.stringify(npc),npcBefore);
console.log('PASS average field level, longer higher-level courses, level-matched rival snapshots, weighted catch-up XP, preserved training length schedule, legacy-cap fairness.');

// Actual UI handler/scene callback result visibility.
globalThis.window=globalThis;globalThis.location={hash:'#training'};
const listeners={},mounts=[];
globalThis.document={addEventListener:(type,fn)=>listeners[type]=fn,getElementById:id=>id==='race'?{id}:null,querySelectorAll:()=>[],hidden:false};
const {createCritterUI}=await import('./ui.js');
let ui,route='training',html='',scene;
const render=()=>{html=ui.view(route);ui.mount(route);};
ui=createCritterUI({app:{querySelectorAll:()=>[]},getState:()=>u,save(){},render,open:r=>{route=r;render()},tell:m=>{throw Error(m)},scene:(canvas,pets,opts)=>{scene=opts;return()=>{}}});
const click=(action,data={})=>listeners.click({target:{closest:()=>({disabled:false,dataset:{critterAction:action,...data}})}});
render();assert(html.includes('Keeper XP: win +5'));assert(html.includes('Each completed round grants +1 keeper XP'));
click('train');const v=brainXP(u.player);scene.done();assert.equal(brainXP(u.player),v+1);assert(html.includes('+1 keeper XP'));scene.done();assert.equal(brainXP(u.player),v+1);
console.log('PASS keeper progress and completion reward UI.');
