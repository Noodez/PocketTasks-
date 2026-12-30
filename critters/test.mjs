import assert from 'node:assert/strict';
import * as M from './model.js';
import {freshCreatureSave,loadCreatureSave} from './save.js';
const a=M.founder('runner'),b=M.founder('climber'),d=M.defaultCritterData();
M.addPet(d,a);M.addPet(d,b);
const counts={};for(let i=0;i<10000;i++){const t=M.inheritTraits(['runner','jumper'],['runner','climber']);const k=M.specialtyKey(t);counts[k]=(counts[k]||0)+1;assert(t.every(x=>['runner','jumper','climber'].includes(x)));}
assert(counts['runner+jumper+climber']>50&&counts['runner+jumper+climber']<160);
for(let i=0;i<12;i++)M.breedEgg(d,a,b,0);
assert.throws(()=>M.breedEgg(d,a,b,0));assert.throws(()=>M.hatch(d,d.eggs[0].id,0));
const p=M.hatch(d,d.eggs[0].id,12*M.HOUR);assert.equal(p.stage,'baby');
assert.equal(p.stageEnd,36*M.HOUR);M.feed(d,p,13*M.HOUR);assert.equal(p.stageEnd,35*M.HOUR);assert.equal(M.fullness(p,13*M.HOUR),1);assert.equal(M.nextFeedAt(p)<=13*M.HOUR,true);
M.advance(d,35*M.HOUR);assert.equal(p.stage,'adult');M.advance(d,107*M.HOUR);assert.equal(p.stage,'adult');assert.equal(p.stageEnd,0);
const save=freshCreatureSave();save.critters=d;const restored=loadCreatureSave(JSON.parse(JSON.stringify(save)));assert.equal(restored.critters.pets.length,3);assert.equal(restored.critters.eggs.length,11);assert.throws(()=>loadCreatureSave({version:5,horses:[]}));
for(let i=1;i<=31;i++){let t=M.TRAITS.filter((_,n)=>i&(1<<n));const q={...a,traits:t};assert(Object.values(M.stats(q)).every(Number.isFinite));}
console.log('PASS 10k inheritance trials, hatchery capacity, incubation, feeding cooldown, offline growth, 31 stat combinations, save roundtrip.');console.log(counts);

assert.equal(M.MARKINGS.length,35);
for(const t of M.TRAITS)for(let i=0;i<300;i++){
 const f=M.founder(t),h=M.childOf(f,M.founder(t),Math.random,{mutate:false});
 const delta=Math.abs(((f.hue-M.TYPES[t].hue+540)%360)-180);
 assert(delta<=22.0001);assert(M.MARKINGS.includes(h.marking));assert(h.saturation>=.30&&h.saturation<=.83);assert(h.shade>=-.20&&h.shade<=.22);
}
const legacy=structuredClone(a);delete legacy.shade;delete legacy.saturation;legacy.marking='socks';const migrated=M.normalizeData({pets:[legacy]});assert.equal(migrated.pets[0].shade,0);assert.equal(migrated.pets[0].saturation,.52);assert.equal(migrated.pets[0].marking,'socks');console.log('PASS 1,500 coat inheritance trials and legacy color defaults.');

