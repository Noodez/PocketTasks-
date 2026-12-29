import assert from 'node:assert/strict';
import * as M from './model.js';
import {freshCreatureSave,loadCreatureSave} from './save.js';
const st=freshCreatureSave(),d=st.critters;st.player.completed=25;
const low=M.addPet(d,M.founder('runner',()=>.5)),over=M.addPet(d,M.founder('swimmer',()=>.5)),near=M.addPet(d,M.founder('jumper',()=>.5));
for(const p of [low,over,near])p.xp=M.xpForLevel(4);
over.training.focus=29.4;near.training.focus=2.96;
assert.equal(M.skillCap(low,6),4);assert(!M.canTrainSkill(over,'focus',6));
assert(M.canTrain(over,6,'focus'));assert(M.canTrainSkill(near,'focus',6));
const session=M.makeTraining(d,[low.id,over.id,near.id],'focus',6,1,()=>.5);
assert(M.completeTraining(st,session));assert(!M.completeTraining(st,session));
assert(low.training.focus>0);assert.equal(over.training.focus,29.4);assert.equal(near.training.focus,3);
assert.equal(session.entries[1].earned.stat,0);assert(session.entries[1].earned.xp>0);
assert(session.entries[2].earned.stat>0);assert.equal(M.skillLevel(near,'focus'),4);
assert.equal(M.skillXPProgress(near,'focus'),0);assert(!M.canTrainSkill(near,'focus',6));
assert.equal(M.train(near,'focus',6).stat,0);assert.equal(near.training.focus,3);
near.xp=M.xpForLevel(5);assert(M.canTrainSkill(near,'focus',6));
assert(M.train(near,'focus',6).stat>0);
const restored=loadCreatureSave(JSON.parse(JSON.stringify(st))).critters.pets.find(p=>p.id===over.id);
assert.equal(restored.training.focus,29.4);assert(!M.canTrainSkill(restored,'focus',6));assert.equal(M.train(restored,'focus',6).stat,0);
restored.xp=M.xpForLevel(30);assert(!M.canTrainSkill(restored,'focus',100));
restored.xp=M.xpForLevel(31);assert(M.canTrainSkill(restored,'focus',100));assert(M.train(restored,'focus',100).stat>0);
// New creatures can still practice for ordinary XP until their next level.
const pup=M.founder('runner');
for(let i=0;i<9;i++){const reward=M.train(pup,'speed',6);assert.equal(reward.xp,10);assert.equal(reward.stat,0);assert.equal(M.skillLevel(pup,'speed'),1);}
const crossing=M.train(pup,'speed',6);assert.equal(M.level(pup),2);assert(crossing.stat>0);
// Creature XP may be capped while a skill below its owner's level can still train.
pup.xp=M.xpCeiling(2);pup.training.speed=.95;assert(M.canTrain(pup,2,'speed'));
const last=M.train(pup,'speed',2);assert.equal(last.xp,0);assert.equal(last.stat,5);assert.equal(pup.training.speed,1);
assert(!M.canTrain(pup,2,'speed'));
for(const k of M.STATS)pup.training[k]=1;assert.throws(()=>M.makeTraining({party:[pup.id],pets:[pup]},[pup.id],'speed',2),/skill cap/);
console.log('PASS own-level skill cap, no banking and no legacy nerf, mixed party payouts, ordinary XP at skill cap, keeper cap, immediate level-up unlock, precise partial cap, and saved overflow preservation.');

