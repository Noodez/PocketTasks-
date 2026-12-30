import assert from 'node:assert/strict';
import * as M from './model.js';
import * as R from './racing2.js';
import {freshCreatureSave,loadCreatureSave} from './save.js';

const state=freshCreatureSave(),d=state.critters;
state.player.completed=600;
const runner=M.addPet(d,M.founder('runner',()=>.5)),flier=M.addPet(d,M.founder('flier',()=>.5)),swimmer=M.addPet(d,M.founder('swimmer',()=>.5));
const now=100*M.HOUR;
for(const p of [runner,flier,swimmer])p.xp=M.xpForLevel(10);
assert.equal(M.friendshipLevel(runner),10);
assert.equal(M.skillCap(runner),11);
const before=runner.xp;for(let i=0;i<4;i++)assert.equal(M.feed(d,runner,now),5);
assert.equal(runner.xp,before+20);assert.equal(M.fullness(runner,now),4);
assert.throws(()=>M.feed(d,runner,now+1),/full/);
assert.equal(M.nextFeedAt(runner),now+M.FEED_INTERVAL);
assert.equal(M.fullness(runner,now+M.FEED_INTERVAL),3);
assert.equal(M.feed(d,runner,now+M.FEED_INTERVAL),5);
assert.equal(M.fullness(runner,now+M.FEED_INTERVAL),4);
assert.equal(M.fullness(runner,now+5*M.FEED_INTERVAL),0);
const trained=structuredClone(runner.training);
let bondXP=0;for(const k of Object.keys(M.BONDING_ACTIVITIES)){const expected=M.bondingXP(runner,k);const earned=M.bond(d,runner,k,now);assert.equal(earned,expected);bondXP+=earned;assert.throws(()=>M.bond(d,runner,k,now+1),/not ready/);}
assert(bondXP>50);assert.deepEqual(runner.training,trained);
assert.equal(M.bond(d,flier,'pet',now),M.bondingXP(flier,'pet'));
assert.equal(M.bondingXP(M.founder('runner'),'pet'),5);
const reloaded=loadCreatureSave(JSON.parse(JSON.stringify(state))).critters.pets.find(p=>p.id===runner.id);
assert.equal(reloaded.xp,runner.xp);assert.equal(reloaded.fedUntil,runner.fedUntil);assert.deepEqual(reloaded.bonding,runner.bonding);
const legacy=structuredClone(runner);delete legacy.potential.recovery;delete legacy.training.recovery;delete legacy.fedUntil;delete legacy.bonding;
legacy.potential.endurance=M.GENE_CAP;
const migrated=M.normalizeData({pets:[legacy]},now,100).pets[0];
assert.equal(migrated.potential.recovery,M.GENE_CAP);assert.equal(migrated.training.recovery,0);assert.equal(migrated.xp,legacy.xp);
const perfect=structuredClone(legacy);for(const k of Object.keys(perfect.potential))perfect.potential[k]=M.GENE_CAP;
assert.deepEqual(M.bloodline(M.normalizeData({pets:[perfect]},now,100).pets[0]),['runner']);
const child=M.childOf(runner,flier,()=>.5,{mutate:false});assert(Number.isFinite(child.potential.recovery));assert.equal(child.training.recovery,0);
console.log('PASS friendship level, independent skill cap, four-snack fullness, offline digestion, bonding XP and cooldowns, save migration, inherited Recovery and old perfect pure lines.');

const plan=(habitat,sections=30)=>({seed:41,habitat,fixedTerrain:true,sections,distance:R.SECTION*sections,obstacles:0,raceLevel:10});
const weak={...M.stats(runner),endurance:25,recovery:25},strong={...weak,endurance:150,recovery:150};
assert.equal(R.restartThreshold(weak),.75);assert.equal(R.restartThreshold(strong),.5);assert(R.recoveryRate(strong)>R.recoveryRate(weak));
const land=R.buildTimeline(runner,weak,plan('meadow'),1,0,undefined,10);
assert(land.parts.some(p=>p.kind==='recovering'&&p.staminaTo>p.staminaFrom));
assert(land.parts.filter(p=>p.kind==='recovering').some(p=>Math.abs(p.staminaTo-.75)<1e-7));
const sea=R.buildTimeline(swimmer,{...M.stats(swimmer),endurance:25},plan('lake'),1,0,undefined,10);
assert(sea.parts.some(p=>p.kind==='slow-swim'&&p.staminaTo===0&&p.to>p.from));
assert(sea.parts.every(p=>p.mode==='swim'&&p.staminaFrom>=p.staminaTo));
const wings={...M.stats(flier),fly:155,endurance:25,recovery:50},air=R.buildTimeline(flier,wings,plan('sky'),1,0,undefined,10);
assert(air.parts.some(p=>p.mode==='fly'&&p.to>p.from));
assert(air.parts.some(p=>p.kind==='landing'));assert(air.parts.some(p=>p.mode==='walk'&&p.staminaTo>p.staminaFrom));
const distracted=R.buildTimeline(flier,wings,plan('sky',5),.55,0,undefined,10);
for(const timeline of [land,sea,air,distracted]){
 assert(timeline.parts.every(p=>p.staminaTo>=0&&p.staminaTo<=1));
 assert(timeline.parts.every(p=>p.staminaTo<=p.staminaFrom||p.mode==='walk'&&p.to>p.from));
 assert(timeline.parts.filter(p=>p.mode==='fly'&&p.to>p.from).every(p=>p.staminaTo>=.25-1e-8&&!p.recovering));
 assert(timeline.parts.every((p,i,a)=>!i||p.from===a[i-1].to));
}
const drill=R.buildTimeline(runner,weak,plan('meadow',2),1,0,'recovery',10);
assert(R.activityCounts(drill).recovery>0);
console.log('PASS 25% stamina cutoff, 50–75% Endurance restart, walking-only Recovery, zero-stamina sea completion, landing, recovery drill and continuous travel.');