const raceState=freshCreatureSave();raceState.player.completed=50;
const roster=['runner','climber','swimmer','flier','jumper','flier'].map(t=>M.addPet(raceState.critters,M.founder(t,()=>.5)));
const rc=raceState.critters;
for(const count of [1,2,3]){
 const contestants=roster.slice(0,count),ids=contestants.map(p=>p.id);
 const race=M.makeRace(rc,ids,'meadow',()=>.5);
 assert.equal(race.entries.filter(e=>e.team==='you').length,count);assert.equal(race.entries.filter(e=>e.team==='rival').length,count);assert.equal(race.entries.filter(e=>e.team==='rival2').length,count);
 assert(race.entries.every(e=>e.finishMs>0&&Number.isFinite(e.finishMs)));
 assert.equal(race.duration,Math.max(...race.teams.map(t=>t.finishMs)));
 assert.equal(race.playerMs,race.entries.filter(e=>e.team==='you').reduce((n,e)=>n+e.finishMs+e.handoffMs,0));
 const before=roster.map(e=>e.xp),coins=raceState.coins;
 assert(M.completeRace(raceState,race));assert(!M.completeRace(raceState,race));assert.equal(raceState.coins,coins+race.reward.coins);
 for(let i=0;i<roster.length;i++)assert.equal(roster[i].xp,before[i]+(i<count?race.entries[i].xpReward:0));
}
assert.throws(()=>M.makeRace(rc,[roster[0].id,roster[0].id],'meadow'));
assert.throws(()=>M.makeRace(rc,roster.slice(0,4).map(p=>p.id),'meadow'));
assert(M.makeRace(rc,[roster[0].id],'sky').entries.every(e=>Number.isFinite(e.finishMs)));
assert(M.makeRace(rc,[roster[3].id,roster[5].id],'sky').entries.filter(e=>e.team==='you').every(e=>M.activeTraits(e.p).includes('flier')));
assert(M.makeRace(rc,[roster[2].id],'lake').entries.every(e=>Number.isFinite(e.finishMs)));
const trainee=roster[0],single=M.makeTraining(rc,[trainee.id],'speed',Infinity,1,()=>.5),team=M.makeTraining(rc,roster.map(p=>p.id),'speed',Infinity,1,()=>.5);
assert(team.entries[0].finishMs>single.entries[0].finishMs);
assert.equal(team.duration,Math.max(...team.entries.map(e=>e.finishMs)));
const before=roster.map(p=>({xp:p.xp,stat:p.training.speed}));
assert(roster.every((p,i)=>p.xp===before[i].xp)); // creating the session awards nothing.
assert(M.completeTraining(raceState,team));assert(!M.completeTraining(raceState,team));
for(let i=0;i<roster.length;i++){assert.equal(roster[i].xp,before[i].xp+team.entries[i].xpReward);assert(roster[i].training.speed>=before[i].stat);assert(M.skillLevel(roster[i],'speed')<=M.skillCap(roster[i],M.keeperCap(raceState)))}
assert.throws(()=>M.makeTraining(rc,roster.map(p=>p.id),'fly'));
assert.equal(M.concentration(trainee,1),1);assert(M.concentration(trainee,6)<M.concentration(trainee,2));
const prior=trainee.potential.focus;trainee.potential.focus=120;const highFocus=M.concentration(trainee,6);trainee.potential.focus=20;assert(highFocus>M.concentration(trainee,6));trainee.potential.focus=prior;
const focusSession=M.makeTraining(rc,[trainee.id],'focus');assert(M.completeTraining(raceState,focusSession));assert.equal(M.skillXPProgress(trainee,'focus'),Math.round((trainee.training.focus%1)*M.skillXPRequired(M.skillLevel(trainee,'focus'))));
const focusLegacy=structuredClone(trainee);delete focusLegacy.potential.focus;delete focusLegacy.training.focus;delete focusLegacy.mutationRates.focus;
const focusRestored=M.normalizeData({pets:[focusLegacy]}).pets[0];assert.equal(focusRestored.potential.focus,50);assert.equal(focusRestored.training.focus,0);assert(Number.isFinite(M.stats(focusRestored).focus));
let rare=0;for(let i=0;i<2000;i++){const p=M.wildFounder('runner');assert(Object.hasOwn(M.COAT_RARITIES,p.coatRarity));if(p.coatRarity!=='natural')rare++;}
assert(rare>55&&rare<190);
const golden=M.wildFounder('runner',()=>0);assert.equal(golden.coatRarity,'gold');assert.equal(M.childOf(golden,M.founder('runner'),()=>0,{mutate:false}).coatRarity,'gold');
const {normalizePlayer,friendCode,addFriend,completeBrainTask,brainLevel}=await import('./player.js');
const player=normalizePlayer(),other=normalizePlayer(),code=friendCode(other,'Étoile ✦');assert.equal(addFriend(player,code).name,'Étoile ✦');addFriend(player,code);assert.equal(player.friends.length,1);
assert.throws(()=>addFriend(player,friendCode(player,'Me')));assert.throws(()=>addFriend(player,'garbage'));
raceState.player.completed=0;const oldTreats=raceState.treats;for(let i=0;i<5;i++)completeBrainTask(raceState);assert.equal(brainLevel(raceState.player),2);assert.equal(raceState.treats,oldTreats+1);
const backup=loadCreatureSave(JSON.parse(JSON.stringify(raceState)));assert.equal(backup.player.id,raceState.player.id);assert.equal(backup.player.completed,5);
console.log('PASS solo/duo/trio races, matching rivals, sky eligibility, payout once, whole party training barrier, focus, older saves, rare coats, local friend cards and Brain garden.');

