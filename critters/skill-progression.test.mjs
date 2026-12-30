import assert from 'node:assert/strict';
import * as M from './model.js';
import * as R from './racing2.js';
import {freshCreatureSave,loadCreatureSave} from './save.js';
globalThis.window=globalThis;
const {raceCanvasHeight,raceViewport}=await import('./scene.js');
assert.equal(M.xpForLevel(2),100);assert.equal(M.skillXPRequired(1),100);
assert.equal(R.actionXP(1),5);assert.equal(R.actionXP(50),1000);
for(let lv=1;lv<99;lv++){
 assert(M.xpRequired(lv+1)>M.xpRequired(lv));
 assert(M.xpRequired(lv+1)/R.actionXP(lv+1)>=M.xpRequired(lv)/R.actionXP(lv)-.01);
 assert.equal(M.level({xp:M.xpForLevel(lv)}),lv);
}
assert.equal(raceCanvasHeight(6),1040);
for(const [w,h] of [[360,520],[480,320],[900,400]]){
 const full=raceViewport(720,1040,w,h),half=raceViewport(720,1040,w,h/2);
 assert(Math.abs(half.height-full.height/2)<=1);
 assert(Math.abs(half.scale*half.width-720)<1e-8);
 assert(Math.abs(full.scale*full.width-720)<1e-8);
}
const p=M.founder('runner',()=>.5);p.xp=M.xpForLevel(50);
assert.equal(M.grantSkillXP(p,'focus',100),100);assert.equal(M.skillLevel(p,'focus'),2);
assert.equal(M.grantSkillXP(p,'focus',M.skillXPRequired(2)-1),M.skillXPRequired(2)-1);
assert.equal(M.skillXPProgress(p,'focus'),M.skillXPRequired(2)-1);
assert.equal(M.grantSkillXP(p,'focus',1),1);assert.equal(M.skillLevel(p,'focus'),3);
p.training.focus=48.99;
assert(M.grantSkillXP(p,'focus',1e9)>0);assert.equal(M.skillLevel(p,'focus'),51);assert.equal(M.skillXPProgress(p,'focus'),M.skillXPRequired(51));assert.equal(M.skillProgress(p,'focus'),100);
assert.equal(M.grantSkillXP(p,'focus',100),0);
p.xp=M.xpForLevel(51);assert.equal(M.grantSkillXP(p,'focus',5),5);assert.equal(M.skillLevel(p,'focus'),52);assert.equal(M.skillXPProgress(p,'focus'),5);
p.training.focus=60.25;assert.equal(M.grantSkillXP(p,'focus',100),0);assert.equal(p.training.focus,60.25);
const max=M.founder('runner');max.xp=M.xpForLevel(99);max.training.focus=99;
assert.equal(M.grantSkillXP(max,'focus',M.skillXPRequired(100)-1),M.skillXPRequired(100)-1);
assert.equal(M.skillLevel(max,'focus'),100);assert.equal(M.skillProgress(max,'focus'),99);
assert.equal(M.grantSkillXP(max,'focus',1000000),1);assert.equal(M.skillLevel(max,'focus'),100);assert.equal(M.skillProgress(max,'focus'),100);assert.equal(M.grantSkillXP(max,'focus',1e6),0);
const justReached=M.founder('runner');justReached.training.focus=99;
assert.equal(M.skillProgress(M.normalizeData({pets:[justReached]},Date.now(),100).pets[0],'focus'),0);
delete justReached.skillFillVersion;
assert.equal(M.skillProgress(M.normalizeData({pets:[justReached]},Date.now(),100).pets[0],'focus'),100);
const savedMax=M.normalizeData(JSON.parse(JSON.stringify({pets:[max]})),Date.now(),100).pets[0];
assert.equal(M.skillLevel(savedMax,'focus'),100);assert.equal(M.skillProgress(savedMax,'focus'),100);assert(!M.canTrainSkill(savedMax,'focus',100));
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
