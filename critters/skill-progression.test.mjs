import assert from 'node:assert/strict';
import * as M from './model.js';
import * as R from './racing2.js';
import {freshCreatureSave,loadCreatureSave} from './save.js';
globalThis.window=globalThis;
const {raceCanvasHeight}=await import('./scene.js');
assert.equal(M.xpForLevel(2),100);assert.equal(M.skillXPRequired(1),100);
assert.equal(R.actionXP(1),5);assert.equal(R.actionXP(50),1000);
for(let lv=1;lv<99;lv++){
 assert(M.xpRequired(lv+1)>M.xpRequired(lv));
 assert(M.xpRequired(lv+1)/R.actionXP(lv+1)>=M.xpRequired(lv)/R.actionXP(lv)-.01);
 assert.equal(M.level({xp:M.xpForLevel(lv)}),lv);
}
assert.equal(raceCanvasHeight(6),1040);
const p=M.founder('runner',()=>.5);p.xp=M.xpForLevel(50);
assert.equal(M.grantSkillXP(p,'focus',100),100);assert.equal(M.skillLevel(p,'focus'),2);
assert.equal(M.grantSkillXP(p,'focus',M.skillXPRequired(2)-1),M.skillXPRequired(2)-1);
assert.equal(M.skillXPProgress(p,'focus'),M.skillXPRequired(2)-1);
assert.equal(M.grantSkillXP(p,'focus',1),1);assert.equal(M.skillLevel(p,'focus'),3);
p.training.focus=48.99;
assert(M.grantSkillXP(p,'focus',1e9)>0);assert.equal(M.skillLevel(p,'focus'),50);assert.equal(M.skillXPProgress(p,'focus'),0);
assert.equal(M.grantSkillXP(p,'focus',100),0);
p.training.focus=60.25;assert.equal(M.grantSkillXP(p,'focus',100),0);assert.equal(p.training.focus,60.25);
const legacy=freshCreatureSave();legacy.player.completed=500;
for(const base of [30,100])for(const lv of [1,2,4,50,100])for(const fraction of [0,.5,.999]){
 const old={...M.founder('runner'),xp:base*(lv-1)**2+Math.floor(base*(2*lv-1)*fraction),xpCurveBase:base};delete old.xpCurveVersion;
 old.training.focus=29.25;legacy.critters.pets=[old];legacy.critters.party=[old.id];
 const migrated=loadCreatureSave(legacy),pet=migrated.critters.pets[0];
 assert.equal(M.level(pet),lv);assert.equal(pet.training.focus,29.25);
 if(fraction===0)assert.equal(pet.xp,M.xpForLevel(lv));
 if(fraction===.999)assert(pet.xp>=M.xpForLevel(lv)+Math.floor(M.xpRequired(lv)*.96) && pet.xp<=M.xpCeiling(lv));
 assert.equal(loadCreatureSave(JSON.parse(JSON.stringify(migrated))).critters.pets[0].xp,pet.xp);
}
assert(M.weightedActivityXP(10,50,30,true)>M.weightedActivityXP(10,50,70,true));
console.log('PASS rising creature and skill XP thresholds, 1000 XP actions at level 50, harder leveling, multi-level awards, caps, both legacy curves, exact migration boundaries and idempotence.');