// Keeper cap is enforced for every award, even on old saves and mixed-level parties.
const cappedState=freshCreatureSave(),cd=cappedState.critters;
const fast=M.addPet(cd,M.founder('runner',()=>.5)),slow=M.addPet(cd,M.founder('swimmer',()=>.5));
fast.xp=95;slow.xp=0;
assert.equal(M.keeperCap(cappedState),1);assert.equal(M.xpCeiling(1),99);
for(let round=1;round<=10;round++){
 const training=M.makeTraining(cd,[fast.id,slow.id],'speed',M.keeperCap(cappedState));
 const prev=fast.xp;assert(M.completeTraining(cappedState,training));assert(!M.completeTraining(cappedState,training));
 assert.equal(fast.xp,99);assert.equal(training.entries[0].earned.xp,round===1?4:0);
 assert(training.entries[0].earned.stat>=0);
 assert.equal(slow.xp,Math.min(99,round*10));
 assert(M.level(fast,1)<=1&&M.level(slow,1)<=1);
 assert(fast.xp>=prev);
}
assert(fast.training.speed>0);assert(slow.training.speed>0);
for(const p of [fast,slow])for(const k of M.STATS)M.grantSkillXP(p,k,1e9,1);
assert.throws(()=>M.makeTraining(cd,[fast.id,slow.id],'speed',1),/keeper level cap/);
const cappedRace=M.makeRace(cd,[fast.id,slow.id],'meadow',()=>.5),beforeCoins=cappedState.coins;
assert(M.completeRace(cappedState,cappedRace));assert.equal(fast.xp,99);assert.equal(slow.xp,99);assert.equal(cappedState.coins,beforeCoins+cappedRace.reward.coins);
assert.equal(cappedRace.entries[0].earned.xp,0);
assert.equal(M.feed(cd,fast,Date.now(),1),0);assert.equal(fast.xp,99);
const legacyHigh=M.addPet(cd,M.founder('climber'));legacyHigh.xp=150;
assert.equal(M.level(legacyHigh,1),1);assert.equal(M.grantXP(legacyHigh,50,1),0);assert.equal(legacyHigh.xp,150);
for(let i=0;i<5;i++)completeBrainTask(cappedState);
assert.equal(M.keeperCap(cappedState),2);assert.equal(M.level(legacyHigh,2),2);assert.equal(M.level(fast,2),1);
const again=M.makeTraining(cd,[fast.id,slow.id],'speed',M.keeperCap(cappedState));M.completeTraining(cappedState,again);assert.equal(fast.xp,109);assert.equal(M.level(fast,2),2);
const migration=loadCreatureSave(JSON.parse(JSON.stringify(cappedState)));assert.equal(migration.critters.pets.find(p=>p.id===legacyHigh.id).xp,150);assert.equal(M.keeperCap(migration),2);
console.log('PASS keeper level cap, synchronized partial XP & stats, capped racing/feeding, preserved legacy XP and unlocked higher levels.');

