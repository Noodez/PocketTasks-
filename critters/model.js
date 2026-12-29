import {brainLevel,recordKeeperRace,recordKeeperTraining,KEEPER_RACE_XP,KEEPER_TRAINING_XP} from './player.js?v=023022';
import {GENE_CAP,PREVIOUS_GENE_CAP,normalizeGene,normalizeAnatomy,defaultAnatomy,founderAnatomy,childAnatomy,activeTraits,homesFor,childHomes,inheritedGene,perfectGene,perfectUltimate,perfectedLine,inheritPerfectLine,ANATOMY_CATALOG,HOME_FAMILIES,HOME_IDS,BREED_ONLY} from './genetics.js?v=023022';
import {TERRAINS,coursePlan,buildTimeline,trainingXP,actionXP,activityCounts,courseDifficulty} from './racing2.js?v=023022';
export {GENE_CAP,activeTraits,homesFor,perfectGene,ANATOMY_CATALOG,HOME_FAMILIES,HOME_IDS,BREED_ONLY};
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
export const skillXPRequired=lv=>lv>=100?0:xpRequired(lv);
export const skillXPForLevel=lv=>lv>=100?0:actionXP(lv);
export const skillGainForLevel=lv=>lv>=100?0:skillXPForLevel(lv)/skillXPRequired(lv);
export const skillXPProgress=(p,k)=>skillLevel(p,k)>=100?0:Math.max(0,Math.min(skillXPRequired(skillLevel(p,k))-1,Math.round(((p.training?.[k]||0)%1)*skillXPRequired(skillLevel(p,k)))));
export const skillProgress=(p,k)=>skillLevel(p,k)>=100?100:Math.max(0,Math.min(99,Math.floor(((p.training?.[k]||0)%1)*100+1e-8)));
const roundSkill=x=>Math.round(x*1e9)/1e9;
export const UPDATE='Racing 2.0', SCHEMA=1, STORE='pocket-stable-creatures-v1', HOUR=3600000;
export const TRAITS=['runner','jumper','climber','flier','swimmer'];
export const TYPES={
 runner:{label:'Runner',hue:0,color:'#ce605b',part:'Long, slender running legs',benefit:'Speed & acceleration',drawback:'Less climbing grip'},
 jumper:{label:'Jumper',hue:115,color:'#77ad64',part:'Powerful hindquarters',benefit:'Jump power',drawback:'Higher energy use'},
 climber:{label:'Climber',hue:28,color:'#d39a57',part:'Gripping claws & flexible tail',benefit:'Climbing control',drawback:'Lower top speed'},
 flier:{label:'Flier',hue:282,color:'#a48bcf',part:'Feathered wings',benefit:'Air travel',drawback:'Wing drag & energy use'},
 swimmer:{label:'Swimmer',hue:214,color:'#6c9ece',part:'Webbed paws & paddle tail',benefit:'Swimming speed',drawback:'Less dry-land grip'}
};
export const COAT_RARITIES={natural:'Natural',wild:'Wild spectrum',opal:'Opaline',midnight:'Midnight',gold:'Sunburst'};
export const MARKINGS=['plain','blaze','socks','freckles','piebald','blanket','dapple','sable','countershaded','mask','saddle','roan','brindle','spotted','points','collar','marbled','tipped','tobiano','overo','mealy','dorsal','mottled','ringtail','eartips','two-tone'];
export const MARKING_LABELS={plain:'Solid',blaze:'Face blaze',socks:'Socks',freckles:'Freckles',piebald:'Piebald',blanket:'Spotted blanket',dapple:'Dapple',sable:'Sable',countershaded:'Pale belly',mask:'Face mask',saddle:'Saddle',roan:'Roan',brindle:'Brindle',spotted:'Spotted',points:'Dark points',collar:'White collar',marbled:'Marbled',tipped:'Pale tips',tobiano:'Tobiano',overo:'Overo',mealy:'Mealy muzzle',dorsal:'Dorsal stripe',mottled:'Mottled',ringtail:'Ringed tail',eartips:'Dark ear tips','two-tone':'Two-tone'};
export const STATS=['speed','acceleration','jump','climb','fly','swim','endurance','focus'];
export const STAT_LABELS={speed:'Speed',acceleration:'Acceleration',jump:'Jump power',climb:'Grip',fly:'Flight',swim:'Swim speed',endurance:'Endurance',focus:'Focus'};
export const STAGES=['baby','adult','evolved','ascended'],DURATIONS={baby:24*HOUR},EGG_TIME=12*HOUR,SLOTS=12,PARTY=6;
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
export function defaultCritterData(){return {version:SCHEMA,pets:[],eggs:[],hatchSupplies:Object.fromEntries(Object.keys(HATCH_SUPPLIES).map(k=>[k,0])),discovered:[],party:[],active:null,adopted:false,habitat:'meadow',raceWins:0,best:{},flags:[],npcPool:[],breeder:null}}
// Convert old XP units once per creature, preserving the old level and its
// progress. An exact old ceiling remains an exact ceiling in the new units.
function normalizeCreatureXP(p){
 const xp=num(p.xp,0,0,Number.MAX_SAFE_INTEGER);
 if(p.xpCurveVersion===XP_CURVE_VERSION&&p.xpCurveBase===CREATURE_XP_BASE)return Math.floor(xp);
 const base=p.xpCurveBase===CREATURE_XP_BASE?CREATURE_XP_BASE:PREVIOUS_CREATURE_XP_BASE;
 const lv=1+Math.floor(Math.sqrt(xp/base)),floor=base*(lv-1)**2,cost=base*(2*lv-1);
 return xp===floor+cost-1?xpForLevel(lv+1)-1:Math.min(xpForLevel(lv+1)-1,xpForLevel(lv)+Math.floor((xp-floor)/cost*xpRequired(lv)));
}
function normalizePet(p,now=Date.now()){
 const traits=sorted(p?.traits);if(!traits.length||!p?.id||typeof p.id!=='string')return null;
 return {...p,name:String(p.name||'Critter').slice(0,30),traits,hue:num(p.hue,traitHue(traits),0,359.999),saturation:num(p.saturation,.52,.30,.83),shade:num(p.shade,0,-.20,.22),stage:STAGES.includes(p.stage)?p.stage:'adult',stageEnd:num(p.stageEnd,now,0,Number.MAX_SAFE_INTEGER),lastFed:num(p.lastFed,0,0,Number.MAX_SAFE_INTEGER),xp:normalizeCreatureXP(p),xpCurveBase:CREATURE_XP_BASE,xpCurveVersion:XP_CURVE_VERSION,parents:Array.isArray(p.parents)?p.parents.filter(x=>typeof x==='string').slice(0,2):[],marking:MARKINGS.includes(p.marking)?p.marking:'plain',coatRarity:Object.hasOwn(COAT_RARITIES,p.coatRarity)?p.coatRarity:'natural',geneCap:GENE_CAP,anatomy:normalizeAnatomy(p),homelands:homesFor(p),potential:Object.fromEntries(STATS.map(k=>[k,normalizeGene(p.potential?.[k],p.geneCap??PREVIOUS_GENE_CAP)])),training:Object.fromEntries(STATS.map(k=>[k,num(p.training?.[k],0,0,99)])),mutationRates:Object.fromEntries(['specialties','hue','saturation','shade','marking',...STATS].map(k=>[k,num(p.mutationRates?.[k],.001,.0001,.05)])),mutations:Array.isArray(p.mutations)?p.mutations:[]};
}
export function normalizeData(raw,now=Date.now(),maxLevel=1){
 const d=defaultCritterData();if(!raw)return d;
 d.pets=(Array.isArray(raw.pets)?raw.pets:[]).map(p=>normalizePet(p,now)).filter(Boolean);
 d.pets=d.pets.filter((p,i,a)=>a.findIndex(q=>q.id===p.id)===i);
 d.eggs=(Array.isArray(raw.eggs)?raw.eggs:[]).filter(e=>e&&typeof e.id==='string'&&Number.isFinite(e.readyAt)&&e.child).map(e=>({...e,child:normalizePet(e.child,now)})).filter(e=>e.child).slice(0,SLOTS);
 d.hatchSupplies=Object.fromEntries(Object.keys(HATCH_SUPPLIES).map(k=>[k,supplyCount(raw,k)]));
 d.discovered=[...new Set([...(Array.isArray(raw.discovered)?raw.discovered:[]).filter(x=>typeof x==='string'),...d.pets.map(p=>specialtyKey(p.traits))])];
 d.party=[...new Set((Array.isArray(raw.party)?raw.party:[]).filter(x=>d.pets.some(p=>p.id===x)))].slice(0,PARTY);
 if(!Array.isArray(raw.party)&&d.pets.length)d.party=d.pets.slice(0,PARTY).map(p=>p.id);
 d.active=d.party.includes(raw.active)?raw.active:d.party[0]||null;d.adopted=!!raw.adopted||d.pets.length>0;
 d.habitat=Object.hasOwn(HABITATS,raw.habitat)?raw.habitat:'meadow';
 d.raceWins=num(raw.raceWins,0,0,1e9);d.best=raw.best&&typeof raw.best==='object'?raw.best:{};
 d.flags=Array.isArray(raw.flags)?raw.flags.slice(0,20):[];
 d.npcPool=(Array.isArray(raw.npcPool)?raw.npcPool:[]).map(p=>normalizePet(p,now)).filter(Boolean).slice(-64);
 if(raw.breeder&&Array.isArray(raw.breeder.children))d.breeder={id:String(raw.breeder.id||id()),parents:Array.isArray(raw.breeder.parents)?raw.breeder.parents.slice(0,2):[],children:raw.breeder.children.map(p=>normalizePet(p,now)).filter(Boolean).slice(0,10),buybackPrice:Number.isFinite(raw.breeder.buybackPrice)?Math.max(1,Math.floor(raw.breeder.buybackPrice)):1};
 advance(d,now,maxLevel);return d;
}
export function founder(type,rng=Math.random){if(!TRAITS.includes(type))type=choice(TRAITS,rng);return {id:id(),name:choice(names,rng),traits:[type],anatomy:founderAnatomy(type,rng),homelands:[choice(HOME_FAMILIES[type],rng)],geneCap:GENE_CAP,...randomCoat([type],rng),coatRarity:'natural',stage:'adult',stageEnd:0,lastFed:0,xp:0,xpCurveBase:CREATURE_XP_BASE,xpCurveVersion:XP_CURVE_VERSION,parents:[],potential:Object.fromEntries(STATS.map(k=>[k,Math.round(random(39,75,rng))])),training:Object.fromEntries(STATS.map(k=>[k,0])),mutationRates:Object.fromEntries(['specialties','hue','saturation','shade','marking',...STATS].map(k=>[k,random(.0001,.05,rng)])),mutations:[]}}
// A wild encounter can produce a wider spectrum than the founder palettes.
export function wildFounder(type,rng=Math.random){
 const p=founder(type,rng),roll=rng();
 if(roll<.0015)Object.assign(p,{coatRarity:'gold',hue:random(39,55,rng),saturation:.83,shade:.10,marking:'tipped'});
 else if(roll<.0075)Object.assign(p,{coatRarity:'midnight',hue:random(220,290,rng),saturation:.67,shade:-.20,marking:'points'});
 else if(roll<.02)Object.assign(p,{coatRarity:'opal',hue:random(0,359.99,rng),saturation:.30,shade:.22,marking:'mottled'});
 else if(roll<.06)Object.assign(p,{coatRarity:'wild',hue:(p.hue+random(55,170,rng))%360,saturation:random(.52,.83,rng),shade:random(-.15,.2,rng)});
 return p;
}
export function inheritTraits(a,b,rng=Math.random){
 const aa=sorted(a),bb=sorted(b),u=sorted([...aa,...bb]),max=Math.max(aa.length,bb.length);
 let n=rng()<.5?aa.length:bb.length;
 if(max===1&&u.length===2)n=rng()<.5?1:2;
 if(u.length>max&&rng()<.01)n=max+1;
 n=clamp(n,1,u.length);
 const result=[],pool=[...u];
 while(result.length<n){const weights=pool.map(t=>aa.includes(t)&&bb.includes(t)?3:1);let roll=rng()*weights.reduce((x,y)=>x+y,0),i=0;while(i<pool.length-1&&(roll-=weights[i])>=0)i++;result.push(pool.splice(i,1)[0]);}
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
 p.anatomy=childAnatomy(a,b,p.traits,rng);p.homelands=childHomes(a,b,rng);p.perfectLine=inheritPerfectLine(p,a,b,STATS);
 return p;
}
export function addPet(d,p){
 const used=new Set(d.pets.map(q=>q.name));if(used.has(p.name))p.name=names.find(n=>!used.has(n))||p.name+' '+(d.pets.length+1);
 d.pets.push(p);if(d.party.length<PARTY)d.party.push(p.id);if(!d.active)d.active=p.id;
 const key=specialtyKey(p.traits);if(!d.discovered.includes(key))d.discovered.push(key);return p;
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
 if(a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(x=>b.parents.includes(x)))throw Error('Choose unrelated creatures.');
 if(d.eggs.length>=SLOTS)throw Error('All 12 hatchery slots are occupied.');
 const egg={id:id(),readyAt:now+EGG_TIME,child:childOf(a,b,rng)};d.eggs.push(egg);return egg;
}
// Broad tiers conceal exact underlying parent values while rewarding genetic quality.
export function breedingQuote(a,b,count=1){
 if(![1,5,10].includes(count))throw Error('Choose a litter size.');
 const mean=[a,b].flatMap(p=>STATS.map(k=>normalizeGene(p?.potential?.[k],p?.geneCap??PREVIOUS_GENE_CAP))).reduce((sum,n)=>sum+n,0)/(2*STATS.length);
 const tier=Math.min(6,Math.max(0,Math.floor((mean-60)/10)));
 const single=100+40*tier,buyback=Math.ceil(single*.2);
 const commission=count===1?single-buyback:Math.ceil(count*single*(count===5?.65:.55));
 return {single,custom:2*single,commission,buyback,total:commission+count*buyback,tier};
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
 if(!a||!b||a.id===b.id||![1,5,10].includes(count))throw Error('Choose two different parents and a preview size.');
 return Array.from({length:count},()=>childOf(a,b,rng));
}
function validPair(a,b){
 if(!a||!b||a.id===b.id||!isMature(a)||!isMature(b))throw Error('Choose two different adult creatures.');
 if(a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(x=>b.parents.includes(x)))throw Error('Choose unrelated creatures.');
}
// A custom order purchases one existing preview roll, not another roll.
export function buyCustomPup(state,a,b,preview,now=Date.now()){
 const d=state.critters;validPair(a,b);
 if(!d.pets.includes(a)||!d.pets.includes(b))throw Error('Choose owned parents.');
 if(!preview||!preview.id||preview.parents?.length!==2||!preview.parents.includes(a.id)||!preview.parents.includes(b.id))throw Error('Choose a current preview pup from these parents.');
 if(d.pets.some(p=>p.id===preview.id)||d.eggs.some(e=>e.child.id===preview.id)||d.breeder?.children.some(p=>p.id===preview.id)||d.npcPool?.some(p=>p.id===preview.id))throw Error('This pup has already been purchased.');
 if(d.eggs.length>=SLOTS)throw Error('All 12 hatchery slots are occupied.');
 const price=breedingQuote(a,b).custom;
 if(!Number.isFinite(state.coins)||state.coins<price)throw Error('You need '+price+' coins.');
 // Copy rather than modifying the preview, keeping all inherited genetics and lineage.
 const child=structuredClone(preview);delete child.previewLabel;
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
export function hatch(d,eggId,now=Date.now()){
 const e=d.eggs.find(x=>x.id===eggId);if(!e||e.readyAt>now)throw Error('This egg is still incubating.');
 d.eggs=d.eggs.filter(x=>x.id!==eggId);e.child.stage='baby';e.child.stageEnd=now+DURATIONS.baby;return addPet(d,e.child);
}
export function feed(d,p,now=Date.now(),maxLevel=Infinity){
 advance(d,now,maxLevel);if(p.lastFed&&now-p.lastFed<2*HOUR)throw Error('This creature is still full.');
 p.lastFed=now;const earned=grantXP(p,5,maxLevel);if(p.stage==='baby')p.stageEnd=Math.max(now,p.stageEnd-HOUR);advance(d,now,maxLevel);return earned;
}
export function stats(p){
 const s=Object.fromEntries(STATS.map(k=>{const trained=p.training?.[k]??0;return [k,(p.potential?.[k]??50)+Math.min(30,trained)+Math.max(0,trained-30)*.30]}));
 const t=activeTraits(p),has=x=>t.includes(x),a=normalizeAnatomy(p),boost=p.stage==='ascended'?1.22:p.stage==='evolved'?1.10:1;
 if(has('runner')){s.speed+=22*boost;s.acceleration+=12*boost;s.climb-=12}
 if(has('jumper')){s.jump+=23*boost;s.endurance-=9}
 if(has('climber')){s.climb+=25*boost;s.speed-=9}
 if(has('flier')){s.fly+=(a.back==='greatwing'?42:35)*boost;s.speed-=5;s.endurance-=12}else s.fly=0;
 if(has('swimmer')){s.swim+=26*boost;s.climb-=8;s.acceleration-=5}
 if(has('flier')&&has('swimmer')&&!has('runner')){s.speed-=12;s.acceleration-=8}
 if(a.back==='downforce')s.acceleration+=4*boost;
 if(a.back==='fins')s.swim+=4*boost;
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
export const keeperCap=state=>brainLevel(state.player);
export const xpCeiling=maxLevel=>maxLevel===Infinity?Infinity:xpForLevel(Math.max(1,maxLevel)+1)-1;
export const xpRoom=(p,maxLevel)=>Math.max(0,xpCeiling(maxLevel)-(p.xp||0));
export function grantXP(p,amount,maxLevel=Infinity){
 const earned=Math.min(Math.max(0,amount),xpRoom(p,maxLevel));
 p.xp=(p.xp||0)+earned;if(isMature(p))advancePet(p,Date.now(),maxLevel);return earned;
}
// Skill levels may not advance beyond the creature's usable level (or 100).
// Preserve any legacy over-cap training without allowing new skill XP to bank.
export const skillCap=(p,maxLevel=Infinity)=>Math.min(100,level(p,maxLevel));
export const skillRoom=(p,k,maxLevel=Infinity)=>p&&STATS.includes(k)?Math.max(0,skillCap(p,maxLevel)-1-(p.training?.[k]||0)):0;
export const canTrainSkill=(p,k,maxLevel=Infinity)=>skillRoom(p,k,maxLevel)>0;
export const canTrain=(p,maxLevel=Infinity,k)=>!!p&&(xpRoom(p,maxLevel)>0||(k?canTrainSkill(p,k,maxLevel):STATS.some(key=>(key!=='fly'||activeTraits(p).includes('flier'))&&canTrainSkill(p,key,maxLevel))));
export function grantSkillXP(p,k,amount,maxLevel=Infinity){
 if(!p||!STATS.includes(k)||!canTrainSkill(p,k,maxLevel))return 0;
 const cap=skillCap(p,maxLevel);let lv=skillLevel(p,k),progress=skillXPProgress(p,k),remaining=Math.max(0,Math.floor(amount)),earned=0;
 while(remaining>0&&lv<cap){
   const need=skillXPRequired(lv)-progress,take=Math.min(need,remaining);
   progress+=take;earned+=take;remaining-=take;
   if(progress>=skillXPRequired(lv)){lv++;progress=0;}
 }
 if(earned)p.training[k]=roundSkill(lv-1+(lv<cap?progress/skillXPRequired(lv):0));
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
   const earned=grantSkillXP(p,k,Math.max(1,Math.round(base*count)),maxLevel);
   if(earned>0)skills[k]=earned;
 }
 return {xp,stat:skills[plan.skill]||0,skills};
}
export function formatTime(ms){if(ms<=0)return 'Ready';const n=Math.max(1,Math.ceil(ms/1000)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return h?h+'h '+m+'m':m?m+'m '+s+'s':s+'s'}

// Every entrant runs the same course. Teams finish on their mean member time,
// not on their single fastest runner, so every selected creature matters.
export const RACE_FORMATS={1:'Solo',2:'Duo',3:'Trio'};
export function raceEligible(d,habitat){
 const h=HABITATS[habitat];if(!h)return [];
 return d.party.map(id=>d.pets.find(p=>p.id===id)).filter(p=>isMature(p));
}
// Focus is inherited and trainable. More nearby competitors cost concentration;
// better focus resists that cost without ever granting a crowd bonus.
export function concentration(p,crowd=1){
 return clamp(1-Math.max(0,crowd-1)*(.10-clamp(stats(p).focus,0,150)*.0005),.55,1);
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
export function makeRace(d,ids,habitat,rng=Math.random,maxLevel=Infinity){
 const h=HABITATS[habitat],count=ids.length;
 if(!h||!Object.hasOwn(RACE_FORMATS,count)||new Set(ids).size!==count)throw Error('Choose 1, 2 or 3 different racers.');
 const eligible=raceEligible(d,habitat),players=ids.map(id=>eligible.find(p=>p.id===id));
 if(players.some(p=>!p))throw Error('Select adult creatures from your party.');
 const used=new Set(players.map(p=>p.name)),pool=[...(d.npcPool||[])];
 const playerLevels=players.map(p=>level(p,maxLevel));
 const rivals=Array.from({length:count},(_,i)=>{
 const p=pool.length&&rng()<.35?{...pool.splice(Math.floor(rng()*pool.length),1)[0]}:founder(choice(h.types,rng),rng);
 if(used.has(p.name))p.name='Rival '+(i+1);used.add(p.name);
 // Create a race-local rival snapshot; never mutate an NPC's stored genetics or level.
 const target=Math.max(1,playerLevels[i]+Math.round((rng()-.5)*Math.min(6,playerLevels[i]*.1)));
 p.xp=xpForLevel(target);p.xpCurveBase=CREATURE_XP_BASE;p.xpCurveVersion=XP_CURVE_VERSION;p.stage='adult';p.stageEnd=0;
 p.training=Object.fromEntries(STATS.map(k=>[k,Math.min(99,target-1,Math.max(Math.round((target-1)*.15),Math.round((players[i].training?.[k]||0)*(.70+.35*rng()))))]));
 advancePet(p,Date.now(),Infinity);return p;
 });
 const rivalLevels=rivals.map(p=>level(p)),raceLevel=averageLevel([...playerLevels,...rivalLevels]);
 const plan=coursePlan(habitat,{rng,raceLevel});
 const entries=[...players.map((p,i)=>({p,team:'you',level:playerLevels[i]})),...rivals.map((p,i)=>({p,team:'rival',level:rivalLevels[i]}))].map((e,i)=>{
   const quality=concentration(e.p,count*2),timeline=buildTimeline(e.p,stats(e.p),plan,quality,i,undefined,e.level);
   return {...e,concentration:quality,timeline,finishMs:Math.round(timeline.duration)};
 });
 const playerMs=raceMean(entries.filter(e=>e.team==='you')),rivalMs=raceMean(entries.filter(e=>e.team==='rival'));
 const outcome=Math.abs(playerMs-rivalMs)<1?'draw':playerMs<rivalMs?'win':'loss';
 const reward={xp:outcome==='win'?30:outcome==='draw'?20:15,keeperXP:KEEPER_RACE_XP[outcome],coins:(outcome==='win'?8:outcome==='draw'?5:3)+(count-1)*(outcome==='win'?4:2)};
 for(const e of entries)if(e.team==='you')e.xpReward=weightedActivityXP(reward.xp,raceLevel,e.level);
 return {id:id(),size:count,habitat,plan,level:raceLevel,entries,playerMs,rivalMs,outcome,reward,finished:false,duration:Math.max(...entries.map(e=>e.finishMs)),playback:1,elapsed:0};
}
export function completeRace(state,race){
 if(!race||race.finished)return false;
 race.finished=true;
 // Unlock the newly earned keeper level before paying each creature.
 race.keeper=recordKeeperRace(state,race.outcome);
 for(const e of race.entries)if(e.team==='you'){
   const owned=state.critters.pets.find(p=>p.id===e.p.id);
   e.earned=applyActivity(owned,e,race.plan,keeperCap(state),race.entries.length);
 }
 if(race.keeper.leveled)advance(state.critters,Date.now(),race.keeper.level);
 state.coins+=race.reward.coins;
 if(race.outcome==='win')state.critters.raceWins++;
 const key=race.habitat+':'+race.size+':'+race.plan.sections,old=state.critters.best[key];
 state.critters.best[key]=Number.isFinite(old)?Math.min(old,race.playerMs):race.playerMs;
 return true;
}

// Practice is one shared session. XP is weighted by group level and awarded
// only after the slowest participant finishes; keeper XP is one per group.
export const TRAIN_HABITAT={speed:'meadow',acceleration:'meadow',jump:'highlands',climb:'woodland',fly:'sky',swim:'lake',endurance:'meadow',focus:'meadow'};
export function makeTraining(d,ids,skill,maxLevel=Infinity,round=1,rng=Math.random){
 if(!STATS.includes(skill)||ids.length<1||ids.length>PARTY||new Set(ids).size!==ids.length)throw Error('Choose your training creatures and skill.');
 const list=ids.map(id=>d.party.includes(id)?d.pets.find(p=>p.id===id):null);
 if(list.some(p=>!p))throw Error('Choose creatures from your party.');
 if(skill==='fly'&&list.some(p=>!activeTraits(p).includes('flier')))throw Error('Every creature training flight needs functional wings.');
 if(!list.some(p=>canTrain(p,maxLevel)))throw Error('Everyone is at the keeper level cap and the selected skill cap. Level up or choose another skill.');
 const size=ids.length,habitat=TRAIN_HABITAT[skill],trainingLevel=averageLevel(list.map(p=>level(p,maxLevel))),plan=coursePlan(habitat,{training:true,round,raceLevel:trainingLevel,skill,rng});
 const entries=list.map((p,i)=>{
   const quality=concentration(p,size),timeline=buildTimeline(p,stats(p),plan,quality,i,skill,level(p,maxLevel));
   return {p,team:'you',level:level(p,maxLevel),xpReward:weightedActivityXP(trainingXP(round),courseDifficulty(plan),level(p,maxLevel),true),concentration:quality,timeline,finishMs:Math.round(timeline.duration)};
 });
 return {id:id(),training:true,round,skill,habitat,plan,level:trainingLevel,size,entries,duration:Math.max(...entries.map(e=>e.finishMs)),finished:false,reward:{xp:trainingXP(round),keeperXP:KEEPER_TRAINING_XP},playback:1,elapsed:0};
}
export function completeTraining(state,session){
 if(!session?.training||session.finished)return false;
 session.finished=true;
 session.keeper=recordKeeperTraining(state);
 for(const e of session.entries){
   const p=state.critters.pets.find(p=>p.id===e.p.id);
   e.earned=applyActivity(p,e,session.plan,keeperCap(state),session.entries.length);
 }
 if(session.keeper.leveled)advance(state.critters,Date.now(),session.keeper.level);
 return true;
}

