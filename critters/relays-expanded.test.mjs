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
assert(longRun.parts.some(p=>p.mode==='walk'&&p.staminaTo>p.staminaFrom));
assert(longRun.parts.every(p=>p.staminaFrom>=p.staminaTo||p.mode==='walk'&&p.to>p.from));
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
route='compare';render();assert(html.includes('Genetics lab · Compare inherited potential'));assert.match(html,/ · Runner · Adult · Friendship Lv \d+/);assert.match(html,/ · Flier · Adult · Friendship Lv \d+/);change('compare-2',flier.id);assert(html.includes('Creature 4'));
const selectionHybrid=M.childOf(flier,swimmer,()=>.5,{mutate:false});selectionHybrid.name='Test Hybrid';selectionHybrid.stageEnd=Date.now()+M.HOUR;s.critters.pets.push(selectionHybrid);render();assert(html.includes('Test Hybrid · Flier + Swimmer · Baby · Friendship Lv 1'));s.critters.pets.pop();
route='gene-lab';render();assert(html.includes('Tag key')&&html.indexOf('Tag key')>html.indexOf('Family')&&html.includes('Wild spectrum')&&html.includes('genetic maximum'));assert.match(html,/ · Jumper · Adult · Friendship Lv \d+/);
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

// A single page scroll listener compacts the sticky watch, retains the scroll
// position across rendered results and auto rounds, and expands at the top.
{
 const state=freshCreatureSave();state.player.completed=1000;
 const d=state.critters,p=M.addPet(d,M.founder('flier',()=>.5));p.xp=M.xpForLevel(5);
 let route='training',markup='',sceneOptions,scrollCb,compact=false;
 const card={classList:{toggle:(key,on)=>{assert.equal(key,'race-scrolled');compact=on}}};
 const app={scrollTop:0,querySelector:selector=>selector==='.compact-race'&&markup.includes('compact-race')?card:null,querySelectorAll:()=>[],addEventListener:(type,fn)=>{assert.equal(type,'scroll');scrollCb=fn},removeEventListener:(type,fn)=>{if(scrollCb===fn)scrollCb=null}};
 globalThis.location={hash:'#training'};
 const element={};document.getElementById=id=>id==='race'?element:null;
 let ui;
 const render=()=>{ui.stop(route);markup=ui.view(route);app.scrollTop=0;ui.mount(route)};
 ui=createCritterUI({app,getState:()=>state,save(){},render,open:r=>{route=r;location.hash='#'+r;render()},tell:m=>{throw Error(m)},scene:(c,p,o)=>{sceneOptions=o;return()=>{}}});
 render();handlers.change({target:{dataset:{critterField:'race-focus'},value:'climb'}});assert(markup.includes('Strong winds ground every flier'));
 handlers.click({target:{closest:()=>({disabled:false,dataset:{critterAction:'train'}})}});
 assert(markup.includes('class="race-watch"')&&!compact&&scrollCb);
 app.scrollTop=30;scrollCb();assert(!compact);
 app.scrollTop=64;scrollCb();assert(compact);
 app.scrollTop=100;scrollCb();assert(compact);
 handlers.click({target:{closest:()=>({disabled:false,dataset:{critterAction:'full-stats'}})}});
 assert(compact&&app.scrollTop===100&&markup.includes('race-scrolled'));
 assert(markup.includes('aria-label="Friendship progress"')&&markup.includes('♡ Friendship Lv 5'));
 sceneOptions.done();assert(compact&&app.scrollTop===100&&markup.includes('race-scrolled'));assert(markup.includes((p.xp-M.xpForLevel(M.level(p)))+' / '+M.xpRequired(M.level(p))+' XP'));
 handlers.click({target:{closest:()=>({disabled:false,dataset:{critterAction:'next-training'}})}});
 assert(compact&&app.scrollTop===100&&markup.includes('Round 2'));
 app.scrollTop=30;scrollCb();assert(compact);
 app.scrollTop=0;scrollCb();assert(!compact);
 route='training';location.hash='#training';render();assert(!scrollCb);
 for(const k of M.STATS)p.training[k]=2;p.training.jump=0;
 handlers.change({target:{dataset:{critterField:'race-focus'},value:M.TRAIN_ALL}});
 assert(markup.includes('Train All · Lowest average')&&markup.includes('Next: Jump power'));
 handlers.click({target:{closest:()=>({disabled:false,dataset:{critterAction:'train'}})}});
 assert.equal(sceneOptions.session.skill,'jump');assert.equal(sceneOptions.session.round,2);assert(markup.includes('Train All · Jump power'));
 sceneOptions.done();p.training.jump=2;p.training.recovery=0;
 handlers.click({target:{closest:()=>({disabled:false,dataset:{critterAction:'next-training'}})}});
 assert.equal(sceneOptions.session.skill,'recovery');assert(markup.includes('Train All · Recovery'));
 route='training';location.hash='#training';render();assert(markup.includes('Bonding activities'));assert(markup.includes('Training round 3'));
 const restored=M.normalizeData(JSON.parse(JSON.stringify(d)),Date.now(),100);
 assert.equal(M.trainingRound(restored,p.id),3);
 handlers.click({target:{closest:()=>({disabled:false,dataset:{critterAction:'reset-training-round'}})}});
 assert(markup.includes('Training round 1'));assert.equal(M.trainingRound(d,p.id),1);
 console.log('PASS single race-page scroll: compact at scroll, expand at top, retain scroll/full stats/results/next round, clean up on leaving.');
}

