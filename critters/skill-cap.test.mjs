import assert from 'node:assert/strict';
import * as M from './model.js';
import {freshCreatureSave,loadCreatureSave} from './save.js';
const st=freshCreatureSave(),d=st.critters;st.player.completed=25;
const low=M.addPet(d,M.founder('runner',()=>.5)),over=M.addPet(d,M.founder('swimmer',()=>.5)),near=M.addPet(d,M.founder('jumper',()=>.5));
for(const p of [low,over,near])p.xp=M.xpForLevel(4);
over.training.focus=29.4;near.training.focus=4.999;
assert.equal(M.skillCap(low,6),5);assert(!M.canTrainSkill(over,'focus',6));
assert(M.canTrain(over,6,'focus'));assert(M.canTrainSkill(near,'focus',6));
const session=M.makeTraining(d,[low.id,over.id,near.id],'focus',6,1,()=>.5);
assert(M.completeTraining(st,session));assert(!M.completeTraining(st,session));
assert(low.training.focus>0);assert.equal(over.training.focus,29.4);assert.equal(M.skillLevel(near,'focus'),5);assert.equal(M.skillProgress(near,'focus'),100);
assert.equal(session.entries[1].earned.stat,0);assert(session.entries[1].earned.xp>0);
assert(session.entries[2].earned.stat>0);assert.equal(M.skillLevel(near,'focus'),5);
assert.equal(M.skillXPProgress(near,'focus'),M.skillXPRequired(5));assert(!M.canTrainSkill(near,'focus',6));
assert.equal(M.train(near,'focus',6).stat,0);assert.equal(M.skillLevel(near,'focus'),5);assert.equal(M.skillProgress(near,'focus'),100);
near.xp=M.xpForLevel(5);assert(M.canTrainSkill(near,'focus',6));
assert(M.train(near,'focus',6).stat>0);
const restored=loadCreatureSave(JSON.parse(JSON.stringify(st))).critters.pets.find(p=>p.id===over.id);
assert.equal(restored.training.focus,29.4);assert(!M.canTrainSkill(restored,'focus',6));assert.equal(M.train(restored,'focus',6).stat,0);
restored.xp=M.xpForLevel(28);assert(!M.canTrainSkill(restored,'focus',100));
restored.xp=M.xpForLevel(29);assert(M.canTrainSkill(restored,'focus',100));assert(M.train(restored,'focus',100).stat>0);
// New creatures can train a skill immediately, even at friendship level 1.
const pup=M.founder('runner');
for(let i=0;i<9;i++){const reward=M.train(pup,'speed',6);assert.equal(reward.xp,10);assert(reward.stat>0);assert.equal(M.skillLevel(pup,'speed'),1);}
const crossing=M.train(pup,'speed',6);assert.equal(M.level(pup),2);assert(crossing.stat>0);
// Fill the entire cap, not the next level, even with large XP rewards.
pup.xp=M.xpCeiling(2);pup.training.speed=2;assert(M.canTrain(pup,2,'speed'));
const cost=M.skillXPRequired(3);
assert.equal(M.grantSkillXP(pup,'speed',cost-1,2),cost-1);
assert.equal(M.skillXPProgress(pup,'speed'),cost-1);
assert.equal(M.grantSkillXP(pup,'speed',10000,2),1);
assert.equal(M.skillLevel(pup,'speed'),3);assert.equal(M.skillProgress(pup,'speed'),100);
assert.equal(M.grantSkillXP(pup,'speed',10000,2),0);
assert(!M.canTrain(pup,2,'speed'));
for(const k of M.STATS)M.grantSkillXP(pup,k,1e9,2);
assert.throws(()=>M.makeTraining({party:[pup.id],pets:[pup]},[pup.id],'speed',2),/skill cap/);
console.log('PASS one-above-friendship cap, full capped XP, no banking or legacy nerf, immediate level-up unlock, mixed party payouts, and keeper cap.');
