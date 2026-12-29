import assert from 'node:assert/strict';
import * as M from './model.js';
globalThis.window=globalThis; const {raceCanvasHeight}=await import('./scene.js');
const p=M.founder('runner',()=>.5);
p.xp=M.xpForLevel(100);p.training.focus=3;
for(let i=0;i<26;i++) M.train(p,'focus',Infinity,10);
assert.equal(M.skillLevel(p,'focus'),6);
assert.equal(M.skillProgress(p,'focus'),60);
assert.equal(p.xp,M.xpForLevel(100)+260);
const old=M.normalizeData({pets:[{...p,training:{...p.training,focus:29}}]}).pets[0];
assert.equal(M.skillLevel(old,'focus'),30);
assert.equal(M.train(old,'focus').stat,.06);
assert.equal(M.skillLevel(old,'focus'),30);
assert.equal(M.skillProgress(old,'focus'),6);
assert.equal(M.skillProgress(M.normalizeData({pets:[old]}).pets[0],'focus'),6);
for(const [lv,gain] of [[1,.10],[10,.08],[25,.06],[50,.04],[75,.02],[100,0]]){
 p.training.focus=lv-1;
 assert.equal(M.train(p,'focus').stat,gain);
}
p.training.focus=98.98;
assert.equal(M.train(p,'focus').stat,.02);
assert.equal(M.skillLevel(p,'focus'),100);
assert.equal(M.skillProgress(p,'focus'),100);
assert.equal(M.train(p,'focus').stat,0);
assert.equal(M.weightedActivityXP(10,1,1,true),10);
assert.equal(M.weightedActivityXP(10,4,4,true),12);
assert.equal(M.weightedActivityXP(30,50,50),251);
assert(M.weightedActivityXP(10,50,30,true)>M.weightedActivityXP(10,50,70,true));
assert.equal(raceCanvasHeight(6),860);
console.log('PASS fractional skill progress, 26 rounds Lv 4 → Lv 6, saved Lv 30 preserved, slower high levels, cap, XP reweighting and six-lane dimensions.');

const q=M.founder('runner',()=>.5);q.xp=M.xpForLevel(2);
for(let i=1;i<=9;i++) {M.train(q,'focus');assert.equal(M.skillLevel(q,'focus'),1);assert.equal(M.level(q),2);assert.equal(M.skillXPProgress(q,'focus'),i*10);}
M.train(q,'focus');assert.equal(M.level(q),2);assert.equal(M.skillLevel(q,'focus'),2);assert.equal(M.skillXPProgress(q,'focus'),0);
assert.equal(M.xpForLevel(2),100);assert.equal(M.xpForLevel(3),400);assert.equal(M.xpForLevel(4),900);
assert.equal(M.xpForLevel(50),240100);assert.equal(M.xpForLevel(100),980100);
assert.equal(M.xpCeiling(1),99);assert.equal(M.xpCeiling(4),1599);
const {freshCreatureSave,loadCreatureSave}=await import('./save.js');
const legacy=freshCreatureSave();legacy.player.completed=15;
for(const [xp,newXP,lv] of [[0,0,1],[29,99,1],[30,100,2],[119,399,2],[270,900,4],[333,1110,4],[479,1599,4],[480,1600,5],[294030,980100,100]]){
 const old={...M.founder('runner'),xp,training:{...q.training,focus:29}};delete old.xpCurveBase;
 legacy.critters.pets=[old];legacy.critters.party=[old.id];
 const migrated=loadCreatureSave(legacy),pet=migrated.critters.pets[0];
 assert.equal(pet.xp,newXP);assert.equal(pet.xpCurveBase,100);assert.equal(M.level(pet),lv);
 assert.equal(M.skillLevel(pet,'focus'),30);assert.equal(migrated.player.completed,15);
 assert.equal(loadCreatureSave(JSON.parse(JSON.stringify(migrated))).critters.pets[0].xp,newXP);
}
console.log('PASS 100 XP initial creature and skill level, unchanged quadratic curve and relative skill rate, exact boundaries, old cap preservation, old progression and idempotent save conversion.');