// Evolution gates honor the keeper cap, even with reserved XP from an older save.
const ev=freshCreatureSave(),ed=ev.critters,adult=M.addPet(ed,M.founder('runner',()=>.5));
const baby=M.addPet(ed,M.founder('flier',()=>.5));baby.stage='baby';baby.stageEnd=100*M.HOUR;
const baseStats=M.stats(adult);
for(const [lv,expected] of [[1,'adult'],[49,'adult'],[50,'evolved'],[99,'evolved'],[100,'ascended']]){
 adult.xp=M.xpForLevel(lv);
 ev.player.completed=(lv-1)*5;
 M.advance(ed,0,M.keeperCap(ev));assert.equal(adult.stage,expected);assert.equal(baby.stage,'baby');
 assert(M.stats(adult).speed>=baseStats.speed);if(lv>=50)assert(M.stats(adult).speed>baseStats.speed); // evolved functional anatomy gains power
 assert(M.raceEligible(ed,'meadow').includes(adult));assert(!M.raceEligible(ed,'meadow').includes(baby));
}
adult.xp=M.xpForLevel(100);ev.player.completed=0;M.advance(ed,0,1);assert.equal(adult.stage,'adult');
assert.equal(M.grantXP(adult,10,1),0);assert.equal(adult.stage,'adult');
ev.player.completed=245;M.advance(ed,0,M.keeperCap(ev));assert.equal(adult.stage,'evolved');
ev.player.completed=495;M.advance(ed,0,M.keeperCap(ev));assert.equal(adult.stage,'ascended');
assert(!M.advance(ed,0,100)); // idempotent
// Training and race rewards can trigger the exact threshold.
adult.xp=M.xpForLevel(50)-10;adult.stage='adult';ev.player.completed=245;
M.completeTraining(ev,M.makeTraining(ed,[adult.id],'speed',50));assert.equal(adult.stage,'evolved');
ev.player.completed=495;adult.xp=M.xpForLevel(100)-10;adult.stage='evolved';
M.completeRace(ev,M.makeRace(ed,[adult.id],'meadow',()=>.5));assert.equal(adult.stage,'ascended');
M.advance(ed,100*M.HOUR,100);assert.equal(baby.stage,'adult');
assert(M.breedEgg(ed,adult,baby,100*M.HOUR,()=>.5,100));
const oldSave=freshCreatureSave();
oldSave.games.memory={rating:22,clears:13};oldSave.player.completed=5;delete oldSave.player.progressEpoch;
oldSave.treats=7;oldSave.coins=42;
M.addPet(oldSave.critters,{...M.founder('jumper'),stage:'juvenile',stageEnd:999*M.HOUR,xp:30,xpCurveBase:30});
M.addPet(oldSave.critters,{...M.founder('swimmer'),stage:'adolescent',stageEnd:999*M.HOUR});
const migratedSave=loadCreatureSave(JSON.parse(JSON.stringify(oldSave)));
assert.equal(M.keeperCap(migratedSave),1);assert.deepEqual(migratedSave.games,{});assert.equal(migratedSave.player.completed,0);
assert.equal(migratedSave.player.id,oldSave.player.id);assert.equal(migratedSave.treats,7);assert.equal(migratedSave.coins,42);
assert.equal(migratedSave.critters.pets[0].stage,'adult');assert.equal(migratedSave.critters.pets[0].xp,100);assert.equal(migratedSave.critters.pets[1].stage,'adult');
const {recordBrainGame,brainXP}=await import('./player.js');
for(let i=0;i<10;i++){migratedSave.games.memory={rating:i+2,clears:i+1};assert(!recordBrainGame(migratedSave))}
assert.equal(brainXP(migratedSave.player),10);assert.equal(M.keeperCap(migratedSave),1);
for(let i=0;i<4;i++)completeBrainTask(migratedSave);
assert.equal(brainXP(migratedSave.player),50);assert.equal(M.keeperCap(migratedSave),2);
const reopened=loadCreatureSave(JSON.parse(JSON.stringify(migratedSave)));
assert.equal(M.keeperCap(reopened),2);assert.equal(brainXP(reopened.player),50);assert.equal(reopened.games.memory.rating,11);assert.equal(reopened.player.completed,4);
console.log('PASS evolution gates 50 and 100, time-based baby only, cap-aware saved XP, race & breeding eligibility, thresholds from rewards, no stat nerfs, one-time coupled player/game reset and persistent 10:1 XP progression.');