// Lifetime badges use the saved win count, with one credit per winning
// participant, category totals, and a bounded detailed victory history.
{
 const state=freshCreatureSave();state.player.completed=10000;
 const d=state.critters;
 const [a,b,c,spare]=['runner','jumper','flier','swimmer'].map(t=>M.addPet(d,M.founder(t,()=>.5)));
 a.records={wins:4,races:7}; // Older saves retain totals without invented categories.
 const race=M.makeRace(d,[a.id,b.id,c.id],'woodland',()=>.5,100,15,'mixed');
 race.outcome='win';race.placement=1;
 assert(M.completeRace(state,race));assert(!M.completeRace(state,race));
 assert.equal(M.recordsOf(a).wins,5);assert.equal(M.recordsOf(b).wins,1);assert.equal(M.recordsOf(c).wins,1);assert.equal(M.recordsOf(spare).wins,0);
 for(const [i,p] of [a,b,c].entries()){
   const r=M.recordsOf(p);assert.equal(r.winCounts.format[3],1);assert.equal(r.winCounts.course.mixed,1);
   assert.equal(r.winCounts.terrain[race.plan.legs[i].habitat],1);assert.equal(r.winHistory[0].leg,i+1);
 }
 const lose=M.makeRace(d,[a.id],'meadow',()=>.5,100,14,'land');lose.outcome='loss';lose.placement=2;assert(M.completeRace(state,lose));
 const draw=M.makeRace(d,[a.id],'meadow',()=>.5,100,14,'land');draw.outcome='draw';draw.placement=1;assert(M.completeRace(state,draw));
 const training=M.makeTraining(d,[a.id],'climb',100,1,()=>.5);assert(M.completeTraining(state,training));assert.equal(a.records.wins,5);
 // More detailed records than the history window: counts remain lifetime totals.
 const solo=M.makeRace(d,[a.id],'meadow',()=>.5,100,33,'land');solo.outcome='win';solo.placement=1;
 for(let i=0;i<105;i++){const session=structuredClone(solo);session.id='sim-win-'+i;assert(M.completeRace(state,session));}
 const saved=loadCreatureSave(JSON.parse(JSON.stringify(state)));
 const pet=saved.critters.pets.find(p=>p.id===a.id),r=M.recordsOf(pet);
 assert.equal(r.wins,110);assert.equal(r.winCounts.format[1],105);assert.equal(r.winCounts.format[3],1);
 assert.equal(r.winCounts.course.land,105);assert.equal(r.winCounts.terrain.meadow,105);assert.equal(r.winHistory.length,M.WIN_HISTORY_LIMIT);
 assert.equal(r.wins-Object.values(r.winCounts.format).reduce((a,b)=>a+b,0),4);
 let route='herd',arg='',html='',ui;
 const render=()=>html=ui.view(route,arg);
 ui=createCritterUI({app:{querySelectorAll:()=>[]},getState:()=>saved,save(){},render,open:r=>{[route,arg]=r.split('/');render()},tell:m=>{throw Error(m)}});
 render();assert(html.includes('110 wins')&&html.includes('Most race wins'));
 route='critter';arg=a.id;render();assert(html.includes('href="#wins/'+a.id+'"')&&html.includes('View win profile'));
 route='wins';render();assert(html.includes('Badge case')&&html.includes('4 earlier wins')&&html.includes('Most recent 100 wins')&&html.includes('Terrain of winning leg'));
 handlers.change({target:{dataset:{critterField:'win-filter'},value:'3'}});assert(html.includes('No detailed wins match this view yet.'));
 handlers.change({target:{dataset:{critterField:'win-filter'},value:'1'}});assert.equal((html.match(/<article>/g)||[]).length,M.WIN_HISTORY_LIMIT);
 console.log('PASS lifetime race badges: older totals preserved, separate categories and relay teammates, no loss/draw/training credit, bounded history, save/reload and win-profile filters.');
}
