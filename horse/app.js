import {applyAppearance,appearancePanel,updateAppearance,appearanceAction} from './themes.js?v=023038';
import {createFullscreenController,fullscreenButton} from './fullscreen.js?v=023014';
import {artDiagnostic} from './art.js?v=02209';
import {frameForMotion,setSpritePose} from './motion.js?v=02209';
import {SPAWN_BREEDS, wholeModelFor, MODEL_BREEDS, PATTERN_NAMES, ACTIVE_MORPH, BODY_NAMES,TRAIT_OPTIONS, MORPH_SCHEMA, ANATOMY_SCHEMA, anatomyFor, renderMorphologyFor, morphologyFor, appearanceFor, getDefaultProfile} from './wildblood-profiles.js?v=02209';
import {MUTATION_RATE_SCHEMA,mutationRatesFor,anyMutationChance,mutationChanceLabel,applyMutations} from './mutations.js?v=02209';
import {createCoat, wildCoat} from './coats.js?v=02209';
import {BREEDS, TYPES, LOCATIONS, STAT_NAMES, STATS, activeHorse, addHorse, breed, breedName, clamp, dateKey, esc, newHorse, randomHorseName, typeName,
  freshState, loadState, space, statCap, taskBudget, shiftHours, taskDue, taskPeriod, taskProgress, uid, visitLocation} from './model.js?v=02209';
import {courseResult, makeCourse, racePose, tickCourse} from './course.js?v=02209';
import {GAMES, GAME_MODES, gameMode, gameProgress, recordGameClear, recordGameMistake, makeGame, playMove, MAZE_DIRECTIONS, MAZE_STEP_MS, mazeStep, mazeNeighbor, mazeCell, mazeLabel, sortPhase} from './games.js?v=023050';
import {back, choice, breedingView, catchView, courseView, funView, herdView, horseView, resultView, rewardsView,
  poseCells, sprite, breedChoices, breedGuideView, stableHome, taskEditor, taskList, tasksHome, trackLength, trackPosition, utilitiesHome} from './views.js?v=023050';

import {STORE, SAVE_VERSION, freshCreatureSave, loadCreatureSave} from '../critters/save.js?v=023053';
import {advance} from '../critters/model.js?v=023053';
import {friendCode,addFriend,completeBrainTask,brainLevel,brainXP,LEVEL_XP,recordBrainGame} from '../critters/player.js?v=023050';
import {createCritterUI, ROUTES as CRITTER_ROUTES} from '../critters/ui.js?v=023053';
const app = document.querySelector('#app');
const dock = document.querySelector('#dock');
const notice = document.querySelector('#notice');
const fullscreen=createFullscreenController(document);
const drawer=document.querySelector('#app-drawer'),appsButton=document.querySelector('#phone-apps'),navStack=[];
let navBack=false;
const closeDrawer=()=>{if(drawer.open)drawer.close();appsButton.setAttribute('aria-expanded','false')};
appsButton.addEventListener('click',()=>{if(drawer.open)closeDrawer();else{drawer.showModal();appsButton.setAttribute('aria-expanded','true')}});
document.querySelector('#close-apps').addEventListener('click',closeDrawer);
drawer.addEventListener('close',()=>appsButton.setAttribute('aria-expanded','false'));
drawer.addEventListener('click',e=>{if(e.target.closest('a')||e.target===drawer)closeDrawer()});
document.querySelector('#phone-back').addEventListener('click',()=>{if(drawer.open){closeDrawer();return}if(navStack.length>1){navStack.pop();navBack=true;location.hash=navStack[navStack.length-1]}else location.hash='stable'});

let state;
let loadIssue = '',lastSavedRaw=null,lastBackupAt=0,externalSaveConflict=false;
const BACKUP_STORE=STORE+'-recovery';
try {
  const data = localStorage.getItem(STORE);lastSavedRaw=data;
  try{state = data ? loadCreatureSave(JSON.parse(data)) : freshCreatureSave();}
  catch(error){if(error.code==='OLD_CHAMPIONSHIP_SAVE')throw error;const backup=localStorage.getItem(BACKUP_STORE);if(!backup)throw error;state=loadCreatureSave(JSON.parse(backup));}
} catch(error) {
  state = freshCreatureSave();
  loadIssue = error.code==='OLD_CHAMPIONSHIP_SAVE'?error.message:'This browser has unreadable creature data. Import a Creature Update backup to restore it.';
}
if(!loadIssue)try{
  lastSavedRaw=JSON.stringify(state);localStorage.setItem(STORE,lastSavedRaw);
  // Upgrade the recovery snapshot too, retaining its own historical progress.
  const recovery=localStorage.getItem(BACKUP_STORE);
  if(recovery)try{
    const raw=JSON.parse(recovery);
    if(raw.version!==SAVE_VERSION){
      localStorage.setItem(BACKUP_STORE,JSON.stringify(loadCreatureSave(raw)));
    }
  }catch{/* keep an unreadable backup intact for manual recovery */}
  else localStorage.setItem(BACKUP_STORE,lastSavedRaw);
}catch{}
if(!location.hash&&state.settings?.lastRoute)location.replace('#'+state.settings.lastRoute);
const critterUI = createCritterUI({app,getState:()=>state,save,render,open:route=>open(route),tell});
const homeRoutes = ['tasks','stable','utilities'];
let groupList = {work:'', personal:''};
let editor = null, game = state.gameSession?.key&&Object.hasOwn(GAMES,state.gameSession.key)?state.gameSession:null, course = null, result = null, wild = null, herdSort = 'arrival';
if(game){game.direction=null;if(game.phase==='show'){game.phase='ready';game.lit=-1;}if(game.key==='pairs'&&game.moves?.length===2)game.moves=[];}
let noticeTimer;
let previewHorse = {type:'Pony', breed:'Haflinger', ...createCoat('Dapple Gray')};
let previewAdvanced=false;
const pretty = value => value.replaceAll('-',' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
function spriteSettings(){
  const settings=previewHorse.appearance||{},morph=morphologyFor(previewHorse);
  const body='';
  const traits=Object.entries(TRAIT_OPTIONS).filter(([k])=>['head','pattern'].includes(k)).map(([slot,values])=>'<label>'+pretty(slot)+'<select data-preview-trait="'+slot+'">'+choice('','Breed default',settings[slot]===null?'none':settings[slot]||'')+choice('none','None',settings[slot]===null?'none':settings[slot]||'')+values.map(x=>choice(x,pretty(x),settings[slot]||'')).join('')+'</select></label>').join('');
  const ranges=Object.entries(MORPH_SCHEMA).filter(([k])=>ACTIVE_MORPH.includes(k)).map(([k,g])=>'<label>'+pretty(k)+' · '+morph[k].toFixed(2)+'<input type="range" data-preview-gene="'+k+'" min="'+g.min+'" max="'+g.max+'" step="0.01" value="'+morph[k]+'"></label>').join('');
  return '<details class="sprite-settings"'+(previewAdvanced?' open':'')+'><summary>Whole-model sprite tester</summary><div class="form-grid">'+body+traits+'</div><h3>Horn, wing and pattern settings</h3><div class="form-grid">'+ranges+'</div><button class="secondary" data-action="reset-sprite">Restore breed defaults</button></details>';
}
const page = () => (location.hash.slice(1) || 'stable').split('/');
const active = () => state.horses?activeHorse(state):null;
const horseById = id => state.horses?.find(h => h.id === id);
const open = route => { if (location.hash !== '#' + route) location.hash = route; else render(); };
const getEditor = () => document.getElementById('task-form');

function tell(message) {
  notice.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 6200);
}
function save() {
  if (loadIssue) { tell(loadIssue); return; }
  try {
    if(externalSaveConflict){tell('Another tab changed this save. Close this tab and continue in the other one to avoid overwriting progress.');return;}
    state.settings.lastRoute=location.hash.slice(1)||'stable';state.gameSession=game;
    const next=JSON.stringify(state);
    if(next!==lastSavedRaw){
      const stored=localStorage.getItem(STORE);
      if(stored!==lastSavedRaw&&stored!==next){externalSaveConflict=true;tell('Another tab changed your save. Continue there to prevent duplicate or lost progress.');return;}
      try{localStorage.setItem(STORE,next);}catch(error){localStorage.removeItem(BACKUP_STORE);localStorage.setItem(STORE,next);}lastSavedRaw=next;
      if(Date.now()-lastBackupAt>60000){try{localStorage.setItem(BACKUP_STORE,next);lastBackupAt=Date.now();}catch{}}
    }
    if(localStorage.getItem('pocket-stable-horses')!==null)localStorage.removeItem('pocket-stable-horses');
  }
  catch { tell('Progress could not save in this browser. Export a backup from Utilities.'); }
}
function addCoins(amount) {
  state.coins += amount;
  save();
  tell('+' + amount + ' ' + (amount === 1 ? 'coin' : 'coins'));
}


