// Wild Bloodlines: the species profile is a default combination of reusable parts.
// Existing saved breed IDs are unchanged.
const horse=(body='standard-equine', extra={})=>({body,ears:'horse-ears',mane:'long-mane',tail:'horse-tail',...extra});
const deer=(head,extra={})=>({body:'slender-hoofed',ears:'deer-ears',tail:'deer-tail',head,...extra});
const antelope=(head,extra={})=>({body:'slender-hoofed',ears:'deer-ears',tail:'zebra-tail',head,...extra});
const camelid=(extra={})=>({body:'camelid',ears:'camelid-ears',tail:'llama-tail',...extra});
export const PROFILES = {
  Arabian:horse('refined-equine'),
  Clydesdale:horse('stocky-equine',{feathering:'hoof-feathering'}),
  Haflinger:horse('stocky-equine'),
  Shetland:horse('miniature-pony'),
  "Przewalski":horse('stocky-equine',{mane:'upright-mane'}),
  Friesian:horse('stocky-equine',{feathering:'hoof-feathering'}),
  "Norwegian Fjord":horse('stocky-equine',{mane:'upright-mane'}),
  "Akhal-Teke":horse('refined-equine',{mane:'short-mane'}),
  Appaloosa:horse('standard-equine',{pattern:'appaloosa'}),
  "Quarter Horse":horse('standard-equine'),
  Thoroughbred:horse('refined-equine',{mane:'short-mane'}),
  Shire:horse('stocky-equine',{feathering:'hoof-feathering'}),
  Mustang:horse('standard-equine'),
  Andalusian:horse('standard-equine',{mane:'long-mane'}),
  Icelandic:horse('miniature-pony',{mane:'long-mane'}),
  "Gypsy Vanner":horse('stocky-equine',{feathering:'hoof-feathering'}),
  Marwari:horse('refined-equine',{ears:'marwari-ears'}),
  "Paint Horse":horse('standard-equine',{pattern:'pinto'}),
  "Plains Zebra":horse('standard-equine',{mane:'upright-mane',tail:'zebra-tail',pattern:'zebra'}),
  "Grevy's Zebra":horse('refined-equine',{mane:'upright-mane',tail:'zebra-tail',pattern:'grevy'}),
  Donkey:horse('miniature-pony',{ears:'donkey-ears',mane:'upright-mane',tail:'zebra-tail'}),
  Mule:horse('standard-equine',{ears:'donkey-ears',mane:'short-mane',tail:'zebra-tail'}),
  "White-tailed Deer":deer('whitetail-antlers'),
  Moose:deer('moose-antlers',{body:'heavy-hoofed',beard:'beard'}),
  Elk:deer('elk-antlers',{body:'heavy-hoofed',ruff:'neck-ruff'}),
  Reindeer:deer('reindeer-antlers',{ruff:'neck-ruff'}),
  "Fallow Deer":deer('fallow-antlers',{pattern:'deer-spots'}),
  "Sika Deer":deer('sika-antlers',{pattern:'deer-spots'}),
  Muntjac:deer('muntjac-antlers',{body:'miniature-pony'}),
  Pronghorn:antelope('pronghorn-horns',{tail:'deer-tail'}),
  Kudu:antelope('kudu-horns',{pattern:'kudu'}),
  Oryx:antelope('oryx-horns'),
  Gazelle:antelope('gazelle-horns',{tail:'deer-tail'}),
  Saiga:antelope('saiga-horns',{tail:'deer-tail'}),
  Blackbuck:antelope('blackbuck-horns',{tail:'deer-tail'}),
  Impala:antelope('gazelle-horns'),
  Wildebeest:antelope('wildebeest-horns',{body:'heavy-hoofed',mane:'upright-mane',beard:'beard'}),
  Eland:antelope('kudu-horns',{body:'heavy-hoofed'}),
  Alpaca:camelid({ruff:'neck-ruff'}),
  Llama:camelid(),
  "Bactrian Camel":camelid({body:'large-camel',ears:'camel-ears',tail:'camel-tail',hump:'double-hump',ruff:'neck-ruff'}),
  "Dromedary Camel":camelid({body:'large-camel',ears:'camel-ears',tail:'camel-tail',hump:'single-hump'}),
  Vicuna:camelid(),
  Okapi:{body:'okapi',head:'okapi-ossicones',ears:'deer-ears',mane:'upright-mane',tail:'zebra-tail',pattern:'okapi'},
};
// Preferred founder colors are drawn from existing coat alleles. These are
// tendencies, not hard restrictions on hybrids or existing saved creatures.
const FOUNDER_COATS=Object.freeze({
 Friesian:['Black','Black','Black','Black','Dark Bay'],
 Haflinger:['Chestnut','Palomino','Chestnut','Palomino'],
 'Norwegian Fjord':['Buckskin','Buckskin','Buckskin','Cream'],
 Przewalski:['Buckskin','Buckskin','Bay'],
 'Plains Zebra':['Dapple Gray','Dapple Gray','Silver Dapple'],
 "Grevy's Zebra":['Dapple Gray','Dapple Gray','Silver Dapple'],
 Donkey:['Dapple Gray','Silver Dapple','Dark Bay','Dapple Gray'],
 'White-tailed Deer':['Chestnut','Bay','Buckskin'],
 'Fallow Deer':['Buckskin','Chestnut','Bay'],
 'Sika Deer':['Chestnut','Bay','Dark Bay'],
 Moose:['Dark Bay','Dark Bay','Black','Bay'],
 Elk:['Bay','Buckskin','Dark Bay'],
 Reindeer:['Dapple Gray','Silver Dapple','Dark Bay'],
 Muntjac:['Chestnut','Bay','Dark Bay'],
 Pronghorn:['Buckskin','Palomino','Chestnut'],
 Kudu:['Buckskin','Dapple Gray','Silver Bay','Bay'],
 Oryx:['Cream','Buckskin','Dapple Gray'],
 Gazelle:['Buckskin','Palomino','Chestnut'],
 Saiga:['Buckskin','Cream','Palomino'],
 Blackbuck:['Dark Bay','Black','Bay'],
 Impala:['Chestnut','Buckskin','Bay'],
 Wildebeest:['Blue Roan','Dark Bay','Dapple Gray'],
 Eland:['Buckskin','Bay','Silver Bay'],
 'Bactrian Camel':['Buckskin','Palomino','Chestnut','Bay'],
 'Dromedary Camel':['Buckskin','Palomino','Cream','Chestnut'],
 Vicuna:['Buckskin','Palomino','Chestnut'],
 Okapi:['Dark Bay','Bay','Dark Bay'],
});
export function founderCoat(breed,rng=Math.random){
 const list=FOUNDER_COATS[breed];
 return list&&rng()<.90?list[Math.min(list.length-1,Math.floor(rng()*list.length))]:null;
}
export const BREED_NAMES = Object.keys(PROFILES);
// Presentation and encounters are classified without changing persisted breed IDs.
export const BREED_GROUPS = Object.freeze([
  {label:'Domestic horses', breeds:['Arabian','Clydesdale','Haflinger','Shetland','Friesian','Norwegian Fjord','Akhal-Teke','Appaloosa','Quarter Horse','Thoroughbred','Shire','Andalusian','Icelandic','Gypsy Vanner','Marwari','Paint Horse']},
  {label:'Wild-caught equines', breeds:['Mustang','Przewalski','Plains Zebra',"Grevy's Zebra",'Donkey','Mule']},
  {label:'Deer', breeds:BREED_NAMES.slice(22,29)},
  {label:'Antelope & pronghorn', breeds:BREED_NAMES.slice(29,38)},
  {label:'Camelids & okapi', breeds:BREED_NAMES.slice(38)}
]);
// Whole-model families replace separately inherited anatomy. Legacy breed IDs remain valid.
export const MODEL_BREEDS=Object.freeze({
 arabian:'Arabian',clydesdale:'Clydesdale',haflinger:'Haflinger',shetland:'Shetland',marwari:'Marwari',
 zebra:'Plains Zebra',donkey:'Donkey',deer:'White-tailed Deer',moose:'Moose',kudu:'Kudu',
 llama:'Llama',bactrian:'Bactrian Camel',okapi:'Okapi'
});
const modelAliases={
 arabian:['Arabian','Thoroughbred','Akhal-Teke','Andalusian'],
 clydesdale:['Clydesdale','Friesian','Shire','Gypsy Vanner'],
 haflinger:['Haflinger','Norwegian Fjord','Przewalski','Appaloosa','Quarter Horse','Mustang','Paint Horse'],
 shetland:['Shetland','Icelandic'],marwari:['Marwari'],
 zebra:['Plains Zebra',"Grevy's Zebra"],donkey:['Donkey','Mule'],
 deer:['White-tailed Deer','Reindeer','Fallow Deer','Sika Deer','Muntjac'],
 moose:['Moose','Elk','Wildebeest'],kudu:['Pronghorn','Kudu','Oryx','Gazelle','Saiga','Blackbuck','Impala','Eland'],
 llama:['Alpaca','Llama','Vicuna'],bactrian:['Bactrian Camel','Dromedary Camel'],okapi:['Okapi']
};
const modelByBreed=Object.fromEntries(Object.entries(modelAliases).flatMap(([model,breeds])=>breeds.map(breed=>[breed,model])));
export const wholeModelFor=horse=>Object.hasOwn(MODEL_BREEDS,horse?.modelId)?horse.modelId:modelByBreed[horse?.breed]||'haflinger';
export const DOMESTIC_EQUINES=Object.values(MODEL_BREEDS).slice(0,5);
export const WILD_BREEDS=Object.values(MODEL_BREEDS).slice(5);
export const SPAWN_BREEDS=Object.freeze([...DOMESTIC_EQUINES,...WILD_BREEDS]);
export const SPAWN_GROUPS=[
 {label:'Domestic',breeds:DOMESTIC_EQUINES},
 {label:'Wild-caught',breeds:WILD_BREEDS},
 {label:'Legacy breeds',breeds:BREED_NAMES.filter(b=>!SPAWN_BREEDS.includes(b))}
];
export const PATTERN_NAMES={zebra:'Zebra stripes',grevy:'Fine zebra stripes','deer-spots':'Deer spots',appaloosa:'Appaloosa',okapi:'Okapi stripes',pinto:'Pinto',kudu:'Kudu stripes'};
export const ACTIVE_MORPH=['antlerSize','hornSize','wingSize','patternScale','patternDensity'];
export function founderAppearance(breed,rng=Math.random){
 const p={...getDefaultProfile(breed)};
 // Coat variants remain discoverable even when old breed IDs stop spawning.
 if(!p.pattern&&DOMESTIC_EQUINES.includes(breed)&&rng()<.16)p.pattern=rng()<.55?'pinto':'appaloosa';
 if(breed==='Plains Zebra'&&rng()<.18)p.pattern='grevy';
 if(breed==='White-tailed Deer'&&rng()<.33)p.pattern='deer-spots';
 return p;
}
export function wholeInheritance(bodyParent,colorParent,headParent){
 const p=appearanceFor(bodyParent),color=appearanceFor(colorParent);
 const appearance={...p,head:appearanceFor(headParent).head??null,pattern:color.pattern??null,patternSeed:colorParent.appearance?.patternSeed,dualHorns:false};
 const morphology={...morphologyFor(bodyParent),antlerSize:morphologyFor(headParent).antlerSize,patternScale:morphologyFor(colorParent).patternScale,patternDensity:morphologyFor(colorParent).patternDensity};
 return {modelId:wholeModelFor(bodyParent),appearance,morphology,anatomy:anatomyFor(bodyParent)};
}
const displayNames={
  Shetland:'Shetland Pony',Przewalski:"Przewalski’s Horse",'Quarter Horse':'American Quarter Horse',
  'Paint Horse':'American Paint Horse',Icelandic:'Icelandic Horse',Vicuna:'Vicuña',"Grevy's Zebra":"Grévy’s Zebra",
};
export const profileName = id => displayNames[id] || id || 'Haflinger';
export const BODY_NAMES=['standard-equine','stocky-equine','slender-hoofed','heavy-hoofed','camelid','miniature-pony','refined-equine','large-camel','okapi'];
export const TRAIT_OPTIONS={
  head:['whitetail-antlers','moose-antlers','elk-antlers','reindeer-antlers','fallow-antlers','sika-antlers','muntjac-antlers','oryx-horns','kudu-horns','pronghorn-horns','blackbuck-horns','gazelle-horns','saiga-horns','wildebeest-horns','okapi-ossicones'],
  ears:['horse-ears','donkey-ears','deer-ears','camelid-ears','marwari-ears','camel-ears'],
  mane:['short-mane','long-mane','upright-mane','curly-mane'],
  tail:['horse-tail','zebra-tail','deer-tail','llama-tail','camel-tail'],
  hump:['single-hump','double-hump'],
  feathering:['hoof-feathering'],
  ruff:['neck-ruff'],
  beard:['beard'],
  pattern:['zebra','grevy','deer-spots','appaloosa','okapi','pinto','kudu'],
};
export const TRAIT_SLOTS=Object.keys(TRAIT_OPTIONS);
export function getDefaultProfile(breed) {return PROFILES[breed] || PROFILES.Haflinger;}
export function appearanceFor(horse){
  const p={...getDefaultProfile(horse.breed)};
  if (horse.appearance && typeof horse.appearance==='object') {
    for(const slot of TRAIT_SLOTS) {
      const val=horse.appearance[slot];
      if(val===null || TRAIT_OPTIONS[slot].includes(val)) p[slot]=val;
    }
    // Body overrides are only a sprite-preview feature; normal creatures use their breed.
    if(BODY_NAMES.includes(horse.appearance.body)) p.body=horse.appearance.body;
  }
  // Older founder camels used llama attachments; use the correct anatomy.
  if(!horse.anatomy&&!horse.carriedBreed&&['Bactrian Camel','Dromedary Camel'].includes(horse.breed)){if(p.ears==='camelid-ears')p.ears='camel-ears';if(p.tail==='llama-tail')p.tail='camel-tail';}
  p.dualHorns=horse.appearance?.dualHorns===true;
  return p;
}
export function inheritAppearance(a,b,rng=Math.random,breed){
  const pa=appearanceFor(a),pb=appearanceFor(b);
  const result={};
  // A mutated body template follows its parent when that parent's breed is expressed.
  // Normal breed throwbacks retain their original profile.
  if(breed){
    const matched=[a,b].filter(p=>p.breed===breed);
    result.body=matched.length?appearanceFor(matched.length===1?matched[0]:matched[rng()<.5?0:1]).body:getDefaultProfile(breed).body;
  }
  for(const k of TRAIT_SLOTS){const parent=rng()<.5?a:b,p=parent===a?pa:pb;result[k]=p[k]??null;if(k==='pattern'&&Number.isInteger(parent.appearance?.patternSeed))result.patternSeed=parent.appearance.patternSeed>>>0;}
  return result;
}

