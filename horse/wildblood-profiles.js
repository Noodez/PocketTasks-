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
  "Bactrian Camel":camelid({body:'large-camel',hump:'double-hump',ruff:'neck-ruff'}),
  "Dromedary Camel":camelid({body:'large-camel',hump:'single-hump'}),
  Vicuna:camelid(),
  Okapi:{body:'okapi',head:'okapi-ossicones',ears:'deer-ears',mane:'upright-mane',tail:'zebra-tail',pattern:'okapi'},
};
export const BREED_NAMES = Object.keys(PROFILES);
// Presentation and encounters are classified without changing persisted breed IDs.
export const BREED_GROUPS = Object.freeze([
  {label:'Domestic horses', breeds:['Arabian','Clydesdale','Haflinger','Shetland','Friesian','Norwegian Fjord','Akhal-Teke','Appaloosa','Quarter Horse','Thoroughbred','Shire','Andalusian','Icelandic','Gypsy Vanner','Marwari','Paint Horse']},
  {label:'Wild-caught equines', breeds:['Mustang','Przewalski','Plains Zebra',"Grevy's Zebra",'Donkey','Mule']},
  {label:'Deer', breeds:BREED_NAMES.slice(22,29)},
  {label:'Antelope & pronghorn', breeds:BREED_NAMES.slice(29,38)},
  {label:'Camelids & okapi', breeds:BREED_NAMES.slice(38)}
]);
export const DOMESTIC_EQUINES=BREED_GROUPS[0].breeds;
export const WILD_BREEDS=BREED_NAMES.filter(id=>!DOMESTIC_EQUINES.includes(id));
const displayNames={
  Shetland:'Shetland Pony',Przewalski:"Przewalski’s Horse",'Quarter Horse':'American Quarter Horse',
  'Paint Horse':'American Paint Horse',Icelandic:'Icelandic Horse',Vicuna:'Vicuña',"Grevy's Zebra":"Grévy’s Zebra",
};
export const profileName = id => displayNames[id] || id || 'Haflinger';
export const BODY_NAMES=['standard-equine','stocky-equine','slender-hoofed','heavy-hoofed','camelid','miniature-pony','refined-equine','large-camel','okapi'];
export const TRAIT_OPTIONS={
  head:['whitetail-antlers','moose-antlers','elk-antlers','reindeer-antlers','fallow-antlers','sika-antlers','muntjac-antlers','oryx-horns','kudu-horns','pronghorn-horns','blackbuck-horns','gazelle-horns','saiga-horns','wildebeest-horns','okapi-ossicones'],
  ears:['horse-ears','donkey-ears','deer-ears','camelid-ears','marwari-ears'],
  mane:['short-mane','long-mane','upright-mane','curly-mane'],
  tail:['horse-tail','zebra-tail','deer-tail','llama-tail'],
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
  return {...horse,breed:horse.breed||'Haflinger',appearance,morphology:morphologyFor(horse)};
}
