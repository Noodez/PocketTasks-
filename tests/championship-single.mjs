import assert from 'node:assert/strict';
import {freshCreatureSave,loadCreatureSave,SAVE_VERSION} from '../critters/save.js';
import {founder,addPet,makeTierRace,completeRace,racePayout,STATS,xpForLevel} from '../critters/model.js';
import {relayPlan} from '../critters/racing2.js';
const rng=()=>.5;
for(const count of [1,2,3])for(const difficulty of [1,2,3]){
 const circuit=relayPlan('meadow',count,42,20,'land',difficulty);
 const championship=relayPlan('meadow',count,42,20,'land',difficulty,2);
 assert.equal(championship.distance,circuit.distance*2);
 assert.equal(championship.legs.length,count);
 for(let i=0;i<count;i++)assert.equal(championship.legs[i].plan.distance,circuit.legs[i].plan.distance*2);
}
// Version 7 is already converted; upgrade its data without resettling rewards.
const old=freshCreatureSave();old.version=7;old.coins=100;
const p=addPet(old.critters,founder('runner'));p.stage='adult';p.stageEnd=0;p.raceQualifications=['1'];
const race=makeTierRace(old.critters,[p.id],'championship1',1,2,1,rng,20);
race.placement=1;race.outcome='win';race.reward.coins=160;old.critters.raceSession=race;
completeRace(old,race);
assert.equal(old.coins,260);
const restored=loadCreatureSave(JSON.parse(JSON.stringify(old)));
assert.equal(restored.version,SAVE_VERSION);assert.equal(restored.coins,260);
assert.equal(restored.critters.tournament,undefined);
assert.equal(restored.critters.pets[0].records.championships,1);
assert.equal(restored.critters.pets[0].records.winHistory.at(-1).tier,'championship1');
assert(restored.critters.pets[0].championshipTitles.includes('1'));
assert(!completeRace(restored,restored.critters.raceSession));
assert.equal(restored.coins,260);
const unconverted=JSON.parse(JSON.stringify(old));unconverted.version=6;unconverted.critters.tournament={id:'old-paid-heat'};
assert.throws(()=>loadCreatureSave(unconverted),e=>e.code==='OLD_CHAMPIONSHIP_SAVE');
console.log('Double-length championships, immediate settlement, converted save preservation, and obsolete heat protection passed.');
