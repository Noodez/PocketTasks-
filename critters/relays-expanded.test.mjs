import assert from 'node:assert/strict';
import * as M from './model.js';
import * as R from './racing2.js';
import {freshCreatureSave,loadCreatureSave} from './save.js';

const state=freshCreatureSave();state.player.completed=700;state.coins=500;state.treats=50;
const d=state.critters,party=['runner','jumper','flier','swimmer'].map(t=>M.addPet(d,M.founder(t,()=>.5)));
for(const p of party)p.xp=M.xpForLevel(20);
const [runner,jumper,flier,swimmer]=party;
const oldStats=M.stats(jumper),coins=state.coins;
assert.equal(M.equipGear(state,jumper,'springs'),M.GEAR.springs.price);
assert.equal(state.coins,coins-M.GEAR.springs.price);
assert.equal(M.stats(jumper).jump,oldStats.jump+M.GEAR.springs.bonus);
assert.equal(M.equipGear(state,jumper,'none'),0);
assert.equal(M.stats(jumper).jump,oldStats.jump);
assert.equal(M.equipGear(state,jumper,'springs'),0);
assert.throws(()=>M.equipGear(state,jumper,'feather'),/wings/);
runner.personality={temperament:20,confidence:20,trainability:20};jumper.personality={temperament:80,confidence:80,trainability:80};
const pup=M.childOf(runner,jumper,()=>.5,{mutate:false});assert.deepEqual(pup.personality,{temperament:50,confidence:50,trainability:50});
const legacy={...runner};delete legacy.personality;delete legacy.records;delete legacy.gearOwned;
assert.deepEqual(M.personalityOf(legacy),{temperament:50,confidence:50,trainability:50});
const recordBefore=JSON.stringify(runner.training);
M.saveTrainingPreferences(d,runner.id,{skill:'jump',auto:true,stopAtCap:false});
assert.deepEqual(M.trainingPreferences(d,runner.id),{skill:'jump',auto:true,stopAtCap:false});
assert.equal(JSON.stringify(runner.training),recordBefore);
console.log('PASS gear purchase/reuse, stat bonuses, functional wings, personality inheritance/defaults, training preference persistence.');

const obs={type:'combination',height:52,width:36};
assert(R.jumpFailureChance(runner,M.stats(runner),obs,.7,.4,30)>R.jumpFailureChance(jumper,M.stats(jumper),obs,.9,.8,30));
assert(M.handoffTime(jumper,jumper)<M.handoffTime(runner,runner));
for(const kind of Object.keys(R.COURSE_TYPES)){
 const plan=R.relayPlan('meadow',3,17,20,kind);
 assert.equal(plan.legs.length,3);
 if(kind==='land'||kind==='obstacles')assert(plan.legs.every(l=>R.TERRAINS[l.habitat].domain==='Land'));
 if(kind==='obstacles')assert(R.visibleObstacles(plan,0,plan.distance).every(R.isJump));
}
const normal=R.relayPlan('meadow',1,17,20,'mixed'),long=R.relayPlan('meadow',1,17,20,'endurance');
assert(long.distance>normal.distance);
const longRun=R.buildTimeline(runner,M.stats(runner),long.legs[0].plan,1,0,undefined,20);
const tireless=R.buildTimeline(runner,{...M.stats(runner),endurance:135},long.legs[0].plan,1,0,undefined,20);
assert(longRun.stamina<tireless.stamina);
assert(longRun.parts.every(p=>p.staminaFrom>=p.staminaTo));
assert(tireless.duration<longRun.duration);
let weakFailures=0,strongFailures=0;
for(let seed=0;seed<30;seed++){
 const plan=R.relayPlan('highlands',1,seed,50,'obstacles').legs[0].plan;
 const weak=R.buildTimeline(runner,{...M.stats(runner),jump:20,acceleration:25},plan,.7,0,undefined,50);
 const strong=R.buildTimeline(jumper,{...M.stats(jumper),jump:140,acceleration:100},plan,.95,0,undefined,50);
 weakFailures+=weak.failedJumps;strongFailures+=strong.failedJumps;
 assert.equal(weak.parts.filter(p=>p.kind==='stumble').length,weak.failedJumps);
 assert(weak.parts.every((p,i)=>i===0||p.from===weak.parts[i-1].to));
}
assert(weakFailures>strongFailures*2);
console.log('PASS course modes, stamina and endurance, variable handoffs, deterministic stumbles and skill advantage.',{weakFailures,strongFailures});

