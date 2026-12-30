import assert from 'node:assert/strict';
import * as M from './model.js';
import * as G from './genetics.js';
import * as R from './racing2.js';
import {freshCreatureSave,loadCreatureSave} from './save.js';
// Geometry, compounding, deterministic fairness.
assert.equal(Object.keys(M.HABITATS).length,15);
assert(Object.values(G.HOME_FAMILIES).every(a=>a.length===3));
for(const [n,rate] of [[1,.05],[15,.05],[16,.04],[31,.03],[46,.02],[61,.01],[100,.01]])assert(Math.abs(R.roundRate(n)-rate)<1e-9);
assert.equal(R.trainingDistance(1),640);
assert(Math.abs(R.trainingDistance(15)/640-1.9799315994)<.00001);
assert(Math.abs(R.trainingDistance(100)/640-11.1318)<.0001);
for(const n of [1,15,16,30,31,46,61,100]){const k=R.trainingObstacleCount(n,42),tier=2**Math.floor((n-1)/15);assert(k===tier||k===2*tier);}
const p1=R.coursePlan('lake',{rng:()=>.5}),types=Array.from({length:p1.sections},(_,i)=>R.terrainAt(p1,i));
assert.equal(new Set(types).size,types.length);
assert.deepEqual(R.visibleObstacles(p1,0,p1.distance),R.visibleObstacles(p1,0,p1.distance));
const state=freshCreatureSave(),d=state.critters;state.player.completed=100;state.coins=1000;
const runner=M.addPet(d,M.founder('runner')),swimmer=M.addPet(d,M.founder('swimmer')),flyer=M.addPet(d,M.founder('flier'));
const hybrid={...M.founder('flier'),traits:['flier','swimmer'],anatomy:G.defaultAnatomy(['flier','swimmer'])};
assert.equal(R.chooseMode(runner,M.stats(runner),'sky',320).mode,'run');
assert.equal(R.chooseMode(swimmer,M.stats(swimmer),'lake',320).mode,'swim');
assert.equal(R.chooseMode(flyer,M.stats(flyer),'lake',320).mode,'fly');
assert.equal(R.chooseMode(hybrid,{...M.stats(hybrid),fly:25,swim:145},'lake',320).mode,'swim');
assert.equal(R.chooseMode(hybrid,{...M.stats(hybrid),fly:145,swim:25},'lake',320).mode,'fly');
const training=M.makeTraining(d,[runner.id,swimmer.id,flyer.id],'focus',20,31,()=>.4);
assert.equal(training.reward.xp,12);assert.equal(training.plan.obstacles, R.trainingObstacleCount(31,training.plan.seed));
for(const e of training.entries){
 assert(e.timeline.parts.length>1);assert(e.timeline.parts.every((part,i)=>part.to>=part.from&&part.end>=part.start&&(i===0||part.start>=e.timeline.parts[i-1].end)));
 assert.equal(Math.round(R.sampleTimeline(e,e.finishMs+1000).distance),Math.round(training.plan.distance));
}
assert(M.completeTraining(state,training));assert(!M.completeTraining(state,training));assert.equal(runner.xp,training.entries[0].xpReward);
assert.equal(M.skillLevel(runner,'focus'),1);assert.equal(M.skillProgress(runner,'focus'),0);
runner.training.focus=99;assert.equal(M.skillLevel(runner,'focus'),100);
const all={...M.founder('runner'),traits:G.SPECIALTIES,anatomy:G.defaultAnatomy(G.SPECIALTIES),potential:Object.fromEntries(M.STATS.map(k=>[k,120]))};
assert(!M.ultimate(all));all.perfectLine=[...G.SPECIALTIES];assert(M.ultimate(all));all.anatomy.back='downforce';assert(!M.ultimate(all));assert.equal(M.stats(all).fly,0);
const perfect=t=>({...M.founder(t),potential:Object.fromEntries(M.STATS.map(k=>[k,120]))});
const pair=(traits)=>({...perfect(traits[0]),traits,anatomy:G.defaultAnatomy(traits)});
const a=perfect('runner'), b=perfect('jumper'), c=perfect('climber'), e=perfect('swimmer'), f=perfect('flier');
const cross=(traits,left,right)=>{const p=pair(traits);p.perfectLine=G.inheritPerfectLine(p,left,right,M.STATS);return p;};
const ab=cross(['runner','jumper'],a,b),abc=cross(['runner','jumper','climber'],ab,c),abce=cross(['runner','jumper','climber','swimmer'],abc,e);
const five=cross(G.SPECIALTIES,abce,f);assert(M.ultimate(five));assert(!M.ultimate(cross(G.SPECIALTIES,pair(abce.traits),f)));
assert(M.ultimate(M.normalizeData({pets:[five]}).pets[0]));abce.potential.focus=119;assert(!M.ultimate(cross(G.SPECIALTIES,abce,f)));
const old=structuredClone(runner);delete old.anatomy;delete old.homelands;old.potential.focus=130;
const migrated=M.normalizeData({pets:[old]});assert(M.perfectGene(migrated.pets[0],'focus'));assert.equal(migrated.pets[0].potential.focus,120);assert.equal(migrated.pets[0].training.focus,99);
assert.equal(G.normalizeGene(110,110,120,110),120);assert.equal(G.normalizeGene(110,120,120,110),110);assert.equal(G.normalizeGene(109,110,120,110),109);
const one={...runner,homelands:['meadow']},two={...swimmer,homelands:['lake','river']};
assert.equal(G.childHomes(one,two,()=>.2).length,1);assert.equal(G.childHomes(one,two,()=>0).length,2);
assert.equal(G.childHomes(two,two,()=>0).length,3);
assert.equal(G.childHomes({...one,homelands:G.HOME_IDS},{...two,homelands:G.HOME_IDS},()=>0).length,15);
assert.equal(G.homelandEffect(one,'meadow','runner').glow,1.25);
assert.equal(G.homelandEffect(one,'dunes','runner').glow,1);
const start=JSON.stringify(d),previews=M.previewOffspring(runner,swimmer,10);assert.equal(previews.length,10);assert.equal(JSON.stringify(d),start);
const quote=M.breedingQuote(runner,swimmer,5);const litter=M.commissionLitter(state,runner,swimmer,5,()=>.4);assert.equal(litter.children.length,5);assert.equal(state.coins,1000-quote.commission);
assert(!litter.children.some(x=>previews.some(y=>x.id===y.id)));
assert.equal(M.buyBack(state,[litter.children[0].id,litter.children[1].id],0),2);
assert.equal(state.coins,1000-quote.commission-2*quote.buyback);assert.equal(d.eggs.length,2);assert(d.eggs.every(e=>e.readyAt===M.EGG_TIME));
assert.equal(d.breeder.children.length,3);
const again=loadCreatureSave(JSON.parse(JSON.stringify(state)));assert.equal(again.critters.breeder.children.length,3);
assert.equal(M.closeLitter(again.critters,()=>0),3);assert.equal(again.critters.npcPool.length,3);assert.equal(again.critters.pets.length,3);
console.log('PASS 15 terrain variants, generation/round growth, shared timelines, dynamic flight/swim, functional genetics, independent skill cap, prior genetic cap migration, rare homeland count, preview immutability, independent paid litter, buyback, NPC retention.');

