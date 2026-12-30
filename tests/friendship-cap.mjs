import assert from 'node:assert/strict';
import {freshCreatureSave,loadCreatureSave} from '../critters/save.js';
import {founder,addPet,xpForLevel,skillCap,skillLevel,skillProgress,skillXPRequired,skillRoom,grantSkillXP,canTrainSkill} from '../critters/model.js';
const s=freshCreatureSave(),p=addPet(s.critters,founder('runner'));
for(const lv of [1,5,25,100]){
 p.xp=xpForLevel(lv);p.training.speed=0;
 assert.equal(skillCap(p,Infinity),lv);
 assert(grantSkillXP(p,'speed',Number.MAX_SAFE_INTEGER,Infinity)>0);
 assert.equal(skillLevel(p,'speed'),lv);
 assert.equal(skillProgress(p,'speed'),100);
 assert.equal(skillRoom(p,'speed'),0);
 assert.equal(grantSkillXP(p,'speed',1000000),0);
 if(lv<100){
  p.xp=xpForLevel(lv+1);
  assert.equal(skillCap(p,Infinity),lv+1);
  assert(grantSkillXP(p,'speed',1)>0);
  assert.equal(skillLevel(p,'speed'),lv+1);
 }
}
p.xp=xpForLevel(5);p.training.speed=5.5; // Lv 6 under the previous +1 cap
const prior=p.training.speed;
assert.equal(grantSkillXP(p,'speed',123456),0);
assert.equal(p.training.speed,prior);
const restored=loadCreatureSave(JSON.parse(JSON.stringify(s))).critters.pets[0];
assert.equal(restored.training.speed,prior);
assert(!canTrainSkill(restored,'speed',Infinity));
restored.xp=xpForLevel(6);assert(canTrainSkill(restored,'speed',Infinity));
console.log('Friendship equals skill cap, full current levels, no overflow at Lv 100, legacy XP preserved.');