const eggs=[0,1,2].map(i=>({id:'egg-'+i,readyAt:i===2?200:50,child:M.childOf(runner,jumper,()=>.5)}));d.eggs=eggs;
const hatched=M.hatchAll(d,100);assert.equal(hatched.length,2);assert.equal(d.eggs.length,1);assert.equal(d.eggs[0].id,'egg-2');
assert(hatched.every(p=>p.stage==='baby'&&p.stageEnd===100+M.DURATIONS.baby));
assert.equal(M.hatchAll(d,100).length,0);assert.equal(M.hatchAll(d,200).length,1);
for(let i=0;i<3;i++)M.exploreHabitat(state,'meadow',false,()=>.5);
const treats=state.treats;const encounters=M.exploreHabitat(state,'meadow',true,()=>.5);assert.equal(encounters.length,3);assert.equal(state.treats,treats-2);
const befriended=M.catchEncounter(state,encounters[0].id);assert(M.achievements(befriended).includes('Wild spirit'));assert.equal(d.exploration.catches.meadow,1);
assert.throws(()=>M.catchEncounter(state,befriended.id));
console.log('PASS hatch-all only ready eggs, incubation preservation, discovery journal, deep encounters, one-time catches.');

M.startTournament(d,party.slice(0,3).map(p=>p.id),'meadow','mixed',27);
let s=state,ids;
for(let heat=0;heat<3;heat++){
 const race=M.tournamentHeat(s.critters,M.keeperCap(s),()=>.5);
 const rivals=race.teams.slice(1).flatMap(t=>t.entries.map(e=>e.p.id));
 if(heat===0)ids=rivals;else assert.deepEqual(rivals,ids);
 assert.equal(race.heatIndex,heat);
 const before=s.coins;
 assert(M.completeRace(s,race));assert(!M.completeRace(s,race));
 assert.equal(s.critters.tournament.heat,heat+1);
 assert.equal(s.coins-before,race.reward.coins+(heat===2?s.critters.tournament.bonus:0));
 s=loadCreatureSave(JSON.parse(JSON.stringify(s)));
}
assert(s.critters.tournament.finished);assert.equal(s.critters.tournamentHistory.length,1);
assert.throws(()=>M.tournamentHeat(s.critters,M.keeperCap(s),()=>.5));
assert(s.critters.pets.find(p=>p.id===jumper.id).gear==='springs');
assert.deepEqual(M.trainingPreferences(s.critters,runner.id),{skill:'jump',auto:true,stopAtCap:false});
assert.equal(s.critters.exploration.visits.meadow,4);
assert(s.critters.pets.find(p=>p.id===runner.id).records.races===3);
assert(s.critters.pets.find(p=>p.id===runner.id).records.best);
console.log('PASS three-heat championship, same opponents, save/reload, points, one-time placement rewards and records.');