// Numeric morphology genes are multipliers of the authored base sprite/trait.
// Missing, non-finite or out-of-range values are handled conservatively.
export const MORPH_SCHEMA=Object.freeze({
  height:{default:1,min:.78,max:1.24,spawn:[.96,1.04]},
  bodyLength:{default:1,min:.80,max:1.23,spawn:[.96,1.04]},
  bodyWidth:{default:1,min:.78,max:1.28,spawn:[.95,1.05]},
  neckLength:{default:1,min:.78,max:1.25,spawn:[.94,1.06]},
  legLength:{default:1,min:.78,max:1.25,spawn:[.94,1.06]},
  headSize:{default:1,min:.80,max:1.23,spawn:[.95,1.05]},
  muzzleLength:{default:1,min:.78,max:1.25,spawn:[.94,1.06]},
  earSize:{default:1,min:.65,max:1.40,spawn:[.9,1.1]},
  maneLength:{default:1,min:.65,max:1.40,spawn:[.9,1.1]},
  tailLength:{default:1,min:.65,max:1.40,spawn:[.9,1.1]},
  antlerSize:{default:1,min:.65,max:1.45,spawn:[.88,1.12]},
  hornSize:{default:1,min:.65,max:1.45,spawn:[.9,1.1]},
  wingSize:{default:1,min:.76,max:1.26,spawn:[.94,1.06]},
  humpSize:{default:1,min:.68,max:1.32,spawn:[.92,1.08]},
  furSize:{default:1,min:.70,max:1.35,spawn:[.9,1.1]},
  patternScale:{default:1,min:.65,max:1.40,spawn:[.9,1.1]},
  patternDensity:{default:1,min:.55,max:1.50,spawn:[.9,1.1]},
});
const geneClamp=(n,m)=>Math.max(m.min,Math.min(m.max,n));
export function morphologyFor(horse){
  return Object.fromEntries(Object.entries(MORPH_SCHEMA).map(([key,g])=>{
    const n=horse?.morphology?.[key];
    return [key,Number.isFinite(n)?geneClamp(n,g):g.default];
  }));
}
export function rollMorphology(rng=Math.random){
  return Object.fromEntries(Object.entries(MORPH_SCHEMA).map(([key,g])=>[key,Math.round((g.spawn[0]+rng()*(g.spawn[1]-g.spawn[0]))*1000)/1000]));
}
export function inheritMorphology(a,b,rng=Math.random){
  const am=morphologyFor(a),bm=morphologyFor(b);
  return Object.fromEntries(Object.entries(MORPH_SCHEMA).map(([key,g])=>{
    const lo=Math.min(am[key],bm[key]),hi=Math.max(am[key],bm[key]);
    return [key,Math.round(geneClamp(lo+rng()*(hi-lo)+(rng()-.5)*.04,g)*1000)/1000];
  }));
}
export function normalizedHorseAppearance(horse){
  const a=appearanceFor(horse),appearance={body:a.body,dualHorns:a.dualHorns};
  for(const slot of TRAIT_SLOTS)appearance[slot]=a[slot]??null;
  if(Number.isInteger(horse.appearance?.patternSeed))appearance.patternSeed=horse.appearance.patternSeed>>>0;
  else{let h=2166136261;for(const c of String(horse.id||horse.breed||'stable'))h=Math.imul(h^c.charCodeAt(0),16777619);appearance.patternSeed=h>>>0;}
  return {...horse,breed:horse.breed||'Haflinger',modelId:wholeModelFor(horse),appearance,morphology:morphologyFor(horse),anatomy:anatomyFor(horse)};
}

