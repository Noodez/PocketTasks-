// Percent units: 0.0001 means 0.0001%, not a probability of 0.0001.
import {BODY_NAMES, TRAIT_OPTIONS, MORPH_SCHEMA, ANATOMY_SCHEMA, geneticAppearanceFor, morphologyFor, anatomyFor, heightFor, getDefaultProfile, traitOptionsForBreed} from './wildblood-profiles.js?v=02210';
import {createCoat, NATURAL_COATS} from './coats.js?v=02210';

export const MUTATION_RATE_SCHEMA=Object.freeze({min:0.0001,max:0.05,default:0.005,unit:'percent'});
export const POTENTIAL_GENES=['speed','endurance','acceleration','power','form','swim'];
export const MUTATION_LOCI=Object.freeze([
  ...Object.keys(MORPH_SCHEMA).map(k=>'morphology.'+k),
  ...Object.keys(ANATOMY_SCHEMA).map(k=>'anatomy.'+k),
  'appearance.body',...Object.keys(TRAIT_OPTIONS).map(k=>'appearance.'+k),
  ...POTENTIAL_GENES.map(k=>'potential.'+k),'temperament','coat','magic.horn','magic.wings'
]);
const {min,max,default:defaultRate}=MUTATION_RATE_SCHEMA;
const bound=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=(n,d=6)=>Number(n.toFixed(d));
const between=(a,b,rng)=>a+(b-a)*rng();
const pick=(options,rng)=>options[Math.min(options.length-1,Math.floor(rng()*options.length))];
export function mutationRatesFor(horse){
  return Object.fromEntries(MUTATION_LOCI.map(k=>{
    const n=horse?.mutationRates?.[k];
    return [k,Number.isFinite(n)?round(bound(n,min,max)):defaultRate];
  }));
}
export function rollMutationRates(rng=Math.random){
  // Log-uniform founders: rare mutation rates are much more common than high ones.
  return Object.fromEntries(MUTATION_LOCI.map(k=>[k,round(bound(Math.exp(between(Math.log(min),Math.log(max),rng)),min,max))]));
}
export function inheritMutationRates(a,b,rng=Math.random){
  const x=mutationRatesFor(a),y=mutationRatesFor(b);
  return Object.fromEntries(MUTATION_LOCI.map(k=>[k,round(bound(Math.exp(between(Math.log(x[k]),Math.log(y[k]),rng)),Math.min(x[k],y[k]),Math.max(x[k],y[k])))]));
}
function eligibleLoci(horse){
  const appearance=geneticAppearanceFor(horse);
  return MUTATION_LOCI.filter(g=>{
    if(g==='appearance.body')return false;
    if(!g.startsWith('appearance.'))return true;
    const key=g.split('.')[1],before=appearance[key]??null;
    return [null,...traitOptionsForBreed(horse.breed,key)].some(v=>v!==before);
  });
}
export function anyMutationChance(horse){
  const rates=mutationRatesFor(horse);
  return 100*(1-eligibleLoci(horse).reduce((product,locus)=>product*(1-rates[locus]/100),1));
}
export const hasMagicHorn=type=>type==='Unicorn'||type==='Alicorn';
export const hasMagicWings=type=>type==='Pegasus'||type==='Alicorn';
export const magicType=(horn,wings)=>horn?(wings?'Alicorn':'Unicorn'):(wings?'Pegasus':'Pony');
export const mutationChanceLabel=p=>Number(p.toFixed(6))+'%';
const validScalar=v=>v===null||typeof v==='string'||Number.isFinite(v);
export function normalizeMutationData(horse){
  const mutations=Array.isArray(horse.mutations)?horse.mutations.filter(e=>
    e&&MUTATION_LOCI.includes(e.gene)&&validScalar(e.before)&&validScalar(e.after)&&e.before!==e.after
    &&Number.isFinite(e.chancePercent)&&e.chancePercent>=min&&e.chancePercent<=max
  ).slice(0,MUTATION_LOCI.length).map(e=>({gene:e.gene,before:e.before,after:e.after,chancePercent:e.chancePercent,simulated:e.simulated===true})):[];
  return {...horse,mutationRates:mutationRatesFor(horse),mutations};
}

function shift(value,lo,hi,delta,rng,digits=0){
  const n=bound(value,lo,hi);
  const sign=rng()<.5?-1:1;
  let next=round(bound(n+sign*delta,lo,hi),digits);
  if(next===n)next=round(bound(n-sign*delta,lo,hi),digits);
  return next;
}
function mutateLocus(foal,gene,rng){
  const [group,key]=gene.split('.');
  if(group==='magic'){
    const horn=hasMagicHorn(foal.type),wings=hasMagicWings(foal.type);
    const before=key==='horn'?horn:wings;
    foal.type=magicType(key==='horn'?!horn:horn,key==='wings'?!wings:wings);
    return {before:before?'Present':'Absent',after:before?'Absent':'Present'};
  }
  if(group==='anatomy'){
    const g=ANATOMY_SCHEMA[key],before=foal.anatomy[key];
    const after=shift(before,g.min,g.max,(g.max-g.min)*between(.05,.15,rng),rng,3);
    foal.anatomy[key]=after;return {before,after};
  }
  if(group==='morphology'){
    const g=MORPH_SCHEMA[key],before=foal.morphology[key];
    const after=shift(before,g.min,g.max,(g.max-g.min)*between(.10,.25,rng),rng,3);
    foal.morphology[key]=after;if(key==='height')foal.heightCm=Math.max(45,Math.min(250,heightFor(foal)*after/before));return {before,after};
  }
  if(group==='appearance'){
    const before=foal.appearance[key]??null;
    const options=key==='body'?[getDefaultProfile(foal.breed).body]:[null,...traitOptionsForBreed(foal.breed,key)];
    if(!options.some(x=>x!==before))return {before,after:before};
    const after=pick(options.filter(x=>x!==before),rng);
    foal.appearance[key]=after;return {before,after};
  }
  if(group==='potential'){
    const before=foal.potential[key];
    const after=shift(before,1,120,3+Math.floor(rng()*6),rng);
    foal.potential[key]=after;return {before,after};
  }
  if(gene==='temperament'){
    const before=foal.temperament;
    const after=shift(before,0,100,5+Math.floor(rng()*11),rng);
    foal.temperament=after;return {before,after};
  }
  if(gene==='coat'){
    const before=foal.coat,after=pick(NATURAL_COATS.filter(x=>x!==before),rng);
    Object.assign(foal,createCoat(after,rng),{coatMix:null});return {before,after};
  }
}
// Run after ordinary inheritance. Each locus rolls independently once per birth.
// For testing only, force one event with no natural rolls; never used in stable breeding.
export function applyMutations(foal,rng=Math.random,{simulate=false}={}){
  const rates=mutationRatesFor(foal);
  foal.morphology=morphologyFor(foal);
  foal.anatomy=anatomyFor(foal);
  foal.appearance={...foal.appearance,...geneticAppearanceFor(foal)};
  // The parental anatomy cannot mutate into a different template. Only
  // meaningful compatible mutations are eligible; retain stored historical rates.
  const eligible=eligibleLoci(foal);
  const candidates=simulate?[pick(eligible,rng)]:eligible.filter(g=>rng()<rates[g]/100);
  foal.mutations=candidates.map(gene=>({
    gene,...mutateLocus(foal,gene,rng),chancePercent:rates[gene],simulated:simulate
  }));
  return normalizeMutationData(foal);
}