// UI handler integration, no real player data.
const listeners={};globalThis.window=globalThis;globalThis.location={hash:'#breed'};
globalThis.document={addEventListener:(type,fn)=>listeners[type]=fn,getElementById:()=>null,querySelectorAll:()=>[],hidden:false};
const {createCritterUI}=await import('./ui.js');
let html='',route='breed',ui,scene;
const render=()=>html=ui.view(route);
ui=createCritterUI({app:{querySelectorAll:()=>[]},getState:()=>again,save:()=>{},render,open:r=>{route=r;render()},tell:m=>{throw Error(m)},scene:(c,p,o)=>{scene=o;return()=>{}}});
const click=(action,data={})=>listeners.click({target:{closest:()=>({disabled:false,dataset:{critterAction:action,...data}})}});
const change=(field,value,checked=false)=>listeners.change({target:{dataset:{critterField:field},value,checked}});
render();assert(html.includes('Complete trait catalog'));assert(html.includes('0 in gene pool'));assert(html.includes('Hybrids preview'));
change('preview-mode','on',true);change('preview-count','10');assert(html.includes('preview-nursery'));assert(html.includes('Possible 10'));
const coins=again.coins;click('preview-roll');assert.equal(again.coins,coins);
change('preview-mode','off',false);assert(!html.includes('id="preview-nursery"'));assert(html.includes('Breeder service'));
route='gene-lab';render();assert(html.includes('Genetics lab'));assert(html.includes('/ 120'));
route='critter';html=ui.view('critter',again.critters.pets[0].id);assert(!html.includes('Gene '));assert(html.includes('Lv 100'));
route='training';render();change('train-creature','all');click('train');assert(html.includes('race-minimap'));assert(html.includes('1× speed'));assert.equal((html.match(/data-race-marker=/g)||[]).length,3);
click('full-stats');assert.equal((html.match(/class="trainee-stats"/g)||[]).length,3);
console.log('PASS breeding catalog/preview toggle, genetics lab, private normal stats, minimap and full-stat display UI handlers.');