// Hatchery supplies: old saves have zero stock, not changed egg timers.
const nursery=freshCreatureSave(),begin=Date.now();
nursery.treats=24;nursery.coins=17;
const oldEgg=M.breedEgg(nursery.critters,M.founder('runner'),M.founder('swimmer'),begin);
const secondEgg=M.breedEgg(nursery.critters,M.founder('climber'),M.founder('flier'),begin);
const legacyNursery=structuredClone(nursery);delete legacyNursery.critters.hatchSupplies;
const migratedNursery=loadCreatureSave(legacyNursery);
assert.deepEqual(migratedNursery.critters.hatchSupplies,{wrap:0,sunstone:0,crystal:0});
assert.equal(migratedNursery.critters.eggs[0].readyAt,oldEgg.readyAt);
assert.equal(migratedNursery.treats,24);assert.equal(migratedNursery.coins,17);
assert.throws(()=>M.useHatchSupply(nursery.critters,oldEgg.id,'wrap',begin));
assert.equal(M.buyHatchSupply(nursery,'wrap'),1);
assert.equal(M.buyHatchSupply(nursery,'wrap'),2);
assert.equal(M.buyHatchSupply(nursery,'sunstone'),1);
assert.equal(M.buyHatchSupply(nursery,'crystal'),1);
assert.equal(nursery.coins,0);assert.equal(nursery.treats,20);
assert.throws(()=>M.buyHatchSupply(nursery,'sunstone'));
assert.throws(()=>M.buyHatchSupply(nursery,'not-an-item'));
assert.throws(()=>M.useHatchSupply(nursery.critters,'not-an-egg','wrap',begin));
assert.equal(M.supplyCount(nursery.critters,'wrap'),2);
assert.equal(M.useHatchSupply(nursery.critters,oldEgg.id,'wrap',begin).saved,M.HOUR);
assert.equal(oldEgg.readyAt,begin+11*M.HOUR);
assert.equal(M.useHatchSupply(nursery.critters,oldEgg.id,'sunstone',begin).saved,3*M.HOUR);
assert.equal(oldEgg.readyAt,begin+8*M.HOUR);
assert.equal(M.useHatchSupply(nursery.critters,oldEgg.id,'crystal',begin).saved,6*M.HOUR);
assert.equal(oldEgg.readyAt,begin+2*M.HOUR);
assert.equal(secondEgg.readyAt,begin+12*M.HOUR);
const afterBoost=loadCreatureSave(JSON.parse(JSON.stringify(nursery)));
assert.equal(afterBoost.critters.eggs[0].readyAt,begin+2*M.HOUR);
assert.equal(M.supplyCount(afterBoost.critters,'wrap'),1);
const finalBoost=M.useHatchSupply(afterBoost.critters,oldEgg.id,'wrap',begin+90*60000);
assert.equal(finalBoost.saved,30*60000);assert(finalBoost.ready);
assert.equal(finalBoost.egg.readyAt,begin+90*60000);
M.buyHatchSupply(afterBoost,'wrap');
assert.throws(()=>M.useHatchSupply(afterBoost.critters,oldEgg.id,'wrap',begin+90*60000));
assert.equal(M.supplyCount(afterBoost.critters,'wrap'),1);
const hatched=M.hatch(afterBoost.critters,oldEgg.id,begin+90*60000);
assert.equal(hatched.stage,'baby');assert.equal(hatched.stageEnd,begin+90*60000+24*M.HOUR);
assert.equal(afterBoost.critters.eggs.length,1);assert.equal(afterBoost.critters.eggs[0].readyAt,secondEgg.readyAt);
const malformedNursery=M.normalizeData({hatchSupplies:{wrap:-10,sunstone:2.8,crystal:1000000,unknown:5}});
assert.deepEqual(malformedNursery.hatchSupplies,{wrap:0,sunstone:2,crystal:M.SUPPLY_LIMIT});
afterBoost.critters.hatchSupplies.wrap=M.SUPPLY_LIMIT;
const walletBefore=afterBoost.treats;
assert.throws(()=>M.buyHatchSupply(afterBoost,'wrap'));assert.equal(afterBoost.treats,walletBefore);
console.log('PASS hatchery shop: legacy default stock, price validation, independent eggs, stacking, clamped timers, inventory persistence, ready-egg protection and normal baby growth.');