// Breed anatomy lives in a common physical space separate from the small
// within-species morphology genes. Every value is a bounded dimension ratio.
// A cross inherits mid-parent dimensions while still using an authored family
// silhouette and independently inherited coat, ears, mane, horns, and wings.
const ANATOMY_KEYS=['bodyLength','bodyWidth','neckLength','legLength','headSize','muzzleLength'];
export const ANATOMY_SCHEMA=Object.freeze({
 bodyLength:{default:1,min:.65,max:1.45},bodyWidth:{default:1,min:.6,max:1.55},
 neckLength:{default:1,min:.55,max:2.05},legLength:{default:1,min:.55,max:1.55},
 headSize:{default:1,min:.65,max:1.45},muzzleLength:{default:1,min:.60,max:1.50},
});
const F=(...v)=>Object.fromEntries(ANATOMY_KEYS.map((k,i)=>[k,v[i]]));
export const FAMILY_ANATOMY=Object.freeze({
 'standard-equine':F(1,1,1,1,1,1),
 'stocky-equine':F(1.10,1.28,.98,1.01,1.06,1.04),
 'miniature-pony':F(.87,.99,.84,.76,1.09,.86),
 'refined-equine':F(.95,.91,1.16,1.12,.92,.90),
 'slender-hoofed':F(.87,.73,1.05,1.11,.81,.81),
 'heavy-hoofed':F(1.08,1.17,.99,1.18,1.23,1.31),
 'camelid':F(.90,.82,1.63,1.14,.80,.84),
 'large-camel':F(1.13,1.07,1.78,1.28,.89,1.18),
 'okapi':F(1.02,.85,1.33,1.23,.90,.95)
});
// Individually authored reference proportions: no breed needs a distinct
// gameplay ID or separate trait enumeration just to have a different build.
const BREED_ANATOMY={
 Arabian:F(.94,.91,1.17,1.11,.91,.88),Clydesdale:F(1.11,1.30,.99,1.03,1.08,1.06),
 Haflinger:F(.96,1.13,.91,.88,1.03,.95),Shetland:F(.80,1.11,.73,.60,1.15,.80),
 Przewalski:F(.91,1.16,.84,.88,1.08,.98),Friesian:F(1.06,1.19,1.16,1.08,1.04,1),
 'Norwegian Fjord':F(.94,1.12,.92,.87,1.01,.96),'Akhal-Teke':F(.99,.72,1.19,1.26,.86,.95),
 Appaloosa:F(1.01,1.03,.97,.99,1,1),'Quarter Horse':F(1.04,1.11,.93,1,1.02,.99),
 Thoroughbred:F(1,.87,1.10,1.23,.94,1.02),Shire:F(1.14,1.33,1.01,1.09,1.12,1.06),
 Mustang:F(1.02,1.05,.93,.98,.99,.99),Andalusian:F(1.01,1.09,1.13,1.01,1.03,.89),
 Icelandic:F(.87,1.02,.83,.76,1.08,.85),'Gypsy Vanner':F(1,1.25,.98,.92,1.1,.92),
 Marwari:F(.99,.93,1.09,1.13,.96,.94),'Paint Horse':F(1.04,1.08,.95,1.0,1,1),
 'Plains Zebra':F(.97,.93,.90,1.0,1,1.06),"Grevy's Zebra":F(.96,.88,1.06,1.19,1,1.12),
 Donkey:F(.87,.86,.83,.83,1.10,1.18),Mule:F(.98,.94,.91,1.04,1.05,1.15),
 'White-tailed Deer':F(.87,.73,1.04,1.11,.81,.81),Moose:F(1.08,1.18,1.0,1.18,1.23,1.31),
 Elk:F(1.03,1.00,1.11,1.20,.96,1.01),Reindeer:F(.91,.91,.94,.92,1.03,1.00),
 'Fallow Deer':F(.84,.72,1.01,1.03,.8,.80),'Sika Deer':F(.83,.75,.99,1.0,.83,.85),
 Muntjac:F(.70,.82,.77,.69,.96,.86),Pronghorn:F(.85,.71,1.07,1.11,.82,.81),
 Kudu:F(.94,.79,1.18,1.27,.88,.91),Oryx:F(.99,.9,1.03,1.12,.94,.96),
 Gazelle:F(.78,.62,.96,1.06,.78,.72),Saiga:F(.82,.78,.88,.92,1.06,1.27),
 Blackbuck:F(.85,.70,1.0,1.08,.81,.82),Impala:F(.87,.72,1.09,1.17,.81,.84),
 Wildebeest:F(1.08,1.10,.86,1.11,1.14,1.24),Eland:F(1.11,1.18,1.01,1.10,1.04,1.02),
 Alpaca:F(.82,1.03,1.36,.91,.91,.73),Llama:F(.90,.82,1.63,1.14,.80,.84),
 'Bactrian Camel':F(1.13,1.07,1.78,1.28,.89,1.18),
 'Dromedary Camel':F(1.08,.88,1.89,1.43,.86,1.11),
 Vicuna:F(.79,.67,1.40,1.12,.73,.76),Okapi:F(1.02,.85,1.33,1.23,.90,.95)
};
export function breedAnatomy(breed){return BREED_ANATOMY[breed]||FAMILY_ANATOMY[getDefaultProfile(breed).body]||FAMILY_ANATOMY['standard-equine'];}
export function anatomyFor(horse){
 const a=breedAnatomy(horse?.breed),b=horse?.carriedBreed&&PROFILES[horse.carriedBreed]?breedAnatomy(horse.carriedBreed):a;
 return Object.fromEntries(ANATOMY_KEYS.map(k=>{
 const g=ANATOMY_SCHEMA[k],v=horse?.anatomy?.[k];
 return [k,Number.isFinite(v)?geneClamp(v,g):Number(((a[k]+b[k])/2).toFixed(3))];
 }));
}
export function inheritAnatomy(a,b,rng=Math.random){
 const x=anatomyFor(a),y=anatomyFor(b);
 return Object.fromEntries(ANATOMY_KEYS.map(k=>{
  const g=ANATOMY_SCHEMA[k],t=.35+rng()*.30,mean=x[k]*t+y[k]*(1-t);
  return [k,Number(geneClamp(mean+(rng()-.5)*.025,g).toFixed(3))];
 }));
}
export function renderMorphologyFor(horse,bodyFamily){
 const m=morphologyFor(horse),anatomy=anatomyFor(horse),reference=FAMILY_ANATOMY[bodyFamily]||FAMILY_ANATOMY['standard-equine'];
 // Limited but visible deformations keep a single frame's joints from
 // crossing; e.g. inheritance can lengthen a horse neck toward a camel's.
 for(const k of ANATOMY_KEYS)m[k]=Math.max(.62,Math.min(k==='neckLength'?1.58:1.43,m[k]*anatomy[k]/reference[k]));
 return m;
}