// Course demand is a real movement/obstacle challenge, not just more distance.
const athlete=M.founder('runner',()=>.5),power=M.stats(athlete);
const basePlan={...R.coursePlan('meadow',{raceLevel:1,rng:()=>.5}),distance:640,sections:2,obstacles:2};
const medium={...basePlan,raceLevel:20},hard={...basePlan,raceLevel:60};
const easyRun=R.buildTimeline(athlete,power,basePlan,1,0,undefined,4);
const harderRun=R.buildTimeline(athlete,power,medium,1,0,undefined,4);
const hardestRun=R.buildTimeline(athlete,power,hard,1,0,undefined,4);
assert.equal(easyRun.difficultyPace,1);
assert(hardestRun.difficultyPace<harderRun.difficultyPace&&harderRun.difficultyPace<1);
assert(hardestRun.duration>harderRun.duration&&harderRun.duration>easyRun.duration);
const strong={...power,speed:140,jump:140,climb:140,swim:140,endurance:140,acceleration:140};
const levelMatched=R.buildTimeline(athlete,strong,hard,1,0,undefined,60);
assert.equal(levelMatched.difficultyPace,1);
const lowerPower={...power,speed:25,endurance:25,acceleration:25};
const weakFactors=R.challengeFactors(athlete,lowerPower,hard,60,'run',R.TERRAINS.meadow);
const strongFactors=R.challengeFactors(athlete,strong,hard,60,'run',R.TERRAINS.meadow);
assert(weakFactors.pace<strongFactors.pace);assert(weakFactors.obstacles>strongFactors.obstacles);
for(const round of [1,16,31,46]){
 const plan={...basePlan,training:true,raceLevel:4,round};
 assert.equal(R.courseDifficulty(plan),4+3*Math.floor((round-1)/15));
}
const toughTraining={...hard,training:true,round:31,raceLevel:4};
assert(R.buildTimeline(athlete,power,toughTraining,1,0,'speed',4).difficultyPace<R.buildTimeline(athlete,power,{...toughTraining,round:1},1,0,'speed',4).difficultyPace);
console.log('PASS increasing course difficulty slows low-level and weak-stat racers, matched strong creatures remain unpenalized, obstacle/transition penalties, and later training tiers.');