// Exercise the actual UI's click/change handlers without altering a real player's save.
const listeners={};globalThis.window=globalThis;globalThis.document={addEventListener:(type,fn)=>{listeners[type]=fn}};
const {createCritterUI,ROUTES}=await import('./ui.js');
const uiState=freshCreatureSave();uiState.treats=24;uiState.coins=5;
const eggA=M.breedEgg(uiState.critters,M.founder('runner'),M.founder('swimmer'));
const eggB=M.breedEgg(uiState.critters,M.founder('climber'),M.founder('flier'));
let route='',saves=0,html='';
const ui=createCritterUI({app:{},getState:()=>uiState,save:()=>saves++,render:()=>html=ui.view('hatchery-shop'),open:r=>route=r,tell:()=>{}});
assert(ROUTES.has('hatchery-shop'));assert(ui.view('hatchery').includes('Hatchery shop'));
assert(ui.view('hatchery').includes('Speed up'));assert(ui.view('hatchery-shop').includes('Warm wrap'));
function click(a,data={}){
 listeners.click({target:{closest:()=>({disabled:false,dataset:{critterAction:a,...data}})}});
}
click('egg-boost',{id:eggB.id});assert.equal(route,'hatchery-shop');
html=ui.view(route);assert(html.includes(eggB.id+'" selected'));
const eggTime=eggB.readyAt,eggATime=eggA.readyAt;
click('buy-boost',{item:'wrap'});
assert.equal(uiState.treats,22);assert(html.includes('1 owned'));
click('use-boost',{item:'wrap'});
assert.equal(eggB.readyAt,eggTime-M.HOUR);assert.equal(eggA.readyAt,eggATime);assert(M.supplyCount(uiState.critters,'wrap')===0);
listeners.change({target:{dataset:{critterField:'boost-egg'},value:eggA.id}});
assert(html.includes(eggA.id+'" selected'));
assert(saves>=3);
console.log('PASS hatchery shop UI: navigation, egg selection, buy/use actions, re-render and saves.');

// Race and training screens expose the same fullscreen toggle without changing the race instance.
M.addPet(uiState.critters,M.founder('runner'));
uiState.player.completed=10;
ui.view('training');
click('race-start');
assert.equal(route,'race');
const raceHtml=ui.view('race');assert(raceHtml.includes('data-screen="race"'));assert(raceHtml.includes('id="race"'));
ui.view('training');click('train');assert.equal(route,'race');
const trainingHtml=ui.view('race');assert(trainingHtml.includes('data-screen="race"'));assert(trainingHtml.includes('training'));
console.log('PASS full-screen control present in both races and training.');
assert(trainingHtml.includes('id="race-intermission" hidden'));
assert(trainingHtml.indexOf('class="race-stage"')<trainingHtml.indexOf('id="race-intermission"'));
assert(trainingHtml.includes('data-placement="exit"'));assert(trainingHtml.includes('data-placement="entry"'));
assert(!trainingHtml.includes('auto-train-toggle'));
console.log('PASS training overlay and persistent fullscreen footer markup.');