let hybrid=null, hybridFlagged=false, hybridParents=[null,null];
let hybridMotion='idle',hybridMotionStart=performance.now();
const HYBRID_MOTIONS={idle:'Idle',walk:'Walk',run:'Run',strokeA:'Swim'};
function hybridMotionSelector(){
 return '<div class="hybrid-motion" role="group" aria-label="Preview movement">'+Object.entries(HYBRID_MOTIONS).map(([pose,label])=>'<button class="secondary small" data-action="hybrid-pose" data-pose="'+pose+'" aria-pressed="'+(hybridMotion===pose)+'">'+label+'</button>').join('')+'</div>';
}
const FLAG_STORE='pocket-stable-wildblood-flags';
function makeHybridParent(index,breedId){
  const choices=SPAWN_BREEDS.filter(b=>b!==hybridParents[1-index]?.breed);
  const id=BREEDS.includes(breedId)?breedId:choices[Math.floor(Math.random()*choices.length)];
  const p=newHorse('Pony',undefined,Math.random,id);
  if(!breedId && Math.random()<.20)p.type=Math.random()<.5?'Unicorn':'Pegasus';
  p.sex=index===0?'Mare':'Stallion';return p;
}
function changeHybridParent(index,breedId){
  hybridParents[index]=makeHybridParent(index,breedId);generateHybrid();
}
function changeHybridParentType(index,type){
  if(!['Pony','Unicorn','Pegasus','Alicorn'].includes(type))return;
  hybridParents[index].type=type;generateHybrid();
}
function generateHybrid(){
  for(let i=0;i<2;i++)if(!hybridParents[i])hybridParents[i]=makeHybridParent(i);
  const [a,b]=hybridParents,child=breed(a,b);
  child.foal=false;
  hybrid={parents:[a,b],creature:child,base:JSON.parse(JSON.stringify(child))};hybridFlagged=false;
}
function simulateHybridMutation(){
  if(!hybrid)generateHybrid();
  const sample=JSON.parse(JSON.stringify(hybrid.base));
  const naturalEvents=sample.mutations;
  hybrid.creature=applyMutations(sample,Math.random,{simulate:true});
  hybrid.creature.mutations=[...naturalEvents,...hybrid.creature.mutations];
  // Distinct diagnostic ID; the original test and simulation can both be flagged.
  hybrid.creature.id=uid();hybridFlagged=false;
}
function hybridReport(){
  const h=hybrid.creature,genes=morphologyFor(h);
  return {version:'alpha.02.20.9',testId:h.id,modelId:wholeModelFor(h),bodyDonor:h.bodyDonor,coatDonor:h.coatDonor,headDonor:h.headDonor,previewMotion:hybridMotion,previewPose:document.querySelector('.hybrid-sprite .pony')?.dataset?.spritePose||hybridMotion,anatomyGenes:Object.fromEntries(Object.entries(anatomyFor(h)).map(([k,value])=>[k,{value,...ANATOMY_SCHEMA[k]}])),fixedModel:true,spriteAttachmentDebug:artDiagnostic(h,document.querySelector('.hybrid-sprite .pony')?.dataset?.spritePose||hybridMotion),parents:hybrid.parents.map(p=>({id:p.id,modelId:wholeModelFor(p),breed:p.breed,type:p.type,coat:p.coat,shade:p.shade,appearance:appearanceFor(p),morphology:morphologyFor(p),anatomy:anatomyFor(p),potential:p.potential,temperament:p.temperament,mutationRatesPercent:mutationRatesFor(p)})),breed:h.breed,carriedBreed:h.carriedBreed,type:h.type,coat:h.coat,shade:h.shade,coatMix:h.coatMix,appearance:appearanceFor(h),visibleNaturalHead:(h.type==='Unicorn'||h.type==='Alicorn')&&!appearanceFor(h).dualHorns?null:appearanceFor(h).head??null,patternSeed:h.appearance?.patternSeed,potential:h.potential,temperament:h.temperament,genes:Object.fromEntries(Object.entries(genes).map(([k,value])=>[k,{value,default:MORPH_SCHEMA[k].default,min:MORPH_SCHEMA[k].min,max:MORPH_SCHEMA[k].max}])),mutationRateSchema:MUTATION_RATE_SCHEMA,mutationRatesPercent:mutationRatesFor(h),anyMutationChancePercent:anyMutationChance(h),mutations:h.mutations||[]};
}
function flagHybrid(){
  if(!hybrid)return;hybridFlagged=true;
  try{const flags=JSON.parse(localStorage.getItem(FLAG_STORE)||'[]');const report=hybridReport();if(!flags.some(r=>r.testId===report.testId))flags.unshift(report);localStorage.setItem(FLAG_STORE,JSON.stringify(flags.slice(0,20)));}catch{}
  render();
}
function hybridView(){
  if(!hybrid)generateHybrid();
  const h=hybrid.creature,report=hybridReport(),parents=hybrid.parents;
  return back('stable','Creatures')+'<h1>Hybrids</h1><section class="panel"><p class="detail">Test real inheritance and rare mutations. Hybrids generated here are not added to your herd.</p>'+
    '<div class="hybrid-parents">'+parents.map((p,i)=>'<div class="parent-picker"><label>Parent '+(i+1)+'<select data-hybrid-parent="'+i+'">'+breedChoices(p.breed)+'</select></label><label>Form<select data-hybrid-type="'+i+'">'+['Pony','Unicorn','Pegasus','Alicorn'].map(t=>choice(t,t==='Pony'?'Plain':t,p.type)).join('')+'</select></label><button class="secondary small" data-action="hybrid-random-parent" data-parent="'+i+'">↻ Random</button>'+sprite(p,'stand')+'</div>').join('<span aria-hidden="true">×</span>')+'</div>'+
    hybridMotionSelector()+'<button class="secondary" data-action="hybrid-reroll">↻ Reroll offspring</button><div class="hybrid-result"><div class="hybrid-sprite" data-preview-motion="'+hybridMotion+'">'+sprite(h,hybridMotion)+'</div><strong>'+esc(breedName(parents[0].breed))+' × '+esc(breedName(parents[1].breed))+'</strong><small>'+esc(h.type==='Pony'?'Plain':h.type)+' · '+esc(h.coat)+(appearanceFor(h).pattern?' · '+esc(PATTERN_NAMES[appearanceFor(h).pattern]||appearanceFor(h).pattern):'')+'</small><small>Body: '+esc(breedName(MODEL_BREEDS[wholeModelFor(h)]))+'</small></div>'+
    '<button class="hybrid-randomizer" data-action="hybrid-random-all">↻ Randomize all</button>'+
    '<p class="detail">Spontaneous mutation chance · '+mutationChanceLabel(anyMutationChance(h))+' per birth across active genes</p>'+
    (h.mutations?.length?'<div class="mutation-events"><strong>'+ (h.mutations.some(e=>e.simulated)?'Simulated mutation (test only)':'Spontaneous mutation')+'</strong>'+h.mutations.map(e=>'<p>'+esc(pretty(e.gene.split('.').pop()))+' · '+esc(e.before??'None')+' → '+esc(e.after??'None')+' <small>('+mutationChanceLabel(e.chancePercent)+')</small></p>').join('')+'</div>':'<p class="detail">No spontaneous mutations this roll.</p>')+
    '<button class="secondary" data-action="hybrid-mutate">Simulate one mutation</button><button class="secondary hybrid-flag" data-action="hybrid-flag">'+(hybridFlagged?'Flagged · view variables':'⚑ Flag hybrid')+'</button>'+
    '<div class="pose-preview">'+Object.entries({idle:'Idle',walk:'Walk',run:'Run',strokeA:'Swim'}).map(([p,label])=>'<div>'+sprite(h,p)+'<small>'+label+'</small></div>').join('')+'</div></section>'+
    (hybridFlagged?'<section class="panel"><h2>Flagged hybrid variables</h2><p class="detail">Exact values for reproducing this sprite. Recent reports are also retained in this browser.</p><button class="secondary" data-action="hybrid-copy">Copy diagnostic report</button><textarea id="hybrid-diagnostic" readonly rows="18" aria-label="Hybrid variables">'+esc(JSON.stringify(report,null,2))+'</textarea></section>':'');
}
function render() {
  applyAppearance(state.settings);
  const [route,arg] = page();
  const here=location.hash.slice(1)||'stable';if(navStack.at(-1)!==here){if(navBack)navBack=false;else if(navStack.at(-2)===here)navStack.pop();else navStack.push(here);}
  document.body.classList.toggle('race-view',['race','course','results'].includes(route)&&!!document.querySelector('#app'));
  const section = ['tasks','work','personal','rewards'].includes(route) ? 'tasks' :
    ['utilities','settings','collection','breed-guide','save','updates','players'].includes(route) ? 'utilities' : 'stable';
  dock.querySelectorAll('a').forEach(a => {
    if (a.hash === '#' + section) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  document.querySelector('#wallet').textContent = state.treats + ' treats · ' + state.coins + ' coins';
  document.body.classList.toggle('reduce-motion', !state.settings.motion);
  critterUI.stop(route);
  if(CRITTER_ROUTES.has(route)){app.innerHTML=critterUI.view(route,arg);fullscreen.sync();critterUI.mount(route,arg);return;}
  switch (route) {
    case 'tasks': {
      const n=state.player.completed,level=brainLevel(state.player),progress=brainXP(state.player)%LEVEL_XP;
      app.innerHTML=tasksHome(state)+'<section class="panel brain-card"><div class="brain-heading"><span class="brain-bloom" aria-hidden="true">✿</span><div><h2>Brain garden · Lv '+level+'</h2><small>'+n+' tasks completed · '+brainXP(state.player)+' total XP</small></div></div><div class="brain-progress" role="progressbar" aria-label="Next brain garden level" aria-valuemin="0" aria-valuemax="50" aria-valuenow="'+progress+'"><i style="width:'+(progress/LEVEL_XP*100)+'%"></i></div><p class="detail">'+progress+' / 50 XP toward your next level · Tasks +10 XP, Brain games +1–7 XP (2× with a streak), races +2–5 XP, training +1 XP per round. Progress never expires.</p></section>';
      break;
    }
    case 'work': case 'personal':
      app.innerHTML = taskList(state,route,groupList[route]) +
        (editor ? taskEditor(state,route,editor.task,groupList[route]) : '');
      if (editor) syncTaskEditor();
      break;
    case 'rewards': app.innerHTML = rewardsView(state,game); save(); break;
    case 'herd': app.innerHTML = herdView(state,herdSort); break;
    case 'horse': app.innerHTML = horseView(state,horseById(arg)); break;
    case 'breed': app.innerHTML = breedingView(state); break;
    case 'hybrids': app.innerHTML=hybridView();break;
    case 'catch':
      if (Object.hasOwn(LOCATIONS,arg) && wild?.location !== arg) wild = {location:arg, herd:visitLocation(arg)};
      app.innerHTML = Object.hasOwn(LOCATIONS,arg) ? catchView(arg,wild.herd,wild.selected,state) : catchView();
      break;
    case 'fun': app.innerHTML = funView(state,active()); break;
    case 'course': app.innerHTML = course ? courseView(course) : funView(state,active()); break;
    case 'results': app.innerHTML = result ? resultView(result) : funView(state,active()); break;
    case 'utilities': app.innerHTML = utilitiesHome()+'<a href="#players" class="app-card"><span class="critter-app-icon">♡</span><strong>Players & friends</strong><small>Your keeper profile and friend book</small></a>'; break;
    case 'players': {
      const name=state.settings.name||'Creature keeper',code=friendCode(state.player,name);
      app.innerHTML=back('utilities','Utilities')+'<h1>Players & friends</h1><section class="panel"><h2>'+esc(name)+'</h2><p class="detail">Keeper level '+brainLevel(state.player)+' · '+state.critters.pets.length+' creatures · '+state.critters.raceWins+' race wins</p><label>Your friend card<textarea id="friend-code" readonly rows="3">'+esc(code)+'</textarea></label><button class="secondary" data-action="copy-friend">Copy friend card</button><p class="detail">Send this card to a friend so they can save you in their friend book. Only your public name and ID are included.</p><a href="#settings">Edit keeper name</a></section><section class="panel"><h2>Friend book · '+state.player.friends.length+'</h2><form id="friend-form"><label>Add a friend card<textarea name="code" rows="3" placeholder="PS1.…" required></textarea></label><button>Add friend</button></form>'+ (state.player.friends.length?state.player.friends.map(f=>'<div class="friend-entry"><strong>'+esc(f.name)+'</strong><button class="secondary small" data-action="remove-friend" data-id="'+esc(f.id)+'">Remove</button></div>').join(''):'<p class="detail">No friends added yet.</p>')+'<p class="detail">Friend cards are saved on this device for now. Online accounts, mutual requests and visits are future work.</p></section>';
      break;
    }
    case 'updates':
      app.innerHTML=back('settings','Settings')+'<h1>Patch notes</h1><section class="panel patch-card"><p class="patch-version">Alpha 02.30.53 · Pocket Stable</p><h2>Fair rivals</h2><p>Rivals use each selected creature’s earned friendship level: Practice and Circuit I are two levels below, Circuit II has most skills below with three matching, Circuit III and Championship I match levels, and Championships II and III are one and two levels higher. Early rivals roll wild genetics, middle circuits use stronger natural ranges capped to your creature’s genes, and championships roll elite genetics. No rival-only multipliers or equipment boosts. New rivals are not preferentially selected for the starting terrain; existing saved races, entry costs and payouts stay unchanged.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.52 · Pocket Stable</p><h2>Stable polish</h2><p>Bulk savings read clearly on small screens. Breeding filters now prioritize traits available on mature parent candidates; the full catalog remains available below. See the inherited trait count, per-pup bonus chance, and odds for the entire appearance lottery. The sanctuary shows party and collection progress, and calls out eggs ready to hatch. Added regression checks for the economy, breeding, saves, training and racing. No balance or existing creature changes.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.51 · Pocket Stable</p><h2>Buy in bulk</h2><p>Ten treats now cost 8 coins (2 free), and 25 treats cost 20 coins (5 free). Single treats still cost 1 coin. Both bulk packs are 20% off.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.50 · Pocket Stable</p><h2>Coins and treats</h2><p>Tasks, Brain games, daily rewards, breaks and Brain garden task milestones now award coins instead of treats at their existing amounts. Open the Treat shop from your wallet or Apps to buy packs of 1, 10 or 25 treats for one coin apiece. Your existing coins and treats, creature care and race payouts remain unchanged.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.49 · Pocket Stable</p><h2>Clearer family traits</h2><p>Offspring inherit the smaller parent’s trait count, with one 5% chance of adding a distinct parental specialty. Traits are drawn alternately from both parents without duplicates. Breeding cards now show the inherited count and all traits, including dormant traits that need compatible anatomy. Parent trait filters include dormant genes. Existing creatures, appearances and stat bundles are unchanged.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.48 · Pocket Stable</p><h2>Room to grow</h2><p>Third, fourth and fifth specialties now share a 5% chance of inheriting one more specialty than the larger parent, when the parents have a compatible combined trait pool. Pair inheritance and existing anatomy requirements are unchanged. Existing creatures and stats are untouched.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.47 · Pocket Stable</p><h2>Triple the possibilities</h2><p>When suitable parents can pass on a third specialty, each new appearance roll has a 5% chance to inherit it, up from 1%. Fourth and fifth specialty inheritance remains at 1%. Compatible body anatomy is still required to activate a specialty. Existing creatures and genetic bundles are unchanged.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.46 · Pocket Stable</p><h2>Appearance &amp; genetics lottery</h2><p>Every pup costs 100 coins, regardless of genes. Reroll entire appearances for free, lock the complete body plan, then choose from 1, 5 or 10 genetic bundles. Reroll unheld bundles for 0.5 coins each; Hold protects favorites from the next lottery. Gold stars mark perfect potential and teal stars mark best in the current pool. Personality tags and detailed body-plan descriptions make it easier to compare creatures. Existing commissioned prices and saves are preserved.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.45 · Pocket Stable</p><h2>Perfect at 100</h2><p>The inherited genetic cap is now 100. Existing genes from 100 to 120 become perfect at 100; all lower values remain unchanged. This applies to the stable, eggs, breeder litters, saved previews and opponents. Perfect Genetics now means all nine potentials are 100, for a total of 900. Training levels, friendship XP, prior bloodline proof and saved race timelines are preserved. Ordinary wild genetics still range from 39 to 75.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.44 · Pocket Stable</p><h2>Born golden</h2><p>Perfect inherited stats get gold badges, even in babies with untrained skills. All nine perfect potentials combine into one Perfect Genetics badge. Proven bloodline and Ultimate Breed medals remain separate. See gold badges in the stable, creature details, breeding parents, actual nursery offspring and revealed stat bundles. Appearance-only previews still keep genetics hidden. No gene values or training levels change.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.43 · Pocket Stable</p><h2>Every lane stays visible</h2><p>The arena now measures the real space on screen, including fullscreen, so even six lanes stay visible without clipping. Full lanes gives equal racers more space, My lane retains the 2:1 focus view, and Fit all is compact. The short skill summaries stay visible in every layout, with full stats independently scrollable. The wallet and action buttons sit above the actual navigation bar.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.42 · Pocket Stable</p><h2>The finish-line takeover</h2><p>Results, payouts, podiums and automatic repeat countdowns now cover the completed arena instead of shifting the creature stats. Fit all keeps all lanes visible in fullscreen. New solo and relay courses mix terrain families, while training spends most of longer courses in the chosen skill’s terrain with complementary sections. In-progress saved courses retain their original layout and timing.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.41 · Pocket Stable</p><h2>Pick your view</h2><p>Switch between My lane (rivals half size), Full lanes (equal size), and Fit all (every lane fits in one compact arena). Lane order and race timing stay the same. Your chosen layout is remembered. On larger screens, the track sits beside independently scrollable stats.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.40 · Pocket Stable</p><h2>Compact race dashboard</h2><p>The course minimap is a continuous stack in track order. Shrink the arena to see all nine abbreviated skill levels for each of your creatures. Full stats and results scroll separately while the track and wallet remain visible. Pocket Stable is the game’s official display name.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.39 · Game UI Overhaul</p><h2>Ranked stat selection</h2><p>Revealed inherited stat bundles are ranked highest to lowest. Sort by combined potential or a specific stat, with the best genes in the preview pool highlighted. Original appearances and purchased genetics remain unchanged.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.38 · Game UI Overhaul</p><h2>A new look for the sanctuary</h2><p>Woodland Lodge is the default game interface. Choose Crystal League or Adventurer’s Journal separately from five color palettes, or customize and save your own colors in Settings. Racing has an arena header, placement podium, reward cards and separate team, session and rival tabs. Auto-racing repeats eligible races after five seconds with a session recap and automatically stops when you leave the arena or cannot afford the next entry. Existing saves are preserved.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.37 · The Nursery Update</p><h2>Friendship-based racing &amp; natural jumps</h2><p>Courses scale to your selected creatures’ average friendship level, while tiers still set rival strength. Zoomed training lanes now show less track at the same proportions, so jumps travel forward naturally instead of looking like vertical hops.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.36 · The Nursery Update</p><h2>Solo and duo training zoom</h2><p>One or two trainees each get a double-height lane. Three or more use standard lane heights.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.35 · The Nursery Update</p><h2>Ordered training groups</h2><p>Choose one to six trainees in order, with an additional slot appearing as you fill each one. Solo training fills the height of two lanes. XP recaps use compact stat abbreviations.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.34 · The Nursery Update</p><h2>Course-length fast-forward</h2><p>Fast-forward gains one extra speed multiplier for every five course sections: 2×, 3×, 4×, and onward. Race times and XP are unchanged.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.33 · The Nursery Update</p><h2>Race controls</h2><p>See wallet and next entry cost at all times, keep your playback speed between races, and reveal full stats only for your own team.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.32 · The Gambling Update</p><h2>Nursery &amp; race polish</h2><p>Use shared hatchery supplies and free bonding to shorten baby growth, see growing creatures in the hatchery, keep pups out of racing-party slots, and check race profit and color-matched course lanes. Retired obsolete championship heat logic while preserving race history and save protection.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.31 · The Gambling Update</p><h2>Save conversion</h2><p>Current data and recovery copies automatically upgrade to the single-race championship format.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.30 · The Gambling Update</p><h2>One championship, one finish line</h2><p>Championships use one race with double-length legs, tougher rivals, and immediate placement rewards. No more heats, points, or waiting for a payout. Existing championship progress and fees carry forward.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.29 · The Gambling Update</p><h2>Friendship sets the limit</h2><p>Every skill can fill its current friendship level to 100%, but cannot enter the next level until friendship increases. Existing above-cap skill XP is preserved and paused, not reset. Opponents use the same cap.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.28 · The Gambling Update</p><h2>Meet your match!</h2><p>Circuit I opponents are lower-level and less trained. Circuit II matches your creatures more closely, and Circuit III fields higher-level, better-trained rivals. Championships have tougher fields than their matching circuits. Rival previews show friendship and average skill levels; the same championship field stays consistent between heats.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.27 · The Gambling Update</p><h2>Raise the stakes!</h2><ul><li>One Race button opens the new single, duo relay, trio relay or Race All menu. Random courses, circuit tiers and creature-specific championship qualification.</li><li>Practice is free and grants XP. Competition has tier-based fees, payouts and optional earned-coin stakes. Race Again keeps the lineup and tier but resets stakes to 1×.</li><li>Race All uses half-price entry and half payouts for each additional adult party member. Championships have three heats.</li><li>Race minimap follows the track; lane colors follow each racer&apos;s coat. Toggle the track size manually.</li><li>Choose the look of a preview pup for half price with hidden original stats, or choose any compatible genetic bundle from the same pool for full price.</li><li>Race, training and breeding previews now checkpoint to your local save; existing creatures and progress carry over.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.26 · Training &amp; Bonding</p><h2>Training &amp; Bonding</h2><ul><li>The race stays full width and sticks above your stats, shrinking to half height after a deliberate scroll.</li><li>Changing training focus preserves your round; reset it manually for a shorter course.</li><li>Skills can train one level above friendship, up to Lv 100. Fill the current capped level completely without starting the next.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.25 · Training &amp; Bonding</p><h2>Training &amp; Bonding</h2><ul><li>Creature levels are now friendship levels. All existing XP and trained levels carry over. Friendship limits skill levels, and the keeper level still limits friendship.</li><li>Feed up to four treats before fullness; one snack digests every thirty minutes. Pet, groom, play and stroll to earn friendship XP with separate cooldowns.</li><li>Train All automatically picks the lowest average trainable stat each round. Full training stats show each creature’s friendship XP bar and all nine skills.</li><li>At 25% stamina, runners walk, fliers land and swimmers slow down until dry land. Only walking restores stamina. Endurance slows drain and lowers the restart threshold from 75% toward 50%; new inheritable Recovery increases refill speed.</li><li>Nine new animal-inspired coats: fawn, leopard rosettes, fox, raccoon, badger, otter, tabby, tortoiseshell and feather tips. Feather markings now follow the painted wing shape, not fur stripes. New mostly cosmetic inherited plume, bobtail, longtail, fluffy paws and ornamental wings add variety without new flight abilities or large stat bonuses.</li><li>Strong winds on Woodland, Rocky hills and Mountain pass prevent flight. Every rock obstacle requires grip, so fliers cannot skip Grip training.</li><li>Race and training pages have one vertical scroll area. Scroll down to keep a half-size live race at the top while reading full stats; scroll back to the top for the original view. Controls and auto-training cancellation stay within reach.</li><li>Lifetime win badges and a win profile for every creature. Browse wins by race format, course and terrain, plus the latest 100 detailed victories. Earlier recorded totals are preserved.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.24 · Relays &amp; Races hotfix</p><h2>Know your creatures</h2><p>Compare, Genetics Lab and training selectors now list every creature’s active specialties alongside its name, age and level.</p></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.23 · Relays &amp; Races</p><h2>Pass the baton!</h2><ul><li>Three teams in solo, duo and trio races. Real relay legs and handoffs affected by focus and acceleration. First complete team wins.</li><li>Preview mixed, all-land, obstacle or endurance courses, assign your racers, and compete for placement rewards. Check split times, stumbles, stamina and earned XP.</li><li>Stamina affects pace and flight decisions. Weak jumpers can stumble and retry. Longer run-ups, wider covered obstacles and separate combination arcs use actual course positions.</li><li>Three-heat championships with persistent opponents, points and bonus coins. Creature records and ribbons celebrate wins and milestones.</li><li>Inheritable personalities, reusable creature equipment, exploration journals and deep searches with extra rare-coat opportunities.</li><li>Training remembers each creature’s settings, shows previous round XP, and can stop automatically at the selected skill cap.</li><li>Family breeding is open: any two distinct adults can breed, with tighter inherited stat variation for sibling and parent–offspring crosses.</li><li>Hatch all ready eggs at once, filter and sort storage, compare up to four creatures, and read the Genetics lab tag key and explanations.</li><li>Existing creatures, genetics, levels and XP are preserved. Old average-time records remain separate from relay records.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.22 · Racing 2.0</p><h2>Going the distance: jump edition</h2><ul><li>Creature and skill XP requirements rise with levels. Course activity rewards rise too, reaching 1,000 XP per action on a level-50 course.</li><li>Actual running, acceleration, jumping, climbing, swimming, flying, endurance and focus train separately in races and practice. Skill levels remain capped by the creature’s level.</li><li>Jump courses start with at least eight larger obstacles, including standard hurdles, covered hurdles, covered ditches and combination jumps. Fliers can clear open hurdles in flight but must land and jump through covered obstacles.</li><li>Results list each creature’s actual skill XP. Existing levels, relative progress and genetics are preserved.</li></ul><p>Races and training now award keeper XP. Race courses scale with the average level of the entire field, and creature XP scales with difficulty and individual level. Lower-level creatures earn more in higher-level courses.</p><p>Nursery creatures are 25% bigger. Tap an offspring to inspect its adult or pup appearance, or buy that exact genetic roll. Ordinary breeding starts at 100 coins; custom orders start at 200, with higher prices for better parent genetics.</p><p>The critters got a bigger racetrack, a family tree, and their very own phone.</p><ul><li>Fifteen terrain variants, shared ground and airborne obstacles, organic swimming and flying choices, and a course minimap.</li><li>Training grows harder over repeated rounds; choose 1× or 2× speed and expand trainee stats.</li><li>Functional anatomy, inheritable homelands, perfect genetic badges, Genetics lab and adult feature evolutions.</li><li>Try free moving offspring previews in Breeding, commission a real litter, and buy back selected eggs.</li><li>Universal Back, Home and Apps launcher. Existing progress and incubation are preserved.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.14 · Creature Update</p><h2>Take up space</h2><p>Pocket Stable has asked for the entire screen. The navigation tabs are staying, thank you very much.</p><ul><li>Open website-wide fullscreen from the header or Settings. Navigate freely and exit from the bottom dock.</li><li>All brain games, races and training have independent fullscreen controls at the bottom right of their play area.</li><li>Focused gameplay fits available space while keeping exits reachable. Return to website fullscreen without losing the round.</li><li>All saves are unchanged.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.13 · Creature Update</p><h2>Stay in your lane</h2><p>The training buttons have been told to stop doing laps around the track.</p><ul><li>The five-second repeat countdown appears in the center of the finished track. Cancel auto-training there, or wait to start the next round.</li><li>Full-screen races and training have a fixed exit button at the bottom.</li><li>Stable Sort teaches the rules with colored examples before playing; pause to check them again. Answer buttons use actual group names instead of lettered pens.</li><li>Existing saves, rewards and streaks are unchanged.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.12 · Creature Update</p><h2>Arrows & amphitheaters</h2><p>The maze has discovered feet. The racing critters have requested a larger stage.</p><ul><li>Path Finder glides with directional arrows or keyboard arrow keys. Stop at walls or forks, and use the center stop button at any time.</li><li>Full-screen mode for races, training and the maze. No restarted races or lost rewards.</li><li>All game ratings, saved streaks and egg progress are preserved.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.11 · Creature Update</p><h2>Eggspress delivery</h2><p>We have installed egg-friendly heating. The eggs are demanding a five-star nursery.</p><ul><li>Buy warm wraps for 2 treats (−1 hour), sunstones for 5 coins (−3 hours), and hatching crystals for 12 coins (−6 hours).</li><li>Stockpile supplies and apply them to any incubating egg. Boosts stack; eggs become ready at zero.</li><li>The 12-hour free incubation, 12 hatchery slots and all existing saves are unchanged.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.10 · Creature Update</p><h2>On a roll</h2><p>Our brain cells have formed a conga line.</p><ul><li>Each brain game tracks its own saved win streak, shared across difficulty modes.</li><li>Three mistake-free clears unlock double keeper XP, including the third clear. One treat per clear still.</li><li>One mistake ends that game’s streak immediately, but closing the game or taking a break never does.</li><li>Existing player XP and game ratings are preserved.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.9 · Creature Update</p><h2>Brain Gains</h2><p>The Memory Tiles have been to the gym. They are now significantly more annoying.</p><ul><li>Easy, Medium and Hard modes for all six brain games.</li><li>Suggested age ranges are optional; anyone can choose any challenge.</li><li>Hard Trail Echo reverses the sequence, Pattern Patch interleaves two patterns, and Path Finder adds checkpoints.</li><li>Each mode has its own saved difficulty rating. Easy earns 1 XP, Medium 3–4 XP, Hard 5–7 XP based on mistakes; all give one treat.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.8 · Creature Update</p><h2>Growing into their paws</h2><p>The critters have decided that adulthood is not, in fact, the end of growing up.</p><ul><li>Babies become adults after 24 hours; feeding reduces that timer. Adults can breed and race right away.</li><li>Evolution I unlocks at level 50 and Evolution II at level 100, subject to your keeper level.</li><li>Shorter rear legs and a slightly lowered rump for a more natural stance.</li><li>Existing creatures keep their genes, XP, trained stats and adult performance.</li><li>One-time reset of keeper XP and brain-game difficulties together. Tasks now give 10 XP, brain games give 1 XP, and every 50 XP raises your saved keeper level. Creature and task records are kept.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.7 · Creature Update</p><h2>Training montage</h2><p>The critters requested a five-second snack break between training rounds. We negotiated.</p><ul><li>Automatic training repeats after everyone finishes, with a countdown and pause button.</li><li>Your Brain garden keeper level determines the creature level cap. Earned XP is preserved; new XP and training stop at the cap.</li><li>Creatures can still race and receive care at the cap. Existing excess XP unlocks as you grow.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.6 · Creature Update</p><h2>Fixing Creatures — Racing Update</h2><p>Our critters have unionized. Apparently they require breaks, fair races, and the occasional personal space.</p><ul><li>Solo, duo and trio races. Nobody has to race twelve strangers in a trench coat.</li><li>Train alone or with your whole party. The speedy ones now wait for their friends.</li><li>Focus is a real skill. Too much company? Walking break!</li><li>Newly dressed-up land, sky and sea courses.</li><li>Wild encounters now contain one or two critters. We have successfully reduced the mob.</li><li>Rare coats have arrived, including Opaline, Midnight, Wild spectrum and Sunburst.</li><li>Player profiles and local friend cards! The social butterfly is still in its cocoon.</li><li>Every five completed tasks grows your Brain garden and earns a bonus treat. No guilt trips.</li></ul></section><section class="panel patch-card"><p class="patch-version">Alpha 02.30.5</p><h2>Creature Update</h2><p>Horses retired to an extremely comfortable imaginary pasture. Five original creature specialties, inherited coats, eggs, hatchery, growth stages and a six-creature roaming party took their place.</p></section><section class="panel patch-card"><p class="patch-version">Earlier development</p><h2>Paper Doll & Wild Bloodlines</h2><p>We tried a lot of limbs, antlers, wings and suspiciously misplaced butts. Lessons learned. Creatures, onward!</p></section>';
      break;
    case 'settings':
      app.innerHTML = back('utilities','Utilities') + '<h1>Settings</h1><form id="settings-form" class="panel">' +
        '<label>Trainer name<input name="name" maxlength="30" value="' + esc(state.settings.name) +
        '"></label><label><input name="motion" type="checkbox"' + (state.settings.motion ? ' checked' : '') +
        '> Animate creatures in the sanctuary</label><label><input name="reminders" type="checkbox"' +
        (state.settings.reminders ? ' checked' : '') + '> Show task reminders while Pocket Stable is open</label><button>Save settings</button></form>'+appearancePanel(state.settings)+'<section class="panel"><h2>Display</h2>'+fullscreenButton('site')+'</section><p class="settings-patches"><a href="#updates">Patch notes · what on earth changed?</a></p>';
      break;
    case 'breed-guide': app.innerHTML=breedGuideView();break;
    case 'collection':
      app.innerHTML = back('utilities','Utilities') + '<h1>Collection</h1><p><a class="button secondary" href="#breed-guide">Breed guide · 44 creatures</a></p><div class="horse-grid">' +
        state.discovered.map(entry => {
          const [type,coat] = entry.split('|');
          return '<article class="horse-card">' + sprite({type,coat}) + '<strong>' + esc(type === 'Pony' ? 'Plain coat' : type) +
            '</strong><small>' + esc(coat) + '</small></article>';
        }).join('') + '</div><section class="panel coat-preview"><h2>Sprite preview</h2>' +
        '<div class="form-grid"><label>Type<select id="preview-type">' +
        TYPES.map(type => choice(type,type === 'Pony' ? 'Plain' : type,previewHorse.type)).join('') +
        '</select></label><label>Breed<select id="preview-breed">' +
        breedChoices(previewHorse.breed) +
        '</select></label><label><input type="checkbox" id="preview-foal"' +
        (previewHorse.foal ? ' checked' : '') + '> Foal</label><button data-action="random-color">Roll a color</button></div>' +
        '<p class="detail">' + previewHorse.coat + '</p><div class="pose-preview">' +
        Object.entries({idle:'Idle',walk:'Walk',run:'Run',strokeA:'Swim'})
        .map(([pose,label]) => '<div>' + sprite(previewHorse,pose) + '<small>' + label + '</small></div>').join('') +
        '</div>'+spriteSettings()+'</section>';
      break;
    case 'save':
      app.innerHTML = back('utilities','Utilities') + '<h1>Save data</h1><section class="panel"><p>Progress saves in this browser. Keep a copy to move your creatures or restore them later.</p>' +
        '<button data-action="export">Export creature save</button><form id="import-form"><label>Import a creature save<input name="file" type="file" accept=".json,application/json" required></label>' +
        '<button class="secondary">Import</button></form></section>';
      break;
    default: app.innerHTML=critterUI.view('stable');critterUI.mount('stable');
  }
  fullscreen.sync();
}
function syncTaskEditor() {
  const form = getEditor();
  if (!form) return;
  const repeat = form.elements.repeat.value;
  form.querySelectorAll('[data-schedule]').forEach(el => {
    el.hidden = !el.dataset.schedule.split(' ').includes(repeat);
  });
  const inputs = form.elements;
  const quote = taskBudget({repeat, difficulty:+inputs.difficulty.value, avoidance:+inputs.avoidance.value,
    target:Math.max(1,+inputs.target.value), from:+inputs.from.value, to:+inputs.to.value});
  form.querySelector('#reward-quote').textContent = quote + ' coins ' + (repeat === 'shift' ? 'per shift' : 'on completion');
}
function taskFromForm(form, group) {
  const fd = new FormData(form), old = editor.task;
  const schedule = {
    repeat:fd.get('repeat'), every:clamp(Number(fd.get('every')) || 1, 1, 365),
    from:clamp(Number(fd.get('from')), 0, 23), to:clamp(Number(fd.get('to')), 1, 24),
    weekdays:fd.getAll('weekdays').map(Number), start:fd.get('start') || dateKey(),
  };
  if (['weekdays','shift'].includes(schedule.repeat) && !schedule.weekdays.length) throw new Error('Choose at least one day.');
  if (schedule.repeat === 'shift' && schedule.to === schedule.from) throw new Error('Choose different shift start and end hours.');
  const title = fd.get('title').trim();
  if (!title) throw new Error('Enter a task name.');
  return {
    ...schedule, id:old?.id || uid(), group, list:fd.get('list'), title, kind:fd.get('kind'),
    notes:fd.get('notes').trim(), steps:fd.get('steps').split('\n').map(s => s.trim()).filter(Boolean),
    target:clamp(Number(fd.get('target')) || 1, 1, 100), dueDate:fd.get('dueDate'), reminder:fd.get('reminder'),
    difficulty:Number(fd.get('difficulty')), avoidance:Number(fd.get('avoidance')), progress:old?.progress || {},
  };
}
function completeTask(id, starting) {
  const t = state.tasks.find(task => task.id === id);
  const period = t && taskPeriod(t);
  if (!t || !period || !taskDue(t)) return;
  const progress = t.progress[period] ??= {};
  const count = progress.count || 0;
  if (count >= t.target || (starting && (count || progress.started))) return;
  const total = taskBudget(t);
  const hour = (new Date().getHours() - t.from + 24) % 24;
  const payout = t.repeat === 'shift' ? Math.floor(total * (hour+1) / shiftHours(t)) -
    Math.floor(total * hour / shiftHours(t)) : total;
  if (starting) progress.started = true;
  else progress.count = count + 1;
  const targetAward = starting ? 1 : Math.max(1, Math.floor(payout * progress.count / t.target));
  const award = Math.max(0,targetAward - (progress.paid || 0));
  progress.paid = (progress.paid || 0) + award;
  if (!starting && progress.count === t.target) {
    if (state.daily?.date !== dateKey()) state.daily = {date:dateKey(), count:0, claimed:false};
    state.daily.count++;
    const bloom=completeBrainTask(state);
    if(bloom.milestone)advance(state.critters,Date.now(),brainLevel(state.player));
    if(bloom.milestone){state.coins+=award;save();tell('✿ Brain garden bloomed! Level '+brainLevel(state.player)+' · +'+(award+1)+' '+(award+1===1?'coin':'coins'));render();return;}
  }
  if (award) addCoins(award);
  else { save(); tell('Progress saved'); }
  render();
}
function checkReminders() {
  if (!state.settings.reminders || document.hidden || notice.textContent) return;
  const now = new Date();
  const time = [now.getHours(),now.getMinutes()].map(n => String(n).padStart(2,'0')).join(':');
  const task = state.tasks.find(t => taskPeriod(t,now) && taskDue(t,now) &&
    (taskProgress(t,now).count || 0) < t.target &&
    (t.repeat === 'shift' ? now.getMinutes() === Number((t.reminder || '00:00').slice(-2)) : t.reminder === time) &&
    (t.repeat !== 'once' || (t.dueDate || t.start) === dateKey(now)) &&
    !reminded.has(t.id + dateKey(now) + time));
  if (task) {
    reminded.add(task.id + dateKey(now) + time);
    tell('Task reminder · ' + task.title);
  }
}
const reminded = new Set();

function showMemory(round) {
  round.phase = 'show';
  if (round.key === 'trail') {
    round.sequence.forEach((tile,i) => setTimeout(() => {
      if (game !== round) return;
      round.lit = tile;
      render();
      setTimeout(() => {
        if (game === round && round.phase === 'show' && round.lit === tile) { round.lit = -1; render(); }
      }, Math.round(round.flashMs * .8));
    }, i * round.flashMs));
  }
  render();
  const duration=round.showMs??(round.key==='trail'?round.sequence.length*round.flashMs:round.flashMs*3.2);
  setTimeout(() => {
    if (game !== round) return;
    round.phase = 'play';
    render();
  }, duration);
}
let mazeTimer=null;
function updateMazeBoard(round){
 const board=document.getElementById('maze-grid');if(!board||game!==round)return;
 board.setAttribute('aria-label',mazeLabel(round));
 for(let i=0;i<round.grid.length;i++){
  const cell=mazeCell(round,i),node=board.children[i];
  if(node.className!==cell.cls)node.className=cell.cls;
  if(node.textContent!==cell.text)node.textContent=cell.text;
 }
 const diamonds=document.getElementById('maze-diamonds');if(diamonds)diamonds.textContent='Diamonds '+round.collected.length+' / '+round.checkpoints.length;
 const status=document.getElementById('maze-status');if(status)status.textContent=round.direction?'Moving '+round.direction:'Choose a direction';
 document.querySelectorAll('[data-action="maze-direction"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.direction===round.direction)));
}
function stopMaze(refresh=false){
 clearTimeout(mazeTimer);mazeTimer=null;
 if(game?.key==='maze'){game.direction=null;if(refresh)updateMazeBoard(game);}
}
function steerMaze(direction){
 const round=game;
 if(round?.key!=='maze'||round.phase!=='play'||page()[0]!=='rewards'||document.hidden||!Object.hasOwn(MAZE_DIRECTIONS,direction))return;
 if(round.direction===direction&&mazeTimer!==null)return;
 stopMaze();round.direction=direction;
 function step(){
  mazeTimer=null;
  if(game!==round||round.phase!=='play'||page()[0]!=='rewards'||document.hidden||round.direction!==direction){round.direction=null;return;}
  const outcome=mazeStep(round,direction);
  if(outcome==='win'){stopMaze();finishGame();return;}
  if(outcome==='continue')mazeTimer=setTimeout(step,MAZE_STEP_MS);
  else round.direction=null;
  updateMazeBoard(round);save();
 }
 step();
}
document.addEventListener('keydown',event=>{
 if(game?.key!=='maze'||game.phase!=='play'||page()[0]!=='rewards'||event.altKey||event.ctrlKey||event.metaKey)return;
 const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[event.key];
 if(dir){event.preventDefault();if(!event.repeat)steerMaze(dir);}
 else if(event.key===' '&&!event.target.closest?.('button')){event.preventDefault();stopMaze(true);}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMaze(true)});
function finishGame() {
  if(!game||!recordGameClear(state,game))return;
  const leveled=recordBrainGame(state,game.earnedXP);
  if(leveled)advance(state.critters,Date.now(),brainLevel(state.player));
  addCoins(1);
  tell((leveled?'Keeper level '+brainLevel(state.player)+'! · ':'')+'+'+game.earnedXP+' keeper XP · +1 coin'+(game.multiplier===2?' · 2× streak bonus!':''));
  render();
}
function gameAction(index) {
  if (!game) return;
  const round = game;
  const outcome = playMove(round,index);
  if (outcome === 'win') return finishGame();
  if (outcome === 'wrong' || outcome === 'show-again' || outcome === 'hide-pair') {if(recordGameMistake(state,round))save();}
  if (outcome === 'wrong') tell('Try another choice.');
  if (outcome === 'show-again') showMemory(round);
  if (outcome === 'hide-pair') setTimeout(() => {
    if (game !== round) return;
    round.moves = [];
    render();
  }, 660);
  render();
}

function beginCourse(rank, focus) {
  const horse = active();
  if (!horse) return tell('Move a horse to the Pen before entering a course.');
  if (rank > 1 && !state.ranks[rank-1]) return;
  course = makeCourse(horse,rank,focus);
  result = null;
  open('course');
  let previous = performance.now();
  const current = course;
  function animate(now) {
    if (course !== current) return;
    tickCourse(current,(now-previous)/1000);
    previous = now;
    renderCourseMotion(current);
    if (current.done) finishCourse();
    else requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
function renderCourseMotion(course) {
  const scene = document.getElementById('course-scene');
  if (!scene) return;
  const player = course.racers[0];
  const span = trackLength(course);
  const windowSize = Math.min(span, Math.max(76, scene.clientWidth / 4.5));
  const camera = clamp(player.distance + 12 - windowSize*.36, 0, span-windowSize);
  scene.style.setProperty('--world-width', (100*span/windowSize) + '%');
  scene.style.setProperty('--camera', (-100*camera/span) + '%');
  scene.style.setProperty('--land-pan', (-camera*1.55) + 'px');
  const leading = Math.max(...course.racers.map(r => r.distance));
  const distance = document.getElementById('course-distance');
  const distanceLabel = Math.floor(player.distance) + ' / ' + course.total + ' m';
  if (distance.textContent !== distanceLabel) distance.textContent = distanceLabel;
  const status = document.getElementById('course-status');
  const event = course.events[0] || 'On course';
  if (status.textContent !== event) status.textContent = event;
  for (const [i,racer] of course.racers.entries()) {
    const node = document.getElementById('lane-' + i);
    // Playback changes travel and course timing while the gait remains readable.
    const pose = racePose(racer,course.time / Math.sqrt(course.speed));
    if (node.dataset.pose !== pose) {
      setSpritePose(node.firstElementChild,pose);
      node.dataset.pose = pose;
    }
    node.style.left = trackPosition(course,racer.distance) + '%';
    node.style.setProperty('--lift',(racer.jump ? -22*Math.sin(Math.PI*racer.jump/.55) : 0) + 'px');
    node.classList.toggle('in-water',racer.terrain === 'water' && !racer.jump);
    node.classList.toggle('stumbling',racer.stumble > 1.05);
    document.getElementById('map-' + i).style.left = (100*racer.distance/course.total) + '%';
    const gap = document.getElementById('lane-gap-' + i);
    const behind = Math.round(leading-racer.distance);
    const label = racer.finish !== null ? 'Finished' : !course.rank ? '' : behind ? '−' + behind + ' m' : 'Lead';
    if (gap.textContent !== label) gap.textContent = label;
  }
}
function finishCourse() {
  if (!course) return;
  const {rank,focus,events} = course, horse = course.racers[0].horse;
  const {place,distance} = courseResult(course);
  let xp = Math.round(distance * (1 + horse.temperament / 250) * (rank ? 1.12 : 1));
  const coins = distance ? Math.round(distance / (rank && place === 1 ? 5 : 12)) : 0;
  let gain = 0;
  if (!rank && distance >= 20) {
    const old = horse.training[focus];
    const effort = Math.round(distance / (45 + horse.temperament / 2));
    horse.training[focus] = Math.max(old, Math.min(statCap(horse) - horse.potential[focus],old + effort));
    gain = horse.training[focus] - old;
  }
  if (rank && place === 1) {
    state.wins++;
    state.ranks[rank] = (state.ranks[rank] || 0) + 1;
  }
  horse.xp += xp;
  state.coins += coins;
  result = {rank,focus,place,distance,xp,coins,gain,horse,events};
  course = null;
  save();
  open('results');
}
function relocateHorse(horse, release = false) {
  if (!horse) return;
  const next = horse.place === 'stable' ? 'pen' : 'stable';
  if (!release && space(state,next) <= 0) return tell('The ' + next + ' is full.');
  if (release && (state.horses.length <= 1 || !confirm('Set ' + horse.name + ' free?'))) return;
  if (release) {
    state.ancestors ??= {};
    state.ancestors[horse.id] = {id:horse.id, name:horse.name, type:horse.type};
    state.horses = state.horses.filter(h => h !== horse);
  } else horse.place = next;
  state.active = activeHorse(state)?.id || null;
  save();
  if (release) open('herd');
  else render();
}
const arrivalPlace = horse => horse.place === 'stable' ? 'Stable storage' : 'the Pen';

function approachHorse() {
  const pony = wild?.selected;
  if (!pony) return;
  if (state.treats < 1) return tell('Earn coins from Tasks, then buy a treat in the Treat shop.');
  if (!space(state,'pen') && !space(state,'stable')) return tell('Your pen and stable are full.');
  state.treats--;
  wild.herd = wild.herd.filter(h => h !== pony);
  wild.selected = null;
  if (Math.random() < (pony.type === 'Pony' ? .85 : .65)) {
    addHorse(state,pony);
    save();
    open('horse/' + pony.id);
    tell(pony.name + ' joined ' + arrivalPlace(pony) + '.');
  } else { save(); render(); tell('The ' + typeName(pony).toLowerCase() + ' wandered off.'); }
}
function exportSave() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)], {type:'application/json'}));
  const link = Object.assign(document.createElement('a'),{href:url,download:'pocket-stable-creature-save.json'});
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),60000);
}