// UI integration — fake DOM, real view and click handlers.
globalThis.window=globalThis;globalThis.location={hash:'#herd'};
const handlers={};let html='',route='herd',scene,ui,notices=[];
globalThis.document={addEventListener:(t,f)=>handlers[t]=f,getElementById:id=>id==='race'?{id}:null,querySelectorAll:()=>[],hidden:false};
const {createCritterUI}=await import('./ui.js');
const render=()=>{html=ui.view(route);ui.mount(route)};
ui=createCritterUI({app:{querySelectorAll:()=>[]},getState:()=>s,save(){},render,open:r=>{route=r;render()},tell:m=>notices.push(m),scene:(c,p,o)=>{scene=o;return()=>{}}});
const click=(action,data={})=>handlers.click({target:{closest:()=>({disabled:false,dataset:{critterAction:action,...data}})}});
const change=(field,value,checked=false)=>handlers.change({target:{value,checked,dataset:{critterField:field}}});
render();assert(html.includes('Compare creatures'));
route='compare';render();assert(html.includes('Genetics lab · Compare inherited potential'));assert.match(html,/ · Runner · Adult · Lv \d+/);assert.match(html,/ · Flier · Adult · Lv \d+/);change('compare-2',flier.id);assert(html.includes('Creature 4'));
const selectionHybrid=M.childOf(flier,swimmer,()=>.5,{mutate:false});selectionHybrid.name='Test Hybrid';selectionHybrid.stageEnd=Date.now()+M.HOUR;s.critters.pets.push(selectionHybrid);render();assert(html.includes('Test Hybrid · Flier + Swimmer · Baby · Lv 1'));s.critters.pets.pop();
route='gene-lab';render();assert(html.includes('Tag key')&&html.indexOf('Tag key')>html.indexOf('Family')&&html.includes('Wild spectrum')&&html.includes('genetic maximum'));assert.match(html,/ · Jumper · Adult · Lv \d+/);
s.critters.eggs=[{id:'new-test-egg',child:M.childOf(runner,jumper,()=>.5),readyAt:0}];
route='hatchery';render();assert(html.includes('Hatch all ready eggs (1)'));click('hatch-all');assert.equal(s.critters.eggs.length,0);assert.equal(route,'hatchery');assert(html.includes('Hatch all ready eggs (0)'));
route='training';render();assert(html.includes('Championship')&&html.includes('Course type')&&html.includes('Stop automatically'));
change('train-creature',runner.id);change('race-focus','jump');change('stop-at-cap','',false);assert.equal(M.trainingPreferences(s.critters,runner.id).stopAtCap,false);
click('train');assert(scene.session.stopAtCap===false);scene.done();assert(html.includes('training')||html.includes('Training complete'));
route='training';render();assert(html.includes('Endurance'));
console.log('PASS compare, lab tag legend, hatch-all UI, tournament and course controls, per-pet training prefs, training results.');

// All distinct mature relatives can breed, and the same ID can never be paired.
{
 const state=freshCreatureSave();state.coins=100000;
 const d=state.critters, a=M.addPet(d,M.founder('jumper')),b=M.addPet(d,M.founder('jumper'));
 const mature=p=>M.addPet(d,{...p,stage:'adult',stageEnd:0});
 const s1=mature(M.childOf(a,b)),s2=mature(M.childOf(a,b));
 const half=mature(M.childOf(a,M.founder('runner')));
 assert.equal(M.familyCross(s1,s2),'Full siblings');
 assert.equal(M.familyCross(s1,half),'Half siblings');
 assert.equal(M.familyCross(a,s1),'Parent & offspring');
 assert.equal(M.familyCross(a,b),'');
 for(const p of [s1,s2,a,b])for(const k of M.STATS)p.potential[k]=80;
 const low=()=>0,high=()=>.999999;
 for(const rng of [low,high]){
  const ordinary=M.childOf(a,b,rng,{mutate:false}),line=M.childOf(s1,s2,rng,{mutate:false});
  for(const k of M.STATS){assert.equal(Math.abs(ordinary.potential[k]-80),2);assert.equal(Math.abs(line.potential[k]-80),1);}
 }
 assert(M.purchaseEgg(state,s1,s2));
 assert(M.purchaseEgg(state,a,s1));
 assert(M.purchaseEgg(state,s1,half));
 const preview=M.previewOffspring(s1,s2,1)[0];
 assert(M.buyCustomPup(state,s1,s2,preview));
 assert(M.commissionLitter(state,a,s1,5));
 for(const fn of [()=>M.purchaseEgg(state,s1,s1),()=>M.previewOffspring(s1,s1,1),()=>M.commissionLitter(state,s1,s1,5),()=>M.buyCustomPup(state,s1,s1,preview)])assert.throws(fn,/different adult/);
 console.log('PASS unrestricted distinct adult family breeding, tighter full-sibling genetics, purchase, exact preview, breeder, and self-pair rejection.');
}
