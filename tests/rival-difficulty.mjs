import assert from 'node:assert/strict';
import {freshCreatureSave} from '../critters/save.js';
import {founder,addPet,STATS,xpForLevel,makeTierRace,startTierTournament,tierTournamentHeat,completeRace,skillLevel,level} from '../critters/model.js';
function seeded(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
const state=freshCreatureSave(),d=state.critters;
const a=addPet(d,founder('runner',seeded(50))),b=addPet(d,founder('jumper',seeded(51)));
a.stage=b.stage='adult';a.stageEnd=b.stageEnd=0;
for(const own of [1,2,10,25,50,100]){
 for(const p of [a,b]){p.xp=xpForLevel(own);p.training=Object.fromEntries(STATS.map(k=>[k,Math.floor(own*.6)]));}
 const tiers=['circuit1','circuit2','circuit3'];
 for(const ids of [[a.id],[a.id,b.id]]) {
  const races=tiers.map(t=>makeTierRace(d,ids,t,Infinity,1,1,seeded(42)));
  assert(races.every(r=>r.entries.every(e=>Number.isFinite(e.finishMs))));
  for(let rival=1;rival<3;rival++)for(let leg=0;leg<ids.length;leg++){
   const e=races.map(r=>r.teams[rival].entries[leg]);
   assert(e[0].level<e[1].level&&e[1].level<e[2].level,`Opponent levels not increasing at Lv ${own}: ${e.map(x=>x.level)}`);
   for(const k of STATS){
    const l=e.map(x=>skillLevel(x.p,k));
    assert(l[0]<=l[1]&&l[1]<=l[2],`Skill ${k} not increasing at Lv ${own}: ${l}`);
    for(const x of e)assert(skillLevel(x.p,k)<=Math.min(100,x.level+1),'Rival skill cap exceeded');
   }
  }
 }
}
a.xp=xpForLevel(10);a.raceQualifications=['1','2','3'];
startTierTournament(d,[a.id],'championship3',1);
const x=tierTournamentHeat(d,Infinity,seeded(7));completeRace(state,x);
const y=tierTournamentHeat(d,Infinity,seeded(8));
for(let i=1;i<3;i++){
 const p=x.teams[i].entries[0].p,q=y.teams[i].entries[0].p;
 assert.deepEqual(q.potential,p.potential,'Championship genetics drifted');
 assert.deepEqual(q.training,p.training,'Championship training drifted');
 assert.equal(level(q),level(p),'Championship friendship drifted');
}
console.log('Six levels, solo and relay difficulty, skill caps, and stable championship rivals passed.');