document.addEventListener('click', event => {
  const appearanceButton=event.target.closest('[data-appearance-action]');
  if(appearanceButton){try{appearanceAction(state.settings,appearanceButton.dataset.appearanceAction,document.getElementById('palette-name')?.value);save();render();}catch(error){tell(error.message);}return;}
  const tile = event.target.closest('[data-move]');
  if (tile) return gameAction(+tile.dataset.move);
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const {action,id,key,rank,speed,easy,mode} = button.dataset;
  const [route,arg] = page();
  switch (action) {
    case 'task-edit':
      editor = {task:state.tasks.find(t => t.id === id)};
      render();
      getEditor()?.elements.title.focus();
      return;
    case 'task-close': editor = null; break;
    case 'task-delete':
      if (!confirm('Delete this task?')) return;
      state.tasks = state.tasks.filter(t => t.id !== id); editor = null; save(); break;
    case 'task-done': return completeTask(id,false);
    case 'task-start': return completeTask(id,true);
    case 'fullscreen-toggle': fullscreen.toggle(button.dataset.screen);return;
    case 'maze-direction': steerMaze(button.dataset.direction);return;
    case 'maze-stop': stopMaze(true);return;
    case 'game-mode':
      if(!Object.hasOwn(GAME_MODES,mode))return;
      stopMaze();
      state.settings.brainDifficulty=mode;game=null;save();break;
    case 'game': {
      if (!Object.hasOwn(GAMES,key)) return;
      const selected=gameMode(mode||state.settings.brainDifficulty);
      stopMaze();game=makeGame(key,Math.max(1,gameProgress(state,key,selected).rating-(easy?50:0)),Math.random,selected);
      break;
    }
    case 'games-back': stopMaze();game = null; break;
    case 'daily-quest':
      if (state.daily?.date !== dateKey() || state.daily.count < 3 || state.daily.claimed) return;
      state.daily.claimed = true; addCoins(3); break;
    case 'sort-start': if(sortPhase(game,'start'))render();return;
    case 'sort-review': if(sortPhase(game,'review'))render();return;
    case 'game-start': if (game?.phase === 'ready'&&['memory','trail'].includes(game.key)) return showMemory(game); return;
    case 'game-check':
      if (game?.phase !== 'play' || game.key !== 'memory') return;
      if (game.sequence.length === game.moves.length && game.moves.every(i => game.sequence.includes(i))) return finishGame();
      if(recordGameMistake(state,game))save(); game.moves = []; showMemory(game); return;
    case 'break-done':
      state.activity ??= {};
      if (state.activity[id] === dateKey()) return;
      state.activity[id] = dateKey(); addCoins(1); break;
    case 'approach': wild.selected = wild.herd.find(h => h.id === id); break;
    case 'visit-again': wild = null; break;
    case 'catch-horse': return approachHorse();
    case 'activate': {
      const h = horseById(arg);
      if (h?.place === 'pen') { state.active = h.id; save(); open('stable'); return; }
      break;
    }
    case 'feed-horse': {
      const horse = horseById(arg);
      if (!horse || state.treats < 1) return tell('You need a pony treat.');
      state.treats--; horse.xp += 5; save(); tell('+5 horse XP'); break;
    }
    case 'adopt-shetland': {
      if (state.shetlandAdopted) return;
      const shetland = {...newHorse('Pony',undefined,Math.random,'Shetland'), ...createCoat('Bay')};
      if (!addHorse(state,shetland)) return tell('Make room in your herd to adopt the Shetland Pony.');
      state.shetlandAdopted = true;
      save(); tell(shetland.name + ' joined ' + arrivalPlace(shetland) + '.'); return open('horse/' + shetland.id);
    }
    case 'suggest-name': {
      const field = document.querySelector('#rename-form input[name="name"]');
      if (field) { field.value = randomHorseName(state.horses); field.focus(); }
      return;
    }
    case 'move-horse': return relocateHorse(horseById(arg));
    case 'release': return relocateHorse(horseById(arg),true);
    case 'start-race': return beginCourse(Number(rank));
    case 'pace':
      if (!course || ![1,2,3,5].includes(Number(speed))) return;
      course.speed = Number(speed);
      button.parentElement.querySelectorAll('[data-speed]').forEach(b =>
        b.setAttribute('aria-pressed',String(b === button)));
      return;
    case 'finish-course':
      if (course?.rank) { course = null; open('fun'); return; }
      return finishCourse();
    case 'feed-result':
      if (!result || result.fed || state.treats < 1) return tell('You need a pony treat.');
      result.fed = true; state.treats--; result.horse.xp += 5; save(); tell('+5 horse XP'); break;
    case 'random-color': {
      previewHorse = {...previewHorse, ...createCoat(wildCoat())};
      break;
    }
    case 'hybrid-reroll': generateHybrid();break;
    case 'hybrid-random-all': hybridParents=[null,null];generateHybrid();break;
    case 'hybrid-pose': if(Object.hasOwn(HYBRID_MOTIONS,button.dataset.pose)){hybridMotion=button.dataset.pose;hybridMotionStart=performance.now();}break;
    case 'hybrid-mutate': simulateHybridMutation();break;
    case 'hybrid-random-parent': changeHybridParent(Number(button.dataset.parent));break;
    case 'hybrid-flag': return flagHybrid();
    case 'hybrid-copy': {const field=document.getElementById('hybrid-diagnostic');if(field){field.select();if(navigator.clipboard?.writeText)navigator.clipboard.writeText(field.value).then(()=>tell('Hybrid variables copied.')).catch(()=>tell('Variables selected. Copy them from the field.'));else tell('Variables selected. Copy them from the field.');}return;}
    case 'reset-sprite': previewHorse.appearance={};previewHorse.morphology={};previewAdvanced=true;break;
    case 'copy-friend': {const code=friendCode(state.player,state.settings.name);if(navigator.clipboard?.writeText)navigator.clipboard.writeText(code).then(()=>tell('Friend card copied!')).catch(()=>{document.getElementById('friend-code')?.select();tell('Select and copy your friend card.')});else{document.getElementById('friend-code')?.select();tell('Select and copy your friend card.')}return;}
      case 'remove-friend': state.player.friends=state.player.friends.filter(f=>f.id!==button.dataset.id);save();break;
      case 'export': return exportSave();
    default: return;
  }
  render();
});