for(const p of [runner,flier])for(const k of M.STATS)p.training[k]=4;
runner.training.jump=flier.training.jump=.25;flier.training.fly=1;
assert.equal(M.lowestTrainingSkill([runner,flier],10),'jump');
const first=M.makeTraining(d,[runner.id,flier.id],M.TRAIN_ALL,10,1,()=>.5);
assert.equal(first.skill,'jump');assert.equal(first.trainingMode,M.TRAIN_ALL);
runner.training.jump=flier.training.jump=4;assert.equal(M.lowestTrainingSkill([runner,flier],10),'fly');
const next=M.makeTraining(d,[runner.id,flier.id],M.TRAIN_ALL,10,2,()=>.5);
assert.equal(next.skill,'fly');assert(next.entries[1].timeline.parts.some(p=>p.mode==='fly'));
assert(!next.entries[0].timeline.parts.some(p=>p.mode==='fly'));
M.saveTrainingPreferences(d,'all',{skill:M.TRAIN_ALL,auto:true});assert.equal(M.trainingPreferences(d,'all').skill,M.TRAIN_ALL);
for(const p of [runner,flier])for(const k of M.STATS)M.grantSkillXP(p,k,1e9,10);
assert.equal(M.lowestTrainingSkill([runner,flier],10),null);
const capped=M.makeTraining(d,[runner.id,flier.id],M.TRAIN_ALL,10,3,()=>.5);
assert.equal(capped.skill,'speed');assert.equal(capped.trainingMode,M.TRAIN_ALL);
console.log('PASS adaptive Train All lowest fractional average, mixed-party flight, capped skills skipped, persisted mode and friendship-only fallback.');

// Cosmetic anatomy and natural coat additions do not invent functional traits.
import {normalizeAnatomy,defaultAnatomy,childAnatomy,TAIL_DETAILS} from './genetics.js';
const base=M.founder('runner',()=>.5),cosmetic=structuredClone(base);
cosmetic.anatomy={...defaultAnatomy(['runner']),back:'ornamental',details:['plumetail','bobtail','softpaws']};
assert.deepEqual(normalizeAnatomy(cosmetic).details,['plumetail','softpaws']);
assert.deepEqual(M.activeTraits(cosmetic),['runner']);
assert.equal(M.stats(cosmetic).fly,0);
assert.equal(M.stats(cosmetic).recovery,M.stats(base).recovery+1);
cosmetic.anatomy.details=['longtail'];
assert.equal(M.stats(cosmetic).climb,M.stats(base).climb+1);
const other=M.founder('runner',()=>.5);other.anatomy.details=['bobtail'];
const result=childAnatomy(cosmetic,other,['runner'],()=>.1);
assert(result.details.filter(k=>TAIL_DETAILS.includes(k)).length<=1);
assert.equal(result.back,'ornamental');
const noExtras=childAnatomy(base,base,['runner'],()=>.5);
assert(!noExtras.details.some(k=>TAIL_DETAILS.includes(k)||k==='softpaws'));
for(const mark of M.MARKINGS){
 const p={...base,marking:mark};assert.equal(M.normalizeData({pets:[p]}).pets[0].marking,mark);assert(M.MARKING_LABELS[mark]);
}
console.log('PASS 35 persisted coat types, exclusive compatible tail decorations, inherited ornamental wings, no invented flight, independently inherited minor stat bonuses.');

{
 const save=freshCreatureSave();save.player.completed=600;
 const d=save.critters,a=M.addPet(d,M.founder('runner')),b=M.addPet(d,M.founder('jumper'));
 M.setTrainingRound(d,'all',7);
 const round=M.makeTraining(d,[a.id,b.id],'speed',10,M.trainingRound(d,'all'),()=>.5);
 round.trainingKey='all';
 assert.equal(M.trainingRound(d,'all'),7); // no payout before completion
 assert(M.completeTraining(save,round));assert(!M.completeTraining(save,round));
 assert.equal(M.trainingRound(d,'all'),8);
 assert.equal(M.trainingRound(d,a.id),1);
 const restored=loadCreatureSave(JSON.parse(JSON.stringify(save))).critters;
 assert.equal(M.trainingRound(restored,'all'),8);assert.equal(M.trainingRound(restored,a.id),1);
 const changed=M.makeTraining(restored,[a.id,b.id],'jump',10,M.trainingRound(restored,'all'),()=>.5);
 assert.equal(changed.round,8);assert.equal(changed.skill,'jump');
 delete restored.trainingRounds;
 const legacy=M.normalizeData(restored,Date.now(),10);
 assert.equal(M.trainingRound(legacy,'all'),8);
 M.setTrainingRound(legacy,'all',1);
 assert.equal(M.trainingRound(M.normalizeData(legacy,Date.now(),10),'all'),1);
}
console.log('PASS saved independent individual/party round counters, skill switches, one-time completion increments, migration and manual reset.');