// The new obstacle set, flight restrictions and actual movement-based rewards.
assert.equal(R.actionXP(50),1000);
const jumpPlan=R.coursePlan('highlands',{training:true,round:1,raceLevel:50,skill:'jump',rng:()=>.5});
const obstacles=R.visibleObstacles(jumpPlan,0,jumpPlan.distance);
assert(jumpPlan.obstacles>=8);
assert.deepEqual(new Set(obstacles.map(o=>o.type)),new Set(['hurdle','combination','covered-hurdle','covered-ditch']));
assert(obstacles.filter(o=>o.type!=='covered-ditch').every(o=>o.height>=34));
const jumper=M.founder('jumper',()=>.5),winged=M.founder('flier',()=>.5);
const jtimeline=R.buildTimeline(jumper,M.stats(jumper),jumpPlan,1,0,'jump',50);
const flightTimeline=R.buildTimeline(winged,{...M.stats(winged),speed:50,fly:140},jumpPlan,1,0,'jump',50);
const jcounts=R.activityCounts(jtimeline),fcounts=R.activityCounts(flightTimeline);
assert(jcounts.jump>=8&&jcounts.speed>0&&!jcounts.fly);
assert(fcounts.fly>0&&fcounts.jump>0&&fcounts.jump<jcounts.jump&&fcounts.speed>0);
assert(flightTimeline.parts.filter(p=>R.isCovered(p.kind)).every(p=>p.mode!=='fly'));
for(const timeline of [jtimeline,flightTimeline]){
 assert.equal(timeline.parts.at(-1).to,jumpPlan.distance);
 assert(timeline.parts.every((part,i)=>part.to>=part.from&&(i===0||part.from===timeline.parts[i-1].to)));
}
const awardState=freshCreatureSave();awardState.player.completed=250;
for(const creature of [jumper,winged]){M.addPet(awardState.critters,creature);creature.xp=M.xpForLevel(50);}
const mixedJump=M.makeTraining(awardState.critters,[jumper.id,winged.id],'jump',50,1,()=>.5);
assert(M.completeTraining(awardState,mixedJump));assert(!M.completeTraining(awardState,mixedJump));
assert(mixedJump.entries[0].earned.skills.jump>0);assert(mixedJump.entries[0].earned.skills.speed>0);
assert(!mixedJump.entries[0].earned.skills.fly);
assert(mixedJump.entries.every(e=>Object.values(e.earned.skills).every(n=>n>0)));
console.log('PASS four obstacle types, larger heights, jump distance, ground-only covered jumps, flying over open hurdles, actual skill XP, and single payout.');

// Windy climbing terrain is always grounded, irrespective of flight power.
// There are mandatory climbing obstacles even when the old air-obstacle roll
// would have selected an obstacle that only affected fliers.
const wingedClimber=M.founder('flier',()=>.5);
const wingPower={...M.stats(wingedClimber),fly:240,climb:50,speed:70};
for(const h of ['woodland','crags','mountains']){
 assert.equal(R.TERRAINS[h].groundedByWind,true);
 assert.notEqual(R.chooseMode(wingedClimber,wingPower,h,R.SECTION,[],'fly').mode,'fly');
 for(let seed=0;seed<24;seed++){
   const plan=R.coursePlan(h,{training:true,round:1+seed,raceLevel:7,skill:'climb',rng:()=>seed/24});
   const obstacles=R.visibleObstacles(plan,0,plan.distance,4096);
   assert(obstacles.length&&obstacles.every(o=>o.type==='climb'));
   const timeline=R.buildTimeline(wingedClimber,wingPower,plan,.7,0,'climb',7);
   assert(timeline.parts.every(p=>p.mode!=='fly'));
   const counts=R.activityCounts(timeline,6);assert(counts.climb>0);assert(!counts.fly);
 }
}
for(const h of ['meadow','lake','sky']){
 assert.equal(R.TERRAINS[h].groundedByWind,false);
 assert.equal(R.chooseMode(wingedClimber,wingPower,h,R.SECTION,[],'run').mode,'fly');
}
const windyState=freshCreatureSave();windyState.player.completed=5000;
const windyPet=M.addPet(windyState.critters,wingedClimber);windyPet.xp=M.xpForLevel(7);
const gripSession=M.makeTraining(windyState.critters,[windyPet.id],'climb',100,1,()=>.13);
assert(M.completeTraining(windyState,gripSession));assert(gripSession.entries[0].earned.skills.climb>0);assert(!gripSession.entries[0].earned.skills.fly);assert.equal(windyPet.training.fly,0);
console.log('PASS 72 windy courses: no flight, mandatory Grip obstacles, actual capped award path and flight restored on open terrain.');