document.addEventListener('change', event => {
  const el = event.target;
  if(el.dataset.appearance||el.dataset.appearanceColor){updateAppearance(state.settings,el.dataset.appearance||el.dataset.appearanceColor,el.value);save();render();return;}
  const [route] = page();
  if (el.id === 'list-filter') { groupList[route] = el.value; render(); }
  if (el.id === 'preview-type') { previewHorse.type = el.value; render(); }
  if (el.id === 'preview-breed') { previewHorse.breed = el.value; previewHorse.appearance={};previewHorse.morphology={}; render(); }
  if(el.dataset.previewTrait){const slot=el.dataset.previewTrait;previewHorse.appearance??={};if(el.value==='')delete previewHorse.appearance[slot];else previewHorse.appearance[slot]=el.value==='none'?null:el.value;previewAdvanced=true;render();}
  if(el.dataset.previewGene){previewHorse.morphology??={};previewHorse.morphology[el.dataset.previewGene]=Number(el.value);previewAdvanced=true;render();}
  if (el.id === 'preview-foal') { previewHorse.foal = el.checked; render(); }
  if(el.dataset.hybridParent!==undefined){changeHybridParent(Number(el.dataset.hybridParent),el.value);render();}
  if(el.dataset.hybridType!==undefined){changeHybridParentType(Number(el.dataset.hybridType),el.value);render();}
  if (el.id === 'herd-sort') { herdSort = el.value; render(); }
  if (el.form?.id === 'task-form') syncTaskEditor();
  if (el.hasAttribute('data-step')) {
    const t = state.tasks.find(task => task.id === el.dataset.id), period = t && taskPeriod(t);
    if (!t || !period || !taskDue(t)) return;
    const data = t.progress[period] ??= {};
    const index = +el.dataset.step;
    const steps = new Set(data.steps || []);
    if (el.checked) steps.add(index); else steps.delete(index);
    data.steps = [...steps];
    if (el.checked && !data.started && !data.count) completeTask(t.id,true);
    else save();
  }
});

