// Run with Node.js 22+ from the repository root: node tests/pocket-stable-smoke.mjs
// All state is synthetic; this never uses a player’s real save.
import assert from 'node:assert/strict';
import * as M from '../critters/model.js';
import {freshCreatureSave,loadCreatureSave} from '../critters/save.js';
import {completeBrainTask} from '../critters/player.js';
import {terrainAt} from '../critters/racing2.js';
import {raceArenaHeight} from '../critters/race-layout.js';
import {newAutoRun,scoreAutoRace,scheduleAutoRace} from '../critters/auto-race.js';
const results=[];let seed=123456789;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);const json=x=>JSON.parse(JSON.stringify(x));
const s=freshCreatureSave();s.coins=500;s.treats=12;s.player.completed=100;
for(let i=0;i<6;i++){const p=M.founder(M.TRAITS[i%5],rng);p.name='Test '+i;p.xp=M.xpForLevel(8+i);M.addPet(s.critters,p);}const d=s.critters,ids=d.party;
for(const [n,price] of [[1,1],[10,8],[25,20]]){const old=s.coins,stock=s.treats;M.buyTreatPack(s,n);assert.equal(s.coins,old-price);assert.equal(s.treats,stock+n);}assert.throws(()=>M.buyTreatPack({coins:19,treats:3},25));results.push('Treat packs and insufficient funds');
let p0=d.pets[0],p1=d.pets[1];p0.traits=['runner','flier'];p1.traits=['jumper','swimmer'];const pool=M.previewOffspring(p0,p1,10,rng);const traits=pool.map(p=>p.traits);const body=pool.map(p=>p.anatomy);const before=s.coins;
const reroll=M.rerollPreviewGenes(s,p0,p1,pool,10,[pool[0].id,pool[1].id],rng);assert.equal(s.coins,before-4);assert.deepEqual(reroll[0],pool[0]);assert.deepEqual(reroll.map(p=>p.traits),traits);assert.deepEqual(reroll.map(p=>p.anatomy),body);
const looks=M.rerollPreviewLooks(p0,p1,10,reroll,rng);assert.deepEqual(looks.map(p=>p.potential),reroll.map(p=>p.potential));const egg=M.buyCustomPup(s,p0,p1,looks[0],Date.now(),{statDonor:looks[1],pool:looks});assert.equal(s.coins,before-104);assert.deepEqual(egg.child.potential,looks[1].potential);assert.deepEqual(egg.child.traits,looks[0].traits);assert.throws(()=>M.buyCustomPup(s,p0,p1,looks[0]));results.push('Breeding holds, free looks, paid reroll, purchase and duplicate guard');
d.breedingPreview={parents:[p0.id,p1.id],count:10,previews:looks,heldIds:[looks[1].id],key:'audit',enabled:true};
let loaded=loadCreatureSave(json(s));assert.equal(loaded.coins,s.coins);assert.equal(loaded.treats,s.treats);assert.equal(loaded.critters.eggs.length,1);assert.deepEqual(loaded.critters.breedingPreview.heldIds,[looks[1].id]);assert.deepEqual(loaded.critters.pets.map(p=>p.xp),d.pets.map(p=>p.xp));results.push('Save roundtrip (wallet, XP, egg, held genetics)');
const now=Date.now(),child=M.hatch(d,egg.id,egg.readyAt);assert.equal(child.stage,'baby');assert.ok(!d.party.includes(child.id));assert.throws(()=>M.setPartyMember(d,child,true));const timer=child.stageEnd;M.feed(d,child,egg.readyAt+100,20);assert.ok(child.stageEnd<timer);for(let i=1;i<4;i++)M.feed(d,child,egg.readyAt+100,20);assert.throws(()=>M.feed(d,child,egg.readyAt+100,20));results.push('Hatching, growth, party restrictions and fullness cap');
for(const n of [1,2,3])for(const tier of ['practice','circuit1','circuit2','circuit3']){const r=M.makeTierRace(d,ids.slice(0,n),tier,99,1,1,rng);assert.equal(r.entries.length,n*3);assert.equal(r.level,Math.round(d.pets.slice(0,n).reduce((a,p)=>a+M.level(p),0)/n));assert.ok(Number.isFinite(r.duration)&&r.duration>0);assert.ok(r.teams.every(t=>Number.isFinite(t.finishMs)&&t.finishMs>0));assert.ok(r.plan.legs.every(l=>l.plan.sections>0));for(let i=0;i<r.plan.sections;i++)assert.ok(M.HABITATS[terrainAt(r.plan,i)]);}
const r=M.makeTierRace(d,ids.slice(0,3),'circuit1',99,1,1,rng);d.raceSession=r;loaded=loadCreatureSave(json(s));assert.equal(loaded.critters.raceSession.duration,r.duration);assert.equal(loaded.critters.raceSession.reward.coins,r.reward.coins);const old=loaded.coins;const restored=loaded.critters.raceSession;assert.equal(M.completeRace(loaded,restored),true);assert.equal(loaded.coins,old+r.reward.coins);assert.equal(M.completeRace(loaded,restored),false);assert.equal(loaded.coins,old+r.reward.coins);results.push('12 solo/relay course combinations, friendship difficulty, save/resume and one-time payout');
for(const n of [1,2,3,4,5,6])for(const round of [1,15,60]){const t=M.makeTraining(d,ids.slice(0,n),M.TRAIN_ALL,99,round,rng);assert.equal(t.entries.length,n);assert.ok(t.duration>0&&Number.isFinite(t.duration));assert.ok(t.plan.terrainPattern.length>0);}const t=M.makeTraining(d,ids,'speed',99,1,rng),xp=s.player.trainingXP,c=s.coins;assert.equal(M.completeTraining(s,t),true);assert.equal(s.player.trainingXP,xp+1);assert.equal(M.completeTraining(s,t),false);assert.equal(s.player.trainingXP,xp+1);assert.equal(s.coins,c);results.push('18 party training configurations, one keeper XP per round, no duplicate rewards');
const ar={...r,finished:true,autoRun:newAutoRun(),entryFee:10,reward:{coins:5}};assert.equal(scoreAutoRace(ar),true);assert.equal(scoreAutoRace(ar),false);assert.equal(scheduleAutoRace(ar,{valid:true,fee:10},5),false);assert.equal(ar.autoRun.enabled,false);results.push('Auto-race insufficient-wallet stop and one-time summary');
for(let n=1;n<=4;n++){
 const a=M.TRAITS.slice(0,n),b=M.TRAITS.slice(1,n+1),odds=M.breedingTraitOdds(a,b,10);
 assert.equal(odds.base,n);assert.equal(odds.extra,n+1);assert.equal(odds.perPup,.05);assert.ok(Math.abs(odds.batchChance-.4012630607616213)<1e-12);
 let extra=0;for(let i=0;i<20000;i++){const traits=M.inheritTraits(a,b,rng);assert.equal(traits.length,new Set(traits).size);assert.ok(traits.every(t=>a.includes(t)||b.includes(t)));assert.ok(traits.length===n||traits.length===n+1);extra+=Number(traits.length===n+1);}
 assert.ok(Math.abs(extra/20000-.05)<.008);
}
assert.equal(M.breedingTraitOdds(['runner'],['runner'],10).perPup,0);
assert.equal(M.breedingTraitOdds(['runner'],M.TRAITS,5).base,1);
results.push('80,000 seeded inheritance rolls and displayed batch odds');
let geometry=0;
for(const [width,cardHeight,wide] of [[320,540,false],[360,640,false],[430,800,false],[1000,740,true]])for(const units of [1,2,3,4,5,6])for(const mode of ['fit','focus','full']){
 const chromeHeight=wide?160:180,footerHeight=80,gap=8;
 const height=raceArenaHeight({cardHeight,width,chromeHeight,footerHeight,gap,units,mode,wide});
 assert.ok(height>1);assert.ok(height+chromeHeight+footerHeight<=cardHeight);geometry++;
}
results.push(geometry+' race arena sizing combinations (math only)');
let count=[0,0,0];const start=freshCreatureSave(),baby=M.founder('runner',rng);M.addPet(start.critters,baby);for(let i=0;i<200;i++){const r=M.makeTierRace(start.critters,[baby.id],'circuit1',1,1,1,rng);count[r.placement-1]++;}results.push('New runner Circuit I sample (200): '+count.join(' / ')+' places');
console.log(JSON.stringify({passed:results},null,2));
