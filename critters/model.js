import {brainLevel,recordKeeperRace,recordKeeperTraining,KEEPER_RACE_XP,KEEPER_TRAINING_XP} from './player.js?v=023050';
import {GENE_CAP,PREVIOUS_GENE_CAP,normalizeGene,normalizeAnatomy,defaultAnatomy,founderAnatomy,childAnatomy,activeTraits,homesFor,childHomes,inheritedGene,familyCross,perfectGene,perfectUltimate,perfectedLine,inheritPerfectLine,ANATOMY_CATALOG,HOME_FAMILIES,HOME_IDS,BREED_ONLY} from './genetics.js?v=023045';
import {TERRAINS,coursePlan,buildTimeline,trainingXP,actionXP,activityCounts,courseDifficulty,relayPlan,relayTerrains,RELAY_TEAMS,COURSE_TYPES} from './racing2.js?v=023045';
export {COURSE_TYPES,GENE_CAP,familyCross,activeTraits,homesFor,perfectGene,ANATOMY_CATALOG,HOME_FAMILIES,HOME_IDS,BREED_ONLY};
export const ultimate=p=>perfectUltimate(p,STATS);
export const bloodline=p=>perfectedLine(p,STATS);
export const skillLevel=(p,k)=>Math.min(100,1+Math.max(0,Math.floor(p.training?.[k]||0)));
// Preserve the fractional trained level in existing saves. Only its XP units change.
export const SKILL_ROUND_XP=5;
export const CREATURE_XP_BASE=100,PREVIOUS_CREATURE_XP_BASE=30,XP_CURVE_VERSION=2;
const earlyXP=[0,0];
for(let lv=1;lv<=50;lv++)earlyXP[lv+1]=earlyXP[lv]+Math.max(Math.round(100*1.15**(lv-1)),Math.ceil(actionXP(lv)*(lv===1?20:23+1.5*(lv-2))));
const fiftyCost=earlyXP[51]-earlyXP[50],sumCubes=n=>(n*(n+1)/2)**2;
// Start at 100 XP; maintain at least 15% baseline growth and ensure effort rises
// with activity rewards, then cubic per-level growth to soften the endgame.
export const xpForLevel=lv=>{
 const n=Math.max(1,Math.floor(lv));
 return n<=51?earlyXP[n]:Math.min(Number.MAX_SAFE_INTEGER,earlyXP[51]+Math.round(fiftyCost*(sumCubes(n-1)-sumCubes(50))/50**3));
};
export const xpRequired=lv=>xpForLevel(lv+1)-xpForLevel(lv);
// A filled cap uses a fractional sentinel strictly below the next level.
const FULL_SKILL_FRACTION=.999999999;
export const skillXPRequired=lv=>xpRequired(Math.min(100,lv));
export const skillXPForLevel=lv=>actionXP(lv);
export const skillGainForLevel=lv=>skillXPForLevel(lv)/skillXPRequired(lv);
export const skillXPProgress=(p,k)=>{
 const cost=skillXPRequired(skillLevel(p,k)),fraction=(p.training?.[k]||0)%1;
 return fraction>=FULL_SKILL_FRACTION-1e-11?cost:Math.max(0,Math.min(cost-1,Math.round(fraction*cost)));
};
export const skillProgress=(p,k)=>Math.floor(skillXPProgress(p,k)/skillXPRequired(skillLevel(p,k))*100);
const roundSkill=x=>Math.round(x*1e9)/1e9;
export const UPDATE='Training & Bonding', SCHEMA=1, STORE='pocket-stable-creatures-v1', HOUR=3600000;
export const TRAITS=['runner','jumper','climber','flier','swimmer'];
export const TYPES={
 runner:{label:'Runner',hue:0,color:'#ce605b',part:'Long, slender running legs',benefit:'Speed & acceleration',drawback:'Less climbing grip'},
 jumper:{label:'Jumper',hue:115,color:'#77ad64',part:'Powerful hindquarters',benefit:'Jump power',drawback:'Higher energy use'},
 climber:{label:'Climber',hue:28,color:'#d39a57',part:'Gripping claws & flexible tail',benefit:'Climbing control',drawback:'Lower top speed'},
 flier:{label:'Flier',hue:282,color:'#a48bcf',part:'Feathered wings',benefit:'Air travel',drawback:'Wing drag & energy use'},
 swimmer:{label:'Swimmer',hue:214,color:'#6c9ece',part:'Webbed paws & paddle tail',benefit:'Swimming speed',drawback:'Less dry-land grip'}
};
export const COAT_RARITIES={natural:'Natural',wild:'Wild spectrum',opal:'Opaline',midnight:'Midnight',gold:'Sunburst'};
export const MARKINGS=['plain','blaze','socks','freckles','piebald','blanket','dapple','sable','countershaded','mask','saddle','roan','brindle','spotted','points','collar','marbled','tipped','tobiano','overo','mealy','dorsal','mottled','ringtail','eartips','two-tone','fawn','rosettes','fox','raccoon','badger','otter','tabby','tortoiseshell','feather-tips'];
export const MARKING_LABELS={plain:'Solid',blaze:'Face blaze',socks:'Socks',freckles:'Freckles',piebald:'Piebald',blanket:'Spotted blanket',dapple:'Dapple',sable:'Sable',countershaded:'Pale belly',mask:'Face mask',saddle:'Saddle',roan:'Roan',brindle:'Brindle',spotted:'Spotted',points:'Dark points',collar:'White collar',marbled:'Marbled',tipped:'Pale tips',tobiano:'Tobiano',overo:'Overo',mealy:'Mealy muzzle',dorsal:'Dorsal stripe',mottled:'Mottled',ringtail:'Ringed tail',eartips:'Dark ear tips','two-tone':'Two-tone',fawn:'Fawn spots',rosettes:'Leopard rosettes',fox:'Fox markings',raccoon:'Raccoon markings',badger:'Badger face',otter:'Otter bib',tabby:'Tabby stripes',tortoiseshell:'Tortoiseshell','feather-tips':'Feather tips'};
export const STATS=['speed','acceleration','jump','climb','fly','swim','endurance','focus','recovery'];
export const STAT_LABELS={speed:'Speed',acceleration:'Acceleration',jump:'Jump power',climb:'Grip',fly:'Flight',swim:'Swim speed',endurance:'Endurance',focus:'Focus',recovery:'Recovery'};
export const STAGES=['baby','adult','evolved','ascended'],DURATIONS={baby:24*HOUR},EGG_TIME=12*HOUR,SLOTS=12,PARTY=6;
export const TREAT_PACKS=Object.freeze([1,10,25]);
const TREAT_PRICES=Object.freeze({1:1,10:8,25:20});
export const treatPackPrice=quantity=>TREAT_PACKS.includes(quantity)?TREAT_PRICES[quantity]:null;
export function buyTreatPack(state,quantity){
 if(!TREAT_PACKS.includes(quantity))throw Error('Choose 1, 10 or 25 treats.');
 const price=treatPackPrice(quantity);
 if(!Number.isFinite(state?.coins)||state.coins<price)throw Error('You need '+price+' coins.');
 if(!Number.isFinite(state.treats)||state.treats<0||state.treats+quantity>Number.MAX_SAFE_INTEGER)throw Error('Your treat balance is invalid or full.');
 state.coins-=price;state.treats+=quantity;
 return {quantity,price,coins:state.coins,treats:state.treats};
}
export const HATCH_SUPPLIES=Object.freeze({
  wrap:{label:'Warm wrap',symbol:'☀',currency:'treats',price:2,hours:1,description:'A little extra warmth.'},
  sunstone:{label:'Sunstone',symbol:'✦',currency:'coins',price:5,hours:3,description:'Stores a few hours of sunshine.'},
  crystal:{label:'Hatching crystal',symbol:'◆',currency:'coins',price:12,hours:6,description:'A powerful burst of incubation warmth.'}
});
export const SUPPLY_LIMIT=999;
export const supplyCount=(d,key)=>Object.hasOwn(HATCH_SUPPLIES,key)?Math.floor(num(d?.hatchSupplies?.[key],0,0,SUPPLY_LIMIT)):0;
export const STAGE_LABELS={baby:'Baby',adult:'Adult',evolved:'Evolution I',ascended:'Evolution II'};
export const EVOLUTION_LEVELS={evolved:50,ascended:100};
export const isMature=p=>!!p&&STAGES.includes(p.stage)&&p.stage!=='baby';
export const HABITATS=TERRAINS;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),cap=s=>s[0].toUpperCase()+s.slice(1);
const num=(x,d,a,b)=>Number.isFinite(x)?clamp(x,a,b):d;
const id=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+'-'+Date.now().toString(36);
const random=(a,b,rng=Math.random)=>a+(b-a)*rng();
const choice=(a,rng=Math.random)=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
const sorted=t=>TRAITS.filter(x=>t?.includes(x));
const names=['Pip','Moss','Pebble','Fern','Clover','Poppy','Lark','Juniper','Bramble','Wren','Dew','Tansy','Maple','Aster','Fable','Sprout','Echo','Opal','Sunny','Mica','Nova','Briar','Cricket','Cedar','River','Ripple'];
export const specialtyKey=t=>sorted(t).join('+');
export function mixedHue(a,b,t=.5){return ((a+(((b-a+540)%360)-180)*t)%360+360)%360}
export function traitHue(t){return t.map(x=>TYPES[x].hue).reduce((a,b,i)=>i?mixedHue(a,b,1/(i+1)):b,0)}
export function randomCoat(traits,rng=Math.random){
 const base=traitHue(traits),range=traits.length===1?22:28;
 return {hue:(base+random(-range,range,rng)+360)%360,saturation:random(.36,.78,rng),shade:random(-.18,.18,rng),marking:rng()<.20?'plain':choice(MARKINGS.slice(1),rng)};
}
export const GEAR={
 shoes:{name:'Trail boots',price:22,stat:'speed',bonus:5},
 springs:{name:'Jump wraps',price:24,stat:'jump',bonus:7},
 harness:{name:'Endurance harness',price:25,stat:'endurance',bonus:7},
 band:{name:'Focus band',price:20,stat:'focus',bonus:6},
 fins:{name:'Swim fins',price:24,stat:'swim',bonus:7},
 feather:{name:'Flight harness',price:26,stat:'fly',bonus:6}
};
const personalityKeys=['temperament','confidence','trainability'];
export const personalityOf=p=>Object.fromEntries(personalityKeys.map(k=>[k,Math.round(num(p?.personality?.[k],50,0,100))]));
export function personalityLabels(p){
 const {temperament,confidence,trainability}=personalityOf(p);
 return [temperament>65?'Calm':temperament<35?'Spirited':'Even-tempered',confidence>65?'Bold':confidence<35?'Cautious':'Steady',trainability>65?'Quick learner':trainability<35?'Independent':'Adaptable'];
}
const recordKeys=['races','wins','seconds','thirds','rounds','jumps','stumbles','championships','wildCaught'];
export const WIN_HISTORY_LIMIT=100;
const winKeys={format:['1','2','3'],course:Object.keys(COURSE_TYPES),terrain:Object.keys(HABITATS)};
const winCounts=raw=>Object.fromEntries(Object.entries(winKeys).map(([category,keys])=>[category,Object.fromEntries(keys.map(k=>[k,Math.floor(num(raw?.[category]?.[k],0,0,1e9))]).filter(([,n])=>n>0))]));
const cleanWin=w=>w&&[1,2,3].includes(w.size)&&Object.hasOwn(COURSE_TYPES,w.kind)&&Object.hasOwn(HABITATS,w.habitat)?{
 at:Math.floor(num(w.at,0,0,Date.now())),size:w.size,kind:w.kind,habitat:w.habitat,
 level:Math.floor(num(w.level,1,1,1e9)),leg:Math.floor(num(w.leg,1,1,w.size)),
 time:Math.round(num(w.time,0,0,Number.MAX_SAFE_INTEGER)),teamTime:Math.round(num(w.teamTime,0,0,Number.MAX_SAFE_INTEGER)),
 tier:typeof w.tier==='string'?w.tier:null,heat:Math.floor(num(w.heat,0,0,3))
}:null;
export const recordsOf=p=>({...Object.fromEntries(recordKeys.map(k=>[k,Math.floor(num(p?.records?.[k],0,0,1e9))])),best:p?.records?.best&&typeof p.records.best==='object'?Object.fromEntries(Object.entries(p.records.best).filter(([k,v])=>Number.isFinite(v)&&v>=0).slice(0,120)):{},winCounts:winCounts(p?.records?.winCounts),winHistory:Array.isArray(p?.records?.winHistory)?p.records.winHistory.slice(-WIN_HISTORY_LIMIT).map(cleanWin).filter(Boolean):[]});
function awardRaceWin(r,race,entry){
 r.wins++;
 const win=cleanWin({at:Date.now(),size:race.size,kind:race.kind,habitat:entry.habitat,level:race.level,leg:entry.leg+1,time:entry.finishMs,teamTime:race.playerMs,tier:race.tier||null});
 if(!win)return;
 for(const [category,key] of [['format',String(win.size)],['course',win.kind],['terrain',win.habitat]])r.winCounts[category][key]=(r.winCounts[category][key]||0)+1;
 r.winHistory.push(win);r.winHistory=r.winHistory.slice(-WIN_HISTORY_LIMIT);
}
export function achievements(p){
 const r=recordsOf(p),out=[];
 if(r.races>=1)out.push('First race');if(r.wins>=1)out.push('Blue ribbon');if(r.wins>=10)out.push('Track veteran');
 if(r.rounds>=10)out.push('Dedicated trainee');if(r.jumps>=25)out.push('Skyward paws');
 if(r.championships>=1)out.push('Relay champion');if(r.wildCaught)out.push('Wild spirit');
 if(p.coatRarity&&p.coatRarity!=='natural')out.push('Rare coat');
 if(STATS.some(k=>skillLevel(p,k)>=50))out.push('Skill master');if(level(p)>=100)out.push('Ascended legend');
 return out;
}
export function gearEligible(p,key){return Object.hasOwn(GEAR,key)&&(key!=='feather'||activeTraits(p).includes('flier'));}
export function equipGear(state,p,key){
 if(!p||!state.critters.pets.includes(p))throw Error('Choose an owned creature.');
 if(key==='none'){p.gear=null;return 0;}
 if(!gearEligible(p,key))throw Error('This gear requires functional wings.');
 p.gearOwned=[...new Set((p.gearOwned||[]).filter(k=>Object.hasOwn(GEAR,k)))];
 let cost=0;if(!p.gearOwned.includes(key)){
   cost=GEAR[key].price;if(state.coins<cost)throw Error('Not enough coins.');
   state.coins-=cost;p.gearOwned.push(key);
 }
 p.gear=key;return cost;
}
export const TRAIN_ALL='all-skills';
export const normalizeTrainingRoster=(d,ids)=>[...new Set((Array.isArray(ids)?ids:[]).filter(id=>d.party.includes(id)&&d.pets.some(p=>p.id===id&&isMature(p))))].slice(0,PARTY);
export function trainingKeyFor(d,ids){
 const list=normalizeTrainingRoster(d,ids);
 if(list.length<=1)return list[0]||'all';
 if(list.length===d.party.filter(id=>d.pets.some(p=>p.id===id&&isMature(p))).length)return 'all';
 return 'group:'+JSON.stringify([...list].sort());
}
const validTrainingKey=(d,key)=>{
 if(key==='all'||d.pets.some(p=>p.id===key))return true;
 if(typeof key!=='string'||!key.startsWith('group:'))return false;
 try{const ids=JSON.parse(key.slice(6));return Array.isArray(ids)&&ids.length>=2&&ids.length<=PARTY&&new Set(ids).size===ids.length&&ids.every(id=>typeof id==='string'&&d.pets.some(p=>p.id===id))&&key==='group:'+JSON.stringify([...ids].sort());}catch{return false;}
};
export const trainingPreferences=(d,key)=>{const q=d.trainingPrefs?.[key];return {skill:(STATS.includes(q?.skill)||q?.skill===TRAIN_ALL)?q.skill:'speed',auto:q?.auto!==false,stopAtCap:q?.stopAtCap!==false};};
export function saveTrainingPreferences(d,key,prefs){if(!validTrainingKey(d,key))return;d.trainingPrefs??={};d.trainingPrefs[key]=trainingPreferences({trainingPrefs:{[key]:prefs}},key);}
export const trainingRound=(d,key)=>Math.floor(num(d.trainingRounds?.[key],1,1,100000));
export function setTrainingRound(d,key,round){if(!validTrainingKey(d,key))return;d.trainingRounds??={};d.trainingRounds[key]=trainingRound({trainingRounds:{[key]:round}},key);}
const expeditionData=()=>({visits:{},catches:{},habitat:null,encounters:[],deep:false});
export function defaultCritterData(){return {version:SCHEMA,pets:[],eggs:[],hatchSupplies:Object.fromEntries(Object.keys(HATCH_SUPPLIES).map(k=>[k,0])),discovered:[],party:[],active:null,adopted:false,habitat:'meadow',raceWins:0,best:{},flags:[],npcPool:[],breeder:null,trainingRoster:null,trainingPrefs:{},trainingRounds:{all:1},exploration:expeditionData(),tournamentHistory:[],raceSession:null,raceBatch:null,raceHistory:[],raceLedger:{fees:0,payouts:0,refunds:0},raceSettings:null,breedingPreview:null}}
// Convert old XP units once per creature, preserving the old level and its
// progress. An exact old ceiling remains an exact ceiling in the new units.
function normalizeCreatureXP(p){
 const xp=num(p.xp,0,0,Number.MAX_SAFE_INTEGER);
 if(p.xpCurveVersion===XP_CURVE_VERSION&&p.xpCurveBase===CREATURE_XP_BASE)return Math.floor(xp);
 const base=p.xpCurveBase===CREATURE_XP_BASE?CREATURE_XP_BASE:PREVIOUS_CREATURE_XP_BASE;
 const lv=1+Math.floor(Math.sqrt(xp/base)),floor=base*(lv-1)**2,cost=base*(2*lv-1);
 return xp===floor+cost-1?xpForLevel(lv+1)-1:Math.min(xpForLevel(lv+1)-1,xpForLevel(lv)+Math.floor((xp-floor)/cost*xpRequired(lv)));
}
// Cap only inherited values. Preserve each creature's trained levels, XP and lineage proof.
function geneFields(p){
 return {geneCap:GENE_CAP,potential:Object.fromEntries(STATS.map(k=>[k,normalizeGene(p.potential?.[k]??(k==='recovery'?p.potential?.endurance:undefined),p.geneCap??PREVIOUS_GENE_CAP)]))};
}
function normalizeRaceGenes(session){
 // Keep purchased/started course timelines, placements and rewards exactly as saved.
 const entry=e=>e?.p?{...e,p:{...e.p,...geneFields(e.p)}}:e;
 return {...session,entries:session.entries.map(entry),...(Array.isArray(session.teams)?{teams:session.teams.map(t=>({...t,entries:Array.isArray(t.entries)?t.entries.map(entry):t.entries}))}:{})};
}
function normalizePet(p,now=Date.now()){
 const traits=sorted(p?.traits);if(!traits.length||!p?.id||typeof p.id!=='string')return null;
 return {...p,personality:personalityOf(p),gearOwned:Array.isArray(p.gearOwned)?[...new Set(p.gearOwned.filter(k=>Object.hasOwn(GEAR,k)))]:[],gear:gearEligible(p,p.gear)&&Array.isArray(p.gearOwned)&&p.gearOwned.includes(p.gear)?p.gear:null,records:recordsOf(p),lastTraining:p.lastTraining&&typeof p.lastTraining==='object'?p.lastTraining:null,name:String(p.name||'Critter').slice(0,30),traits,hue:num(p.hue,traitHue(traits),0,359.999),saturation:num(p.saturation,.52,.30,.83),shade:num(p.shade,0,-.20,.22),stage:STAGES.includes(p.stage)?p.stage:'adult',stageEnd:num(p.stageEnd,now,0,Number.MAX_SAFE_INTEGER),lastFed:num(p.lastFed,0,0,Number.MAX_SAFE_INTEGER),fedUntil:feedingUntil(p),bonding:bondingRecords(p),xp:normalizeCreatureXP(p),xpCurveBase:CREATURE_XP_BASE,xpCurveVersion:XP_CURVE_VERSION,parents:Array.isArray(p.parents)?p.parents.filter(x=>typeof x==='string').slice(0,2):[],marking:MARKINGS.includes(p.marking)?p.marking:'plain',coatRarity:Object.hasOwn(COAT_RARITIES,p.coatRarity)?p.coatRarity:'natural',...geneFields(p),anatomy:normalizeAnatomy(p),homelands:homesFor(p),skillFillVersion:1,training:Object.fromEntries(STATS.map(k=>[k,p.skillFillVersion!==1&&p.training?.[k]===99?99+FULL_SKILL_FRACTION:num(p.training?.[k],0,0,99+FULL_SKILL_FRACTION)])),mutationRates:Object.fromEntries(['specialties','hue','saturation','shade','marking',...STATS].map(k=>[k,num(p.mutationRates?.[k],.001,.0001,.05)])),mutations:Array.isArray(p.mutations)?p.mutations:[]};
}
export function normalizeData(raw,now=Date.now(),maxLevel=1){
 const d=defaultCritterData();if(!raw)return d;
 d.pets=(Array.isArray(raw.pets)?raw.pets:[]).map(p=>normalizePet(p,now)).filter(Boolean);
 d.pets=d.pets.filter((p,i,a)=>a.findIndex(q=>q.id===p.id)===i);
 d.eggs=(Array.isArray(raw.eggs)?raw.eggs:[]).filter(e=>e&&typeof e.id==='string'&&Number.isFinite(e.readyAt)&&e.child).map(e=>({...e,child:normalizePet(e.child,now)})).filter(e=>e.child).slice(0,SLOTS);
 d.hatchSupplies=Object.fromEntries(Object.keys(HATCH_SUPPLIES).map(k=>[k,supplyCount(raw,k)]));
 d.discovered=[...new Set([...(Array.isArray(raw.discovered)?raw.discovered:[]).filter(x=>typeof x==='string'),...d.pets.map(p=>specialtyKey(p.traits))])];
 // Mature creatures retain their existing slots. Only still-growing pups move
 // to the nursery; no owned creature, XP or genetics is removed.
 for(const p of d.pets)advancePet(p,now,maxLevel);
 const matureIds=new Set(d.pets.filter(isMature).map(p=>p.id));
 d.party=[...new Set((Array.isArray(raw.party)?raw.party:[...matureIds]).filter(x=>matureIds.has(x)))].slice(0,PARTY);
 d.active=d.party.includes(raw.active)?raw.active:d.party[0]||null;d.adopted=!!raw.adopted||d.pets.length>0;
 d.habitat=Object.hasOwn(HABITATS,raw.habitat)?raw.habitat:'meadow';
 d.raceWins=num(raw.raceWins,0,0,1e9);d.best=raw.best&&typeof raw.best==='object'?raw.best:{};
 d.flags=Array.isArray(raw.flags)?raw.flags.slice(0,20):[];
 d.npcPool=(Array.isArray(raw.npcPool)?raw.npcPool:[]).map(p=>normalizePet(p,now)).filter(Boolean).slice(-64);
 if(raw.breeder&&Array.isArray(raw.breeder.children))d.breeder={id:String(raw.breeder.id||id()),parents:Array.isArray(raw.breeder.parents)?raw.breeder.parents.slice(0,2):[],children:raw.breeder.children.map(p=>normalizePet(p,now)).filter(Boolean).slice(0,10),buybackPrice:Number.isFinite(raw.breeder.buybackPrice)?Math.max(0,Math.floor(raw.breeder.buybackPrice)):1};
 d.trainingRoster=normalizeTrainingRoster(d,Array.isArray(raw.trainingRoster)?raw.trainingRoster:raw.raceSession?.training&&Array.isArray(raw.raceSession.entries)?raw.raceSession.entries.map(e=>e.p?.id):[d.active]);
 d.trainingPrefs=Object.fromEntries(Object.keys(raw.trainingPrefs||{}).filter(key=>validTrainingKey(d,key)).map(key=>[key,trainingPreferences(raw,key)]));
 // Recover old completed-round records where available. Explicit stored
 // counters, including an intentional reset to round 1, always win.
 const partyRecords=d.party.map(key=>d.pets.find(p=>p.id===key)?.lastTraining);
 const shared=partyRecords.length>1&&partyRecords.every(r=>Number.isFinite(r?.round)&&r.round===partyRecords[0].round&&r.skill===partyRecords[0].skill);
 setTrainingRound(d,'all',raw.trainingRounds?.all??(shared?partyRecords[0].round+1:1));
 for(const p of d.pets)setTrainingRound(d,p.id,raw.trainingRounds?.[p.id]??((p.lastTraining?.round||0)+1));
 for(const key of Object.keys(raw.trainingRounds||{}).filter(k=>k.startsWith('group:')&&validTrainingKey(d,k)))setTrainingRound(d,key,raw.trainingRounds[key]);

 const x=raw.exploration;if(x&&typeof x==='object'){
   d.exploration={visits:Object.fromEntries(Object.keys(HABITATS).map(k=>[k,Math.floor(num(x.visits?.[k],0,0,1e9))])),catches:Object.fromEntries(Object.keys(HABITATS).map(k=>[k,Math.floor(num(x.catches?.[k],0,0,1e9))])),habitat:Object.hasOwn(HABITATS,x.habitat)?x.habitat:null,encounters:(Array.isArray(x.encounters)?x.encounters:[]).map(p=>normalizePet(p,now)).filter(Boolean).slice(0,3),deep:!!x.deep};
 }
 d.tournamentHistory=Array.isArray(raw.tournamentHistory)?raw.tournamentHistory.slice(-20):[];
 d.raceSession=raw.raceSession?.id&&Array.isArray(raw.raceSession.entries)&&raw.raceSession.plan?normalizeRaceGenes(raw.raceSession):null;
 d.raceBatch=raw.raceBatch?.id&&Array.isArray(raw.raceBatch.roster)?raw.raceBatch:null;
 d.raceHistory=Array.isArray(raw.raceHistory)?raw.raceHistory.slice(-100):[];
 d.raceLedger=raw.raceLedger&&typeof raw.raceLedger==='object'?Object.fromEntries(['fees','payouts','refunds'].map(k=>[k,num(raw.raceLedger[k],0,0,Number.MAX_SAFE_INTEGER)])):{fees:d.raceHistory.reduce((n,h)=>n+(h.fee||0),0),payouts:d.raceHistory.reduce((n,h)=>n+(h.payout||0),0),refunds:0};
 d.raceSettings=raw.raceSettings&&typeof raw.raceSettings==='object'?raw.raceSettings:null;
 d.breedingPreview=raw.breedingPreview&&Array.isArray(raw.breedingPreview.previews)?{...raw.breedingPreview,previews:raw.breedingPreview.previews.filter(p=>p&&typeof p.id==='string').map(p=>({...p,...geneFields(p)}))}:null;
 advance(d,now,maxLevel);return d;
}
export function founder(type,rng=Math.random){if(!TRAITS.includes(type))type=choice(TRAITS,rng);return {id:id(),name:choice(names,rng),traits:[type],anatomy:founderAnatomy(type,rng),homelands:[choice(HOME_FAMILIES[type],rng)],geneCap:GENE_CAP,...randomCoat([type],rng),coatRarity:'natural',stage:'adult',stageEnd:0,lastFed:0,fedUntil:0,bonding:{},xp:0,xpCurveBase:CREATURE_XP_BASE,xpCurveVersion:XP_CURVE_VERSION,parents:[],potential:Object.fromEntries(STATS.map(k=>[k,Math.round(random(39,75,rng))])),skillFillVersion:1,training:Object.fromEntries(STATS.map(k=>[k,0])),mutationRates:Object.fromEntries(['specialties','hue','saturation','shade','marking',...STATS].map(k=>[k,random(.0001,.05,rng)])),mutations:[],personality:Object.fromEntries(personalityKeys.map(k=>[k,Math.round(random(20,80,rng))])),gearOwned:[],gear:null,records:recordsOf(null),lastTraining:null}}
// A wild encounter can produce a wider spectrum than the founder palettes.
export function wildFounder(type,rng=Math.random){
 const p=founder(type,rng),roll=rng();
 if(roll<.0015)Object.assign(p,{coatRarity:'gold',hue:random(39,55,rng),saturation:.83,shade:.10,marking:'tipped'});
 else if(roll<.0075)Object.assign(p,{coatRarity:'midnight',hue:random(220,290,rng),saturation:.67,shade:-.20,marking:'points'});
 else if(roll<.02)Object.assign(p,{coatRarity:'opal',hue:random(0,359.99,rng),saturation:.30,shade:.22,marking:'mottled'});
 else if(roll<.06)Object.assign(p,{coatRarity:'wild',hue:(p.hue+random(55,170,rng))%360,saturation:random(.52,.83,rng),shade:random(-.15,.2,rng)});
 return p;
}
export const EXTRA_TRAIT_CHANCE=.05;
export function breedingTraitOdds(a,b,count=1){
 const aa=sorted(a),bb=sorted(b),u=sorted([...aa,...bb]);
 const base=u.length?Math.max(1,Math.min(aa.length,bb.length)):0;
 const perPup=u.length>base?EXTRA_TRAIT_CHANCE:0;
 return {base,extra:base+(perPup?1:0),perPup,batchChance:1-(1-perPup)**Math.max(1,Math.floor(count)||1)};
}
export function inheritTraits(a,b,rng=Math.random){
 const aa=sorted(a),bb=sorted(b),u=sorted([...aa,...bb]);
 if(!u.length)return [];
 // Start at the smaller parent's count; a single 5% roll can add one distinct parental specialty.
 const {base,perPup}=breedingTraitOdds(aa,bb);
 const n=Math.min(u.length,base+(perPup>0&&rng()<perPup?1:0));
 const parents=[aa,bb],result=[];
 let turn=rng()<.5?0:1;
 // Alternate parents, selecting uniformly from unused specialties. Shared traits never repeat.
 while(result.length<n){
  let pool=parents[turn].filter(t=>!result.includes(t));
  if(!pool.length)pool=parents[1-turn].filter(t=>!result.includes(t));
  result.push(pool[Math.floor(rng()*pool.length)]);
  turn=1-turn;
 }
 return sorted(result);
}
export function childOf(a,b,rng=Math.random,{mutate=true}={}){
 const traits=inheritTraits(a.traits,b.traits,rng),p=founder(traits[0],rng);p.traits=traits;p.parents=[a.id,b.id];p.stage='baby';p.stageEnd=0;p.hue=(mixedHue(a.hue,b.hue,random(.05,.95,rng))+360)%360;p.marking=rng()<.5?a.marking:b.marking;
 const inherited=(key,fallback,min,max,variation)=>clamp(random(Math.min(a[key]??fallback,b[key]??fallback)-variation,Math.max(a[key]??fallback,b[key]??fallback)+variation,rng),min,max);
 p.saturation=inherited('saturation',.52,.30,.83,.035);p.shade=inherited('shade',0,-.20,.22,.025);
 const rareParent=rng()<.5?a:b;
 if(rareParent.coatRarity&&rareParent.coatRarity!=='natural'&&Object.hasOwn(COAT_RARITIES,rareParent.coatRarity)){
   p.coatRarity=rareParent.coatRarity;p.hue=(rareParent.hue+random(-5,5,rng)+360)%360;p.saturation=clamp(rareParent.saturation+random(-.025,.025,rng),.30,.83);p.shade=clamp(rareParent.shade+random(-.025,.025,rng),-.20,.22);
 }
 for(const k of STATS)p.potential[k]=inheritedGene(a,b,k,rng);
 for(const k in p.mutationRates)p.mutationRates[k]=clamp(random(Math.min(a.mutationRates?.[k]??.001,b.mutationRates?.[k]??.001),Math.max(a.mutationRates?.[k]??.001,b.mutationRates?.[k]??.001),rng),.0001,.05);
 if(mutate)for(const [k,rate] of Object.entries(p.mutationRates)){if(rng()>=rate/100)continue;let before,after;
 if(k==='specialties'){before=[...p.traits];const available=TRAITS.filter(t=>!p.traits.includes(t));if(!available.length)continue;p.traits=sorted([...p.traits,choice(available,rng)]);after=p.traits}
 else if(k==='hue'){before=p.hue;after=p.hue=(p.hue+random(-70,70,rng)+360)%360}
 else if(k==='marking'){before=p.marking;after=p.marking=choice(MARKINGS.filter(x=>x!==before),rng)}
 else if(k==='saturation'){before=p.saturation;after=p.saturation=clamp(before+random(-.18,.18,rng),.30,.83)}
 else if(k==='shade'){before=p.shade;after=p.shade=clamp(before+random(-.12,.12,rng),-.20,.22)}
 else{before=p.potential[k];after=p.potential[k]=clamp(before+(rng()<.5?-3:3),20,GENE_CAP);if(before===after)continue;}
 p.mutations.push({gene:k,before,after,rate});
 }
 p.personality=Object.fromEntries(personalityKeys.map(k=>[k,Math.round(clamp(random(Math.min(personalityOf(a)[k],personalityOf(b)[k])-8,Math.max(personalityOf(a)[k],personalityOf(b)[k])+8,rng),0,100))]));
 p.anatomy=childAnatomy(a,b,p.traits,rng);p.homelands=childHomes(a,b,rng);p.perfectLine=inheritPerfectLine(p,a,b,STATS);
 return p;
}
export function addPet(d,p){
 const used=new Set(d.pets.map(q=>q.name));if(used.has(p.name))p.name=names.find(n=>!used.has(n))||p.name+' '+(d.pets.length+1);
 d.pets.push(p);setTrainingRound(d,p.id,1);if(isMature(p)&&d.party.length<PARTY){d.party.push(p.id);if(!d.active)d.active=p.id;}
 const key=specialtyKey(p.traits);if(!d.discovered.includes(key))d.discovered.push(key);return p;
}
export function setPartyMember(d,p,joined){
 if(!d.pets.includes(p))throw Error('Choose your own creature.');
 if(joined){
  if(!isMature(p))throw Error('Pups stay in the nursery until they mature.');
  if(d.party.includes(p.id))return;
  if(d.party.length>=PARTY)throw Error('Your party is full.');
  d.party.push(p.id);d.active??=p.id;
 }else{
  d.party=d.party.filter(id=>id!==p.id);
  if(d.active===p.id)d.active=d.party[0]||null;
 }
}
export function setActiveRacer(d,p){
 if(!isMature(p)||!d.party.includes(p.id)||!d.pets.includes(p))throw Error('Choose a mature creature in your party.');
 d.active=p.id;
}
// Only the baby stage is time based. Evolutions depend on earned, usable
// levels, never on reserved XP above the keeper's current cap.
export function advancePet(p,now=Date.now(),maxLevel=Infinity){
 const previous=p.stage,previousEnd=p.stageEnd;
 if(p.stage==='baby'&&p.stageEnd>now)return false;
 const lv=level(p,maxLevel);
 p.stage=lv>=EVOLUTION_LEVELS.ascended?'ascended':lv>=EVOLUTION_LEVELS.evolved?'evolved':'adult';
 p.stageEnd=0;
 return p.stage!==previous||p.stageEnd!==previousEnd;
}
export function advance(d,now=Date.now(),maxLevel=Infinity){
 let changed=false;
 for(const p of d.pets)if(advancePet(p,now,maxLevel))changed=true;
 return changed;
}
export function breedEgg(d,a,b,now=Date.now(),rng=Math.random,maxLevel=Infinity){
 advance(d,now,maxLevel);
 if(!a||!b||a.id===b.id||!isMature(a)||!isMature(b))throw Error('Choose two different adult creatures.');
 if(d.eggs.length>=SLOTS)throw Error('All 12 hatchery slots are occupied.');
 const egg={id:id(),readyAt:now+EGG_TIME,child:childOf(a,b,rng)};d.eggs.push(egg);return egg;
}
// One price regardless of parent quality, selected appearance, or inherited stat bundle.
export const PUP_PRICE=100, GENETIC_REROLL_PER_OPTION=.5;
export function breedingQuote(a,b,count=1){
 if(![1,5,10].includes(count))throw Error('Choose a litter size.');
 const single=PUP_PRICE,commission=single*count;
 return {single,appearance:single,custom:single,commission,buyback:0,total:commission,tier:0};
}
export function geneticRerollPrice(count,held=0){
 if(![1,5,10].includes(count)||!Number.isInteger(held)||held<0||held>count)throw Error('Choose 1, 5 or 10 genetic options.');
 return (count-held)*GENETIC_REROLL_PER_OPTION;
}
// Existing litters keep the buyback price agreed at commissioning.
export const litterBuybackPrice=l=>l?.buybackPrice??1;
export function purchaseEgg(state,a,b,now=Date.now(),rng=Math.random,maxLevel=Infinity){
 const d=state.critters;validPair(a,b);
 if(!d.pets.includes(a)||!d.pets.includes(b))throw Error('Choose owned parents.');
 const price=breedingQuote(a,b).single;
 if(!Number.isFinite(state.coins)||state.coins<price)throw Error('You need '+price+' coins.');
 const egg=breedEgg(d,a,b,now,rng,maxLevel);state.coins-=price;return egg;
}
export function previewOffspring(a,b,count,rng=Math.random){
 if(![1,5,10].includes(count))throw Error('Choose a preview size.');
 validPair(a,b);
 return Array.from({length:count},()=>childOf(a,b,rng));
}
function validPair(a,b){
 if(!a||!b||a.id===b.id||!isMature(a)||!isMature(b))throw Error('Choose two different adult creatures.');
}
const samePreviewParents=(p,a,b)=>p?.parents?.length===2&&p.parents.includes(a.id)&&p.parents.includes(b.id);
function withStatBundle(look,donor,a,b){
 const child={...look,...geneFields(donor),personality:structuredClone(donor.personality),mutationRates:{...look.mutationRates}};
 for(const k of STATS)child.mutationRates[k]=donor.mutationRates?.[k]??look.mutationRates?.[k]??.001;
 child.mutations=[...(look.mutations||[]).filter(m=>!STATS.includes(m.gene)),...(donor.mutations||[]).filter(m=>STATS.includes(m.gene))];
 child.perfectLine=inheritPerfectLine(child,a,b,STATS);
 return child;
}
// Cosmetic rerolls are free and keep every existing genetic option. A new
// parent pair or an enlarged pool rolls only the additional starting options.
export function rerollPreviewLooks(a,b,count,pool=[],rng=Math.random,{preserveIds=true}={}){
 const fresh=previewOffspring(a,b,count,rng);
 const kept=pool.filter(p=>samePreviewParents(p,a,b));
 return fresh.map((look,i)=>kept[i]?withStatBundle(preserveIds?{...look,id:kept[i].id}:look,kept[i],a,b):look);
}
// Transactional lottery: replace the whole pool's genes, never its coats or IDs.
export function rerollPreviewGenes(state,a,b,pool,count,heldIds=[],rng=Math.random){
 validPair(a,b);
 if(!state.critters.pets.includes(a)||!state.critters.pets.includes(b))throw Error('Choose owned parents.');
 if(!Array.isArray(pool)||pool.length!==count||new Set(pool.map(p=>p?.id)).size!==count||pool.some(p=>!p?.id||!samePreviewParents(p,a,b)))throw Error('Choose the current full genetic lottery.');
 const held=new Set(heldIds);
 if([...held].some(id=>!pool.some(p=>p.id===id)))throw Error('Hold only current genetic bundles.');
 const price=geneticRerollPrice(count,held.size);
 if(!price)throw Error('Release a held bundle before rerolling.');
 if(!Number.isFinite(state.coins)||state.coins<price)throw Error('You need '+price+' coins for this reroll.');
 const next=pool.map(look=>held.has(look.id)?look:withStatBundle(look,childOf(a,b,rng),a,b));
 state.coins-=price;
 return next;
}
// A custom order purchases one existing preview roll, not another roll.
export function buyCustomPup(state,a,b,preview,now=Date.now(),options={}){
 const d=state.critters;validPair(a,b);
 if(!d.pets.includes(a)||!d.pets.includes(b))throw Error('Choose owned parents.');
 if(!preview||!preview.id||preview.parents?.length!==2||!preview.parents.includes(a.id)||!preview.parents.includes(b.id))throw Error('Choose a current preview pup from these parents.');
 if(d.pets.some(p=>p.id===preview.id)||d.eggs.some(e=>e.child.id===preview.id)||d.breeder?.children.some(p=>p.id===preview.id)||d.npcPool?.some(p=>p.id===preview.id))throw Error('This pup has already been purchased.');
 if(d.eggs.length>=SLOTS)throw Error('All 12 hatchery slots are occupied.');
 const donor=options.statDonor;
 if(donor&&(!Array.isArray(options.pool)||!options.pool.some(q=>q.id===donor.id)||!options.pool.some(q=>q.id===preview.id)||donor.parents?.length!==2||!donor.parents.includes(a.id)||!donor.parents.includes(b.id)))throw Error('Choose a genetic bundle from the same preview pool.');
 const price=options.blind?breedingQuote(a,b).appearance:breedingQuote(a,b).custom;
 if(options.blind&&donor)throw Error('Blind orders keep the original inherited stats.');
 if(!Number.isFinite(state.coins)||state.coins<price)throw Error('You need '+price+' coins.');
 // Copy rather than modifying the preview, keeping all inherited genetics and lineage.
 let child={...structuredClone(preview),...geneFields(preview)};delete child.previewLabel;
 if(donor)child=withStatBundle(child,donor,a,b);
 child.stage='baby';child.stageEnd=0;child.xp=0;child.lastFed=0;
 child.training=Object.fromEntries(STATS.map(k=>[k,0]));
 const egg={id:id(),readyAt:now+EGG_TIME,child};
 d.eggs.push(egg);state.coins-=price;return egg;
}
export function commissionLitter(state,a,b,count,rng=Math.random){
 const d=state.critters;validPair(a,b);
 if(!d.pets.includes(a)||!d.pets.includes(b))throw Error('Choose owned parents.');
 if(d.breeder)throw Error('Your breeder already has a litter waiting.');
 const {commission,buyback}=breedingQuote(a,b,count);
 if(!Number.isFinite(state.coins)||state.coins<commission)throw Error('You need '+commission+' coins.');
 d.breeder={id:id(),parents:[a.id,b.id],children:previewOffspring(a,b,count,rng),buybackPrice:buyback};
 state.coins-=commission;return d.breeder;
}
export function buyBack(state,ids,now=Date.now()){
 const d=state.critters,l=d.breeder;
 const selected=l?.children.filter(p=>ids.includes(p.id))||[];
 if(!selected.length||selected.length!==new Set(ids).size)throw Error('Select available offspring.');
 if(d.eggs.length+selected.length>SLOTS)throw Error('Not enough hatchery slots.');
 const price=selected.length*litterBuybackPrice(l);if(!Number.isFinite(state.coins)||state.coins<price)throw Error('You need '+price+' coins.');
 for(const child of selected)d.eggs.push({id:id(),readyAt:now+EGG_TIME,child});
 state.coins-=price;l.children=l.children.filter(p=>!ids.includes(p.id));
 if(!l.children.length)d.breeder=null;return selected.length;
}
export function closeLitter(d,rng=Math.random){
 const l=d.breeder;if(!l)return 0;
 d.npcPool??=[];let n=0;
 for(const p of l.children)if(rng()<.30&&n<3){d.npcPool.push({...p,stage:'adult',stageEnd:0,xp:0});n++;}
 d.npcPool=d.npcPool.slice(-64);d.breeder=null;return n;
}
// Shop supplies use only earned in-game currency. Purchases and boosts are separate.
export function buyHatchSupply(state,key){
 const item=Object.hasOwn(HATCH_SUPPLIES,key)?HATCH_SUPPLIES[key]:null,d=state?.critters;
 if(!item||!d)throw Error('Choose a hatchery supply.');
 const owned=supplyCount(d,key),balance=state[item.currency];
 if(owned>=SUPPLY_LIMIT)throw Error('Your supply bag is full for this item.');
 if(!Number.isFinite(balance)||balance<item.price)throw Error('You need '+item.price+' '+item.currency+'.');
 d.hatchSupplies??={};d.hatchSupplies[key]=owned+1;state[item.currency]=balance-item.price;
 return d.hatchSupplies[key];
}
export function useHatchSupply(d,eggId,key,now=Date.now()){
 const item=Object.hasOwn(HATCH_SUPPLIES,key)?HATCH_SUPPLIES[key]:null;
 if(!item)throw Error('Choose a hatchery supply.');
 const e=d?.eggs?.find(x=>x.id===eggId);
 if(!e)throw Error('Choose an egg to boost.');
 if(!Number.isFinite(now)||!Number.isFinite(e.readyAt)||e.readyAt<=now)throw Error('This egg is already ready to hatch.');
 const owned=supplyCount(d,key);if(owned<1)throw Error('Buy a '+item.label.toLowerCase()+' first.');
 const saved=Math.min(e.readyAt-now,item.hours*HOUR);
 e.readyAt-=saved;d.hatchSupplies[key]=owned-1;
 return {saved,ready:e.readyAt<=now,egg:e};
}
// The same supplies shorten baby growth without filling the snack meter.
export function useGrowthSupply(d,p,key,now=Date.now(),maxLevel=Infinity){
 const item=Object.hasOwn(HATCH_SUPPLIES,key)?HATCH_SUPPLIES[key]:null;
 if(!item)throw Error('Choose a growth boost.');
 if(!d?.pets?.includes(p)||p.stage!=='baby')throw Error('Choose your own baby creature.');
 if(!Number.isFinite(now)||!Number.isFinite(p.stageEnd)||p.stageEnd<=now)throw Error('This creature has already finished growing.');
 const owned=supplyCount(d,key);if(owned<1)throw Error('Buy a '+item.label.toLowerCase()+' first.');
 const saved=Math.min(p.stageEnd-now,item.hours*HOUR);
 p.stageEnd-=saved;d.hatchSupplies[key]=owned-1;
 advancePet(p,now,maxLevel);
 return {saved,ready:p.stage!=='baby',pet:p};
}
export function hatch(d,eggId,now=Date.now()){
 const e=d.eggs.find(x=>x.id===eggId);if(!e||e.readyAt>now)throw Error('This egg is still incubating.');
 d.eggs=d.eggs.filter(x=>x.id!==eggId);e.child.stage='baby';e.child.stageEnd=now+DURATIONS.baby;return addPet(d,e.child);
}
export function hatchAll(d,now=Date.now()){
 const ready=d.eggs.filter(e=>e.readyAt<=now).map(e=>e.id);return ready.map(eggId=>hatch(d,eggId,now));
}
// Four small snacks fill the meter; one snack digests every 30 minutes.
export const FEED_INTERVAL=HOUR/2,FEED_SLOTS=4;
export const feedingUntil=p=>Math.max(0,Number.isFinite(p?.fedUntil)?p.fedUntil:p?.lastFed?p.lastFed+FEED_INTERVAL:0);
export const fullness=(p,now=Date.now())=>clamp(Math.ceil((feedingUntil(p)-now)/FEED_INTERVAL),0,FEED_SLOTS);
export const nextFeedAt=p=>Math.max(0,feedingUntil(p)-(FEED_SLOTS-1)*FEED_INTERVAL);
export function feed(d,p,now=Date.now(),maxLevel=Infinity){
 if(!d.pets.includes(p))throw Error('Choose your own creature.');
 if(fullness(p,now)>=FEED_SLOTS)throw Error('This creature is still full.');
 advance(d,now,maxLevel);p.fedUntil=Math.max(now,feedingUntil(p))+FEED_INTERVAL;p.lastFed=now;
 const earned=grantXP(p,5,maxLevel);if(p.stage==='baby')p.stageEnd=Math.max(now,p.stageEnd-HOUR);advance(d,now,maxLevel);return earned;
}
// Bonding is independent of skill practice. Each activity has a per-creature
// cooldown, preventing click spam while giving every pet (including babies) care.
export const BONDING_ACTIVITIES=Object.freeze({
 pet:{label:'Pet & cuddle',xp:5,wait:10*60000,growth:5*60000,description:'A little affection.'},
 groom:{label:'Brush & groom',xp:10,wait:30*60000,growth:10*60000,description:'Keep their coat comfortable.'},
 play:{label:'Play together',xp:15,wait:HOUR,growth:15*60000,description:'Spend time playing a game together.'},
 walk:{label:'Take a stroll',xp:20,wait:2*HOUR,growth:30*60000,description:'A quiet walk together, away from the track.'}
});
export const bondingRecords=p=>Object.fromEntries(Object.keys(BONDING_ACTIVITIES).map(k=>[k,Math.max(0,Number.isFinite(p?.bonding?.[k])?p.bonding[k]:0)]));
export const bondingReadyAt=(p,k)=>p?.bonding?.[k]||0;
export const bondingXP=(p,k,maxLevel=Infinity)=>Math.round((BONDING_ACTIVITIES[k]?.xp||0)*actionXP(level(p,maxLevel))/actionXP(1));
export function bond(d,p,k,now=Date.now(),maxLevel=Infinity){
 const activity=Object.hasOwn(BONDING_ACTIVITIES,k)?BONDING_ACTIVITIES[k]:null;
 if(!activity||!d.pets.includes(p))throw Error('Choose a bonding activity and your own creature.');
 if(bondingReadyAt(p,k)>now)throw Error('This activity is not ready yet.');
 if(p.stage==='baby')advancePet(p,now,maxLevel);
 const growing=p.stage==='baby';
 if(!xpRoom(p,maxLevel)&&!growing)throw Error('Friendship is at the keeper level cap.');
 const earned=grantXP(p,bondingXP(p,k,maxLevel),maxLevel);
 if(growing){p.stageEnd=Math.max(now,p.stageEnd-activity.growth);advancePet(p,now,maxLevel);}
 p.bonding={...bondingRecords(p),[k]:now+activity.wait};return earned;
}
export function stats(p){
 const s=Object.fromEntries(STATS.map(k=>{const trained=p.training?.[k]??0;return [k,normalizeGene(p.potential?.[k]??(k==='recovery'?p.potential?.endurance:undefined),p.geneCap??PREVIOUS_GENE_CAP)+Math.min(30,trained)+Math.max(0,trained-30)*.30]}));
 const t=activeTraits(p),has=x=>t.includes(x),a=normalizeAnatomy(p),boost=p.stage==='ascended'?1.22:p.stage==='evolved'?1.10:1;
 if(has('runner')){s.speed+=22*boost;s.acceleration+=12*boost;s.climb-=12}
 if(has('jumper')){s.jump+=23*boost;s.endurance-=9}
 if(has('climber')){s.climb+=25*boost;s.speed-=9}
 if(has('flier')){s.fly+=(a.back==='greatwing'?42:35)*boost;s.speed-=5;s.endurance-=12}else s.fly=0;
 if(has('swimmer')){s.swim+=26*boost;s.climb-=8;s.acceleration-=5}
 if(has('flier')&&has('swimmer')&&!has('runner')){s.speed-=12;s.acceleration-=8}
 if(a.back==='downforce')s.acceleration+=4*boost;
 if(a.back==='fins')s.swim+=4*boost;
 // Decorative anatomy adds no specialty or major performance advantage.
 if(a.details.includes('longtail'))s.climb+=1;
 if(a.details.includes('softpaws'))s.recovery+=1;
 const g=GEAR[p.gear];if(g&&gearEligible(p,p.gear)&&Array.isArray(p.gearOwned)&&p.gearOwned.includes(p.gear))s[g.stat]+=g.bonus;
 const grow=p.stage==='baby'?.38:1;
 return Object.fromEntries(STATS.map(k=>[k,Math.max(0,Math.round(s[k]*grow))]));
}
// Preserve old earned XP even if it exceeds a newly introduced keeper cap.
// It unlocks as the keeper levels up; new rewards never accumulate over cap.
export function level(p,maxLevel=Infinity){
 const xp=Math.max(0,p.xp||0);let lo=1,hi=2;
 while(hi<100000&&xpForLevel(hi)<=xp)hi*=2;
 while(lo+1<hi){const m=Math.floor((lo+hi)/2);if(xpForLevel(m)<=xp)lo=m;else hi=m;}
 return Math.min(maxLevel,lo);
}
export const friendshipLevel=level;
export const keeperCap=state=>brainLevel(state.player);
export const xpCeiling=maxLevel=>maxLevel===Infinity?Infinity:xpForLevel(Math.max(1,maxLevel)+1)-1;
export const xpRoom=(p,maxLevel)=>Math.max(0,xpCeiling(maxLevel)-(p.xp||0));
export function grantXP(p,amount,maxLevel=Infinity){
 const earned=Math.min(Math.max(0,amount),xpRoom(p,maxLevel));
 p.xp=(p.xp||0)+earned;if(isMature(p))advancePet(p,Date.now(),maxLevel);return earned;
}
// Skill and friendship levels share the same cap. Fill the current
// level before stopping. Preserve legacy over-cap stats without awarding XP.
export const skillCap=(p,maxLevel=Infinity)=>Math.min(100,level(p,maxLevel));
export function skillRoom(p,k,maxLevel=Infinity){
 if(!p||!STATS.includes(k))return 0;
 const cap=skillCap(p,maxLevel),lv=skillLevel(p,k);
 return lv>cap?0:Math.max(0,cap-lv+1-skillXPProgress(p,k)/skillXPRequired(lv));
}
export const canTrainSkill=(p,k,maxLevel=Infinity)=>!!p&&(k!=='fly'||activeTraits(p).includes('flier'))&&skillRoom(p,k,maxLevel)>0;
export const canTrain=(p,maxLevel=Infinity,k)=>!!p&&(xpRoom(p,maxLevel)>0||(k?canTrainSkill(p,k,maxLevel):STATS.some(key=>(key!=='fly'||activeTraits(p).includes('flier'))&&canTrainSkill(p,key,maxLevel))));
export function grantSkillXP(p,k,amount,maxLevel=Infinity){
 if(!p||!STATS.includes(k)||!canTrainSkill(p,k,maxLevel))return 0;
 const cap=skillCap(p,maxLevel);let lv=skillLevel(p,k),progress=skillXPProgress(p,k),remaining=Math.max(0,Math.floor(amount)),earned=0;
 while(remaining>0&&lv<=cap){
   const cost=skillXPRequired(lv),need=cost-progress,take=Math.min(need,remaining);
   progress+=take;earned+=take;remaining-=take;
   if(progress===cost){if(lv===cap)break;lv++;progress=0;}
 }
 if(earned)p.training[k]=roundSkill(lv-1+(progress===skillXPRequired(lv)?FULL_SKILL_FRACTION:progress/skillXPRequired(lv)));
 return earned;
}
export function train(p,k,maxLevel=Infinity,xp=10){
 if(!p||!STATS.includes(k)||!canTrain(p,maxLevel,k))return {xp:0,stat:0,skills:{}};
 const earnedXP=grantXP(p,xp,maxLevel),stat=grantSkillXP(p,k,skillXPForLevel(level(p,maxLevel)),maxLevel);
 return {xp:earnedXP,stat,skills:{[k]:stat}};
}
export function applyActivity(p,entry,plan,maxLevel=Infinity,crowd=1){
 if(!p)return {xp:0,stat:0,skills:{}};
 const xp=grantXP(p,entry.xpReward||0,maxLevel),counts=activityCounts(entry.timeline,crowd),skills={};
 const base=actionXP(courseDifficulty(plan));
 for(const [k,count] of Object.entries(counts)){
   if(k==='fly'&&!activeTraits(p).includes('flier'))continue;
   const earned=grantSkillXP(p,k,Math.max(1,Math.round(base*count*(.85+personalityOf(p).trainability*.003)*(entry.xpMultiplier??1))),maxLevel);
   if(earned>0)skills[k]=earned;
 }
 return {xp,stat:skills[plan.skill]||0,skills};
}
export function formatTime(ms){if(ms<=0)return 'Ready';const n=Math.max(1,Math.ceil(ms/1000)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return h?h+'h '+m+'m':m?m+'m '+s+'s':s+'s'}

// Three teams run identical courses. Relay members run only their assigned leg.
export const RACE_FORMATS={1:'Solo',2:'Duo',3:'Trio'};
export function raceEligible(d,habitat){
 const h=HABITATS[habitat];if(!h)return [];
 return d.party.map(id=>d.pets.find(p=>p.id===id)).filter(p=>isMature(p));
}
// Focus is inherited and trainable. More nearby competitors cost concentration;
// better focus resists that cost without ever granting a crowd bonus.
export function concentration(p,crowd=1){
 return clamp(1-Math.max(0,crowd-1)*(.10-clamp(stats(p).focus,0,150)*.0005-(personalityOf(p).temperament-50)*.00035),.55,1);
}
export function racePace(p,habitat,crowd=1){
 const s=stats(p),h=HABITATS[habitat];if(!h)throw Error('Choose a race terrain.');
 return Math.max(20,s[h.stat]*.62+s.speed*.15+s.endurance*.18+s.acceleration*.05)*(.4+.6*concentration(p,crowd));
}
export const raceMean=entries=>entries.reduce((sum,e)=>sum+e.finishMs,0)/entries.length;
export const averageLevel=levels=>Math.max(1,Math.round(levels.reduce((sum,n)=>sum+n,0)/Math.max(1,levels.length)));
// Base XP grows more slowly than the quadratic level cost. Race above your
// level for a bounded catch-up bonus or below it for reduced experience.
export function weightedActivityXP(base,courseLevel,creatureLevel,training=false){
 const difficulty=Math.max(1,courseLevel),own=Math.max(1,creatureLevel);
 const scale=actionXP(difficulty)/actionXP(1),relative=clamp(Math.sqrt((difficulty+4)/(own+4)),.45,1.8);
 return Math.max(1,Math.round(base*scale*relative));
}
export const HANDOFF_MS=450;
export function handoffTime(from,to){
 const s=stats(to),a=stats(from),focus=(a.focus+s.focus)/2,accel=s.acceleration;
 return Math.round(clamp(850-focus*3.3-accel*3.0-(personalityOf(to).confidence-50)*2,180,1100));
}
export function makeRace(d,ids,habitat,rng=Math.random,maxLevel=Infinity,courseSeed,kind='mixed',fixedOpponents=null,tier=null){
 const h=HABITATS[habitat],count=ids.length;
 if(!h||!Object.hasOwn(RACE_FORMATS,count)||new Set(ids).size!==count)throw Error('Choose 1, 2 or 3 different racers.');
 const eligible=raceEligible(d,habitat),players=ids.map(id=>eligible.find(p=>p.id===id));
 if(players.some(p=>!p))throw Error('Select adult creatures from your party.');
 const seed=courseSeed??Math.floor(rng()*2**31),terrains=relayTerrains(habitat,count,seed,kind);
 const used=new Set(players.map(p=>p.name)),pool=[...(d.npcPool||[])];
 // Match the selected creatures' actual earned friendship, not the keeper cap.
 const playerLevels=players.map(p=>level(p));
 const rosters=[players],offsets=playerLevels.map(l=>Math.round((rng()-.5)*Math.min(6,l*.1)));
 for(let t=1;t<RELAY_TEAMS.length;t++)rosters.push(Array.from({length:count},(_,i)=>{
   const terrain=HABITATS[terrains[i]];
   const fixed=fixedOpponents?.[t-1]?.[i];const p=fixed?structuredClone(fixed):pool.length&&rng()<.35?structuredClone(pool.splice(Math.floor(rng()*pool.length),1)[0]):founder(choice(tier?TRAITS:terrain.types,rng),rng);
   if(used.has(p.name))p.name='Rival '+t+'-'+(i+1);used.add(p.name);
   // Explicitly supplied rival snapshots retain their existing capabilities.
   if(fixed&&tier)return p;
   const profile=tier?RACE_TIERS[tier]?.rival:null;
   const ownLevel=playerLevels[i],variance=t===1?offsets[i]:-offsets[i];
   const target=profile?Math.max(1,ownLevel+profile.levelOffset):Math.max(1,ownLevel+variance);
   p.xp=xpForLevel(target);p.xpCurveBase=CREATURE_XP_BASE;p.xpCurveVersion=XP_CURVE_VERSION;p.stage='adult';p.stageEnd=0;
   if(profile){
     // Real skill levels, not percentage multipliers. Match each relay leg
     // against its own entrant's friendship level. Training still pays off:
     // undertrained entrants do not cause rivals to become undertrained.
     const usable=STATS.filter(k=>k!=='fly'||activeTraits(p).includes('flier'));
     const matching=new Set(),remaining=[...usable];
     if(profile.mixedSkills)for(let n=0;n<3&&remaining.length;n++){
       matching.add(remaining.splice(Math.floor(rng()*remaining.length),1)[0]);
     }
     p.training=Object.fromEntries(STATS.map(k=>{
       const below=profile.mixedSkills&&!matching.has(k)?1+Math.floor(rng()*2):0;
       const skill=usable.includes(k)?clamp(target-below,1,100):1;
       return [k,skill-1];
     }));
     // Generate bounded raw genes, never multiply genes or race performance.
     // Wild tiers use founder ranges, middle tiers use a stronger natural range capped to the entrant,
     // and championships feature genuinely high-potential competitors.
     p.potential=Object.fromEntries(STATS.map(k=>{
       const own=normalizeGene(players[i].potential?.[k]??(k==='recovery'?players[i].potential?.endurance:undefined),players[i].geneCap);
       const hi=profile.capToEntrant?Math.min(profile.geneRange[1],Math.floor(own)):profile.geneRange[1];
       const lo=Math.min(profile.geneRange[0],hi);
       return [k,lo+Math.floor(rng()*(hi-lo+1))];
     }));
     p.geneCap=GENE_CAP;
     // Released NPCs may have owned gear; generated rivals don't receive
     // invisible equipment advantages. Their anatomy bonuses remain normal.
     p.gear=null;p.gearOwned=[];
   }else {
     p.training=Object.fromEntries(STATS.map(k=>[k,Math.min(99,target-1,Math.max(Math.round((target-1)*.15),Math.round((players[i].training?.[k]||0)*(.70+.35*rng()))))]));
   }
   advancePet(p,Date.now(),Infinity);return p;
 }));
 // Rival strength is controlled by the tier, not allowed to inflate course level.
 const raceLevel=averageLevel(playerLevels);
 const plan=relayPlan(habitat,count,seed,raceLevel,kind,tier?RACE_TIERS[tier].difficulty:null,tier?.startsWith('championship')?2:1);
 const teams=rosters.map((roster,t)=>{
   let elapsed=0;const team=RELAY_TEAMS[t],entries=roster.map((p,i)=>{
     const leg=plan.legs[i],lv=t?level(p):playerLevels[i],quality=concentration(p,RELAY_TEAMS.length);
     const timeline=buildTimeline(p,stats(p),leg.plan,quality,t,undefined,lv);
     const finishMs=Math.round(timeline.duration),handoffMs=i?handoffTime(roster[i-1],p):0,startMs=elapsed+handoffMs,endMs=startMs+finishMs;
     elapsed=endMs;
     return {p,team,level:lv,leg:i,legFrom:leg.from,legDistance:leg.plan.distance,habitat:leg.habitat,concentration:quality,timeline,finishMs,handoffMs,startMs,endMs};
   });
   return {id:team,entries,finishMs:elapsed};
 });
 const entries=teams.flatMap(t=>t.entries),playerMs=teams[0].finishMs,rivalMs=Math.min(...teams.slice(1).map(t=>t.finishMs));
 const outcome=Math.abs(playerMs-rivalMs)<1?'draw':playerMs<rivalMs?'win':'loss';
 const placement=1+teams.slice(1).filter(t=>t.finishMs<playerMs).length;
 const reward={xp:outcome==='draw'?20:[0,30,20,15][placement],keeperXP:KEEPER_RACE_XP[outcome],coins:(outcome==='draw'?5:[0,8,5,3][placement])+(count-1)*(placement===1&&outcome!=='draw'?4:2)};
 for(const e of entries)if(e.team==='you')e.xpReward=weightedActivityXP(reward.xp,raceLevel,e.level);
 return {id:id(),size:count,habitat:plan.habitat,kind,plan,level:raceLevel,entries,teams,playerMs,rivalMs,placement,outcome,reward,finished:false,duration:Math.max(...teams.map(t=>t.finishMs)),playback:1,elapsed:0};
}
export function completeRace(state,race){
 if(!race||race.finished)return false;
 race.finished=true;
 // Unlock the newly earned keeper level before paying each creature.
 race.keeper=recordKeeperRace(state,race.outcome);
 for(const e of race.entries)if(e.team==='you'){
   const owned=state.critters.pets.find(p=>p.id===e.p.id);
   e.earned=applyActivity(owned,e,race.plan.legs?.[e.leg]?.plan||race.plan,keeperCap(state),race.teams?.length||race.entries.length);
   if(owned){
     const r=owned.records=recordsOf(owned);r.races++;if(race.outcome==='win')awardRaceWin(r,race,e);else if(race.placement===2)r.seconds++;else if(race.placement===3)r.thirds++;
     r.jumps+=e.timeline.clearedJumps||0;r.stumbles+=e.timeline.failedJumps||0;
      if(race.tier?.startsWith('circuit')&&race.placement===1){owned.raceQualifications=[...new Set([...(owned.raceQualifications||[]),race.tier.slice(-1)])];}
     const key=(race.plan.legs?.[e.leg]?.plan?.terrainPattern?'varied:':'')+e.habitat+':'+e.legDistance+':'+race.kind,old=r.best[key];r.best[key]=Number.isFinite(old)?Math.min(old,e.finishMs):e.finishMs;
   }
 }
 if(race.keeper.leveled)advance(state.critters,Date.now(),race.keeper.level);
 state.coins+=race.reward.coins;
 if(race.outcome==='win')state.critters.raceWins++;
 const key=(race.plan.legs.some(l=>l.plan.terrainPattern)?'varied:':'')+'relay:'+race.kind+':'+race.plan.legs.map(l=>l.habitat).join('-')+':'+race.size+':'+race.plan.sections,old=state.critters.best[key];
 state.critters.best[key]=Number.isFinite(old)?Math.min(old,race.playerMs):race.playerMs;
 if(race.tier?.startsWith('championship'))recordChampionship(state.critters,race.id,race.tier,race.placement,race.reward.coins,race.entries.filter(e=>e.team==='you').map(e=>e.p.id));
 if(race.tier){state.critters.raceLedger.payouts+=race.reward.coins;state.critters.raceHistory.push({id:race.id,tier:race.tier,placement:race.placement,fee:race.historyFee??race.entryFee??0,payout:race.reward.coins,ids:race.entries.filter(e=>e.team==='you').map(e=>e.p.id),at:Date.now()});state.critters.raceHistory=state.critters.raceHistory.slice(-100);}
 return true;
}

// Practice is one shared session. XP is weighted by group level and awarded
// only after the slowest participant finishes; keeper XP is one per group.
export const TRAIN_HABITAT={speed:'meadow',acceleration:'meadow',jump:'highlands',climb:'woodland',fly:'sky',swim:'lake',endurance:'meadow',focus:'meadow',recovery:'meadow'};
export function lowestTrainingSkill(list,maxLevel=Infinity){
 return STATS.map((k,i)=>{
   const eligible=list.filter(p=>k!=='fly'||activeTraits(p).includes('flier'));
   if(!eligible.some(p=>canTrainSkill(p,k,maxLevel)))return null;
   return {k,i,average:eligible.reduce((sum,p)=>sum+1+(p.training?.[k]||0),0)/eligible.length};
 }).filter(Boolean).sort((a,b)=>a.average-b.average||a.i-b.i)[0]?.k||null;
}
export function makeTraining(d,ids,skill,maxLevel=Infinity,round=1,rng=Math.random){
 const trainingMode=skill===TRAIN_ALL?TRAIN_ALL:null;
 if(!trainingMode&&!STATS.includes(skill)||ids.length<1||ids.length>PARTY||new Set(ids).size!==ids.length)throw Error('Choose your training creatures and skill.');
 const list=ids.map(id=>d.party.includes(id)?d.pets.find(p=>p.id===id&&isMature(p)):null);
 if(list.some(p=>!p))throw Error('Choose creatures from your party.');
 if(trainingMode)skill=lowestTrainingSkill(list,maxLevel)||'speed';
 if(!trainingMode&&skill==='fly'&&list.some(p=>!activeTraits(p).includes('flier')))throw Error('Every creature training flight needs functional wings.');
 if(!list.some(p=>canTrain(p,maxLevel)))throw Error('Everyone is at the keeper level cap and the selected skill cap. Level up or choose another skill.');
 const size=ids.length,habitat=TRAIN_HABITAT[skill],trainingLevel=averageLevel(list.map(p=>level(p,maxLevel))),plan=coursePlan(habitat,{training:true,round,raceLevel:trainingLevel,skill,rng});
 plan.smartTraining=trainingMode===TRAIN_ALL;
 const entries=list.map((p,i)=>{
   const quality=concentration(p,size),timeline=buildTimeline(p,stats(p),plan,quality,i,skill,level(p,maxLevel));
   return {p,team:'you',level:level(p,maxLevel),xpReward:weightedActivityXP(trainingXP(round),courseDifficulty(plan),level(p,maxLevel),true),concentration:quality,timeline,finishMs:Math.round(timeline.duration)};
 });
 return {id:id(),training:true,round,skill,trainingMode,habitat,plan,level:trainingLevel,size,entries,duration:Math.max(...entries.map(e=>e.finishMs)),finished:false,reward:{xp:trainingXP(round),keeperXP:KEEPER_TRAINING_XP},playback:1,elapsed:0};
}
export function completeTraining(state,session){
 if(!session?.training||session.finished)return false;
 session.finished=true;
 session.keeper=recordKeeperTraining(state);
 for(const e of session.entries){
   const p=state.critters.pets.find(p=>p.id===e.p.id);
   e.earned=applyActivity(p,e,session.plan,keeperCap(state),session.entries.length);
   if(p){const r=p.records=recordsOf(p);r.rounds++;r.jumps+=e.timeline.clearedJumps||0;r.stumbles+=e.timeline.failedJumps||0;p.lastTraining={...e.earned,skill:session.skill,round:session.round};}
 }
 if(session.trainingKey)setTrainingRound(state.critters,session.trainingKey,session.round+1);
 if(session.keeper.leveled)advance(state.critters,Date.now(),session.keeper.level);
 return true;
}


export function exploreHabitat(state,habitat,deep=false,rng=Math.random){
 const d=state.critters,h=HABITATS[habitat];if(!h)throw Error('Choose a habitat.');
 const x=d.exploration??=expeditionData(),visits=x.visits[habitat]||0;
 if(deep){if(visits<3)throw Error('Visit this habitat three times to unlock a deep search.');if(state.treats<2)throw Error('You need two treats to search deeper.');state.treats-=2;}
 x.visits[habitat]=visits+1;x.habitat=habitat;x.deep=deep;
 const count=deep?3:rng()<.5?1:2;
 x.encounters=Array.from({length:count},()=>{
   const type=choice(h.types,rng);let p=wildFounder(type,rng);
   if(deep)for(let i=0;i<2&&p.coatRarity==='natural';i++){const trial=wildFounder(type,rng);if(trial.coatRarity!=='natural')p=trial;}
   p.homelands=[habitat];return p;
 });return x.encounters;
}
export function catchEncounter(state,creatureId){
 const d=state.critters,x=d.exploration,p=x?.encounters.find(q=>q.id===creatureId);
 if(!p||x.habitat!==d.habitat)throw Error('This encounter has ended. Explore again.');
 if(state.treats<1)throw Error('You need a treat.');
 state.treats--;x.encounters=x.encounters.filter(q=>q.id!==p.id);x.catches[d.habitat]=(x.catches[d.habitat]||0)+1;
 p.records=recordsOf(p);p.records.wildCaught=1;d.adopted=true;return addPet(d,p);
}
// Championship titles are individual, and a single result settles the entire
// event. Historical records are retained.
function recordChampionship(d,raceId,tier,placement,payout,roster){
 if(placement===1)for(const k of roster){const p=d.pets.find(q=>q.id===k);if(p){p.records=recordsOf(p);p.records.championships++;if(tier)p.championshipTitles=[...new Set([...(p.championshipTitles||[]),tier.slice(-1)])];}}
 d.tournamentHistory.push({id:raceId,tier,placement,bonus:payout});d.tournamentHistory=d.tournamentHistory.slice(-20);
}
// Opponent progression is independent of terrain difficulty and coin/XP
// economics. A minimum level and trained-skill offset distinguish tiers even
// when the player's creature is Lv 1. Each profile targets its assigned leg.
const rivalProfile=(label,description,levelOffset,mixedSkills,capToEntrant,geneRange)=>Object.freeze({label,description,levelOffset,mixedSkills,capToEntrant,geneRange:Object.freeze(geneRange)});
export const RACE_TIERS=Object.freeze({
 practice:{label:'Practice',fee:0,rewards:[0,0,0],xp:.5,difficulty:2,rival:rivalProfile('Easy','2 friendship and skill levels below · wild genetics',-2,false,false,[39,75])},
 circuit1:{label:'Circuit I',fee:0,rewards:[5,0,0],xp:.75,difficulty:1,rival:rivalProfile('Easy','2 friendship and skill levels below · wild genetics',-2,false,false,[39,75])},
 circuit2:{label:'Circuit II',fee:5,rewards:[10,3,0],xp:1,difficulty:2,rival:rivalProfile('Medium','Same friendship level · most skills 1–2 levels below, 3 match',0,true,true,[45,80])},
 circuit3:{label:'Circuit III',fee:10,rewards:[40,10,0],xp:1.5,difficulty:3,rival:rivalProfile('Difficult','Matching friendship and usable skill levels',0,false,true,[55,90])},
 championship1:{label:'Championship I',fee:10,rewards:[80,25,0],xp:1.75,difficulty:1,rival:rivalProfile('Difficult','Matching levels · elite genetics (75–95)',0,false,false,[75,95])},
 championship2:{label:'Championship II',fee:25,rewards:[200,60,0],xp:2,difficulty:2,rival:rivalProfile('Hard','1 friendship and skill level above · elite genetics (85–100)',1,false,false,[85,100])},
 championship3:{label:'Championship III',fee:50,rewards:[400,120,0],xp:2.5,difficulty:3,rival:rivalProfile('Very hard','2 friendship and skill levels above · near-perfect genetics (95–100)',2,false,false,[95,100])}
});
export const STAKES=[1,2,3,5,10];
export const raceStake=(tier,stake)=>RACE_TIERS[tier]?.fee&&STAKES.includes(+stake)?+stake:1;
export const raceFee=(tier,stake=1,factor=1)=>RACE_TIERS[tier].fee*raceStake(tier,stake)*factor;
export const racePayout=(tier,place,stake=1,factor=1)=>(RACE_TIERS[tier].rewards[place-1]||0)*raceStake(tier,stake)*factor;
export const qualified=(p,tier)=>!tier.startsWith('championship')||p?.raceQualifications?.includes(tier.slice(-1));
export function raceConfigReady(d,ids,format,tier){
 if(!RACE_TIERS[tier]||!ids.length||new Set(ids).size!==ids.length)return false;
 if(!ids.every(id=>raceEligible(d,'meadow').some(p=>p.id===id)))return false;
 if(format!=='all'&&ids.length!==+format)return false;
 const racers=ids.map(id=>d.pets.find(p=>p.id===id));
 return format==='all'?racers.every(p=>qualified(p,tier)):racers.some(p=>qualified(p,tier));
}
function randomRaceCourse(tier,rng){
 const difficulty=RACE_TIERS[tier].difficulty,all=Object.keys(HABITATS);
 const kind=difficulty===1?'land':difficulty===2?'mixed':rng()<.5?'mixed':rng()<.5?'obstacles':'endurance';
 const pool=all.filter(k=>kind==='land'?HABITATS[k].domain==='Land':kind==='obstacles'?HABITATS[k].family==='jumper':true);
 return {habitat:choice(pool,rng),kind,seed:Math.floor(rng()*2**31)};
}
function configureTierRace(race,tier,stake,factor=1,fee=0){
 race.tier=tier;race.stake=stake;race.factor=factor;race.entryFee=fee;
 race.reward.coins=racePayout(tier,race.placement,stake,factor);
 const mult=RACE_TIERS[tier].xp*[1.2,1,.8][race.placement-1];
 race.reward.xp=Math.round(trainingXP(1)*mult);
 for(const e of race.entries.filter(e=>e.team==='you')){
  e.xpMultiplier=mult;
  const plan=race.plan.legs[e.leg].plan;
  e.xpReward=weightedActivityXP(trainingXP(1),courseDifficulty(plan),e.level,true)*mult;
  e.xpReward=Math.max(1,Math.round(e.xpReward));
 }
 return race;
}
export function makeTierRace(d,ids,tier,maxLevel=Infinity,stake=1,factor=1,rng=Math.random,fee=0){
 const {habitat,kind,seed}=randomRaceCourse(tier,rng);
 return configureTierRace(makeRace(d,ids,habitat,rng,maxLevel,seed,kind,null,tier),tier,stake,factor,fee);
}