document.addEventListener('submit', async event => {
  event.preventDefault();
  const [route,arg] = page();
  const form = event.target, fd = new FormData(form);
  try {
    switch (form.id) {
      case 'task-form': {
        const task = taskFromForm(form,route);
        state.tasks = [task,...state.tasks.filter(t => t.id !== task.id)];
        editor = null;
        break;
      }
      case 'list-form': {
        const name = fd.get('name').trim();
        if (!name || state.lists[route].includes(name)) throw new Error('Choose a new list name.');
        state.lists[route].push(name);
        groupList[route] = name;
        break;
      }
      case 'rename-form': {
        const horse = horseById(arg), name = fd.get('name').trim();
        if (!horse || !name) return;
        horse.name = name;
        break;
      }
      case 'breed-form': {
        if (!space(state,'pen') && !space(state,'stable')) throw new Error('Your herd is full.');
        const foal = breed(horseById(fd.get('mare')),horseById(fd.get('stallion')));
        if (!foal) throw new Error('Choose two eligible horses. Parents, offspring and siblings cannot be paired.');
        addHorse(state,foal);
        save(); tell(foal.name + ' was born and joined ' + arrivalPlace(foal) + '.'); return open('horse/' + foal.id);
      }
      case 'train-form': {
        const focus = fd.get('focus');
        if (STATS.includes(focus)) beginCourse(0,focus);
        return;
      }
      case 'friend-form': {const f=addFriend(state.player,fd.get('code'));tell(f.name+' added to your friend book.');break;}
      case 'settings-form':
        state.settings = {...state.settings,name:fd.get('name').trim(), motion:fd.has('motion'), reminders:fd.has('reminders')};
        break;
      case 'import-form': {
        const imported = loadCreatureSave(JSON.parse(await fd.get('file').text()));
        if (!confirm('Replace this browser’s creatures and tasks with the imported save?')) return;
        state = imported; lastSavedRaw=localStorage.getItem(STORE);externalSaveConflict=false; loadIssue = ''; result = null; wild = null; game = state.gameSession||null; break;
      }
      default: return;
    }
    save(); render();
  } catch (error) { tell(error.message || 'Could not complete that action.'); }
});