// Drive actual training UI through completed rounds, automatic countdown,
// cancel, and resumption with an isolated clock and stubbed scene renderer.
const groupState=freshCreatureSave();
groupState.player.completed=100;
const groupPets=['runner','runner','runner','runner','runner','runner'].map(t=>M.addPet(groupState.critters,M.founder(t)));
for(const p of groupPets){p.xp=M.xpForLevel(2);p.training.speed=.5;}
let groupUI,groupHtml='',sceneOpts,groupSaves=0,groupRenders=0,now=Date.now();
const actualNow=Date.now;
Date.now=()=>now;
try{
 globalThis.location={hash:'#training'};
 const elements={race:{},'race-intermission':{hidden:true},'auto-countdown':{},'race-auto-status':{},'auto-resume':{hidden:true}};
 document.getElementById=id=>elements[id]??null;document.querySelectorAll=()=>[];document.hidden=false;
 const renderGroup=()=>{groupRenders++;const r=location.hash.slice(1);groupHtml=groupUI.view(r);groupUI.mount(r)};
 groupUI=createCritterUI({app:{querySelectorAll:()=>[]},getState:()=>groupState,save:()=>groupSaves++,render:renderGroup,
  open:r=>{location.hash='#'+r;renderGroup()},tell:m=>{throw Error(m)},scene:(c,p,opts)=>{sceneOpts=opts;return ()=>{}}});
 renderGroup();
 listeners.change({target:{dataset:{critterField:'train-creature'},value:'all'}});
 click('train');
 assert.equal(location.hash,'#race');assert(groupHtml.includes('Round 1 ·'));assert(groupHtml.includes('id="race-intermission" hidden'));
 const stageMarkup=()=>groupHtml.match(/<div class="race-stage" style="--track-ratio:[^"]+"><canvas[^>]+>/)?.[0];
 const track=stageMarkup();assert(track);
 const complete=sceneOpts.done;complete();
 assert(groupHtml.includes('id="race-intermission"><div'));assert.equal(stageMarkup(),track);
 assert(groupHtml.includes('>5</b>'));assert(groupPets.every(p=>p.xp===110));complete();assert(groupPets.every(p=>p.xp===110));
 now+=4000;groupUI.tick();assert.equal(elements['auto-countdown'].textContent,1);
 const previousRenders=groupRenders;now+=1000;groupUI.tick();assert(groupRenders>previousRenders);assert(groupHtml.includes('Round 2 ·'));
 assert.equal(stageMarkup(),track);assert(groupHtml.includes('id="race-intermission" hidden'));
 sceneOpts.done();assert(groupPets.every(p=>p.xp===120));assert(groupHtml.includes('id="race-intermission"><div'));
 const rendersBeforeCancel=groupRenders;click('auto-cancel');assert.equal(groupRenders,rendersBeforeCancel);assert(elements['race-intermission'].hidden);assert(!elements['auto-resume'].hidden);
 now+=12000;groupUI.tick();assert.equal(groupRenders,rendersBeforeCancel);assert(groupPets.every(p=>p.xp===120));
 click('auto-resume');assert(!elements['race-intermission'].hidden);assert.equal(elements['auto-countdown'].textContent,5);now+=5000;groupUI.tick();
 assert(groupHtml.includes('Round 3 ·'));assert.equal(stageMarkup(),track);assert(groupPets.every(p=>p.xp===120));
 for(const p of groupPets)p.training.speed=2.999;sceneOpts.done();assert(groupPets.every(p=>p.xp===130&&M.skillLevel(p,'speed')===3&&M.skillProgress(p,'speed')===100));
 assert(groupHtml.includes('Skill cap reached · auto off'));
 assert(groupHtml.includes('id="race-intermission" hidden'));
 assert(groupHtml.includes('id="auto-resume" hidden'));
 now+=12000;groupUI.tick();assert(groupHtml.includes('Round 3 ·'));
 assert(groupPets.every(p=>p.xp===130&&M.skillProgress(p,'speed')===100));
 click('next-training');assert(groupHtml.includes('Round 4 ·'));sceneOpts.done();
 assert(groupPets.every(p=>p.xp===140&&M.skillProgress(p,'speed')===100));
 assert(groupSaves>=2);
 console.log('PASS actual training UI: fixed track markup, synchronized payout once, inline intermission, automatic repeat, cancel stays finished, resume repeats with no lost XP.');
}finally{Date.now=actualNow}
for(const markup of [raceHtml,trainingHtml]){
 assert(markup.indexOf('class="race-stage"')<markup.indexOf('class="game-fullscreen-actions race-controls"'));
 assert(markup.indexOf('class="game-fullscreen-actions race-controls"')<markup.indexOf('data-placement="entry"'));
 assert(markup.includes('data-placement="exit"'));
}
console.log('PASS fullscreen entry follows race/training playfield, exit remains separate.');