window.addEventListener('hashchange', () => {
  const [route] = page();
  if (route !== 'course') course = null;
  if (route !== 'rewards')stopMaze();
  editor = null;
  render(); save(); window.scrollTo(0,0);
});
let swipe;
app.addEventListener('touchstart', e => {
  swipe = homeRoutes.includes(page()[0]) && e.touches.length === 1 ? [e.touches[0].clientX,e.touches[0].clientY] : null;
},{passive:true});
let lastSwipe = 0;
app.addEventListener('touchend', e => {
  if (!swipe) return;
  const [x,y] = swipe, end = e.changedTouches[0];
  swipe = null;
  if (Math.abs(end.clientX - x) < 55 || Math.abs(end.clientY - y) > 42) return;
  const next = homeRoutes[homeRoutes.indexOf(page()[0]) + (end.clientX < x ? 1 : -1)];
  if (next) { lastSwipe = performance.now(); open(next); }
},{passive:true});
app.addEventListener('click', e => {
  if (lastSwipe && performance.now() - lastSwipe < 350) {
    e.preventDefault();
    e.stopPropagation();
  }
},true);

window.addEventListener('pagehide',save);
window.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
setInterval(checkReminders,15000);
setInterval(()=>critterUI.tick(),1000);
// Animate authored poses directly. Switching movement never changes genetics.
setInterval(()=>{
 if(document.hidden||state.settings?.motion===false||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const route=page()[0],t=performance.now();
 if(route==='horse-hybrids'){const node=document.querySelector('.hybrid-sprite .pony');setSpritePose(node,frameForMotion(hybridMotion,t-hybridMotionStart));}
 if(route==='location'||route==='catch')document.querySelectorAll('.wild-horse .pony').forEach((node,i)=>setSpritePose(node,frameForMotion('walk',t+i*190)));
},70);
render();
save();





