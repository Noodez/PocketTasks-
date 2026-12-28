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
assert.equal(p.stageEnd,36*M.HOUR);M.feed(d,p,13*M.HOUR);assert.equal(p.stageEnd,35*M.HOUR);assert.throws(()=>M.feed(d,p,13*M.HOUR+1));
M.advance(d,35*M.HOUR);assert.equal(p.stage,'juvenile');M.advance(d,59*M.HOUR);assert.equal(p.stage,'adolescent');M.advance(d,107*M.HOUR);assert.equal(p.stage,'adult');
const save=freshCreatureSave();save.critters=d;const restored=loadCreatureSave(JSON.parse(JSON.stringify(save)));assert.equal(restored.critters.pets.length,3);assert.equal(restored.critters.eggs.length,11);assert.throws(()=>loadCreatureSave({version:5,horses:[]}));
for(let i=1;i<=31;i++){let t=M.TRAITS.filter((_,n)=>i&(1<<n));const q={...a,traits:t};assert(Object.values(M.stats(q)).every(Number.isFinite));}
console.log('PASS 10k inheritance trials, hatchery capacity, incubation, feeding cooldown, offline growth, 31 stat combinations, save roundtrip.');console.log(counts);

assert.equal(M.MARKINGS.length,26);
for(const t of M.TRAITS)for(let i=0;i<300;i++){
 const f=M.founder(t),h=M.childOf(f,M.founder(t),Math.random,{mutate:false});
 const delta=Math.abs(((f.hue-M.TYPES[t].hue+540)%360)-180);
 assert(delta<=22.0001);assert(M.MARKINGS.includes(h.marking));assert(h.saturation>=.30&&h.saturation<=.83);assert(h.shade>=-.20&&h.shade<=.22);
}
const legacy=structuredClone(a);delete legacy.shade;delete legacy.saturation;legacy.marking='socks';const migrated=M.normalizeData({pets:[legacy]});assert.equal(migrated.pets[0].shade,0);assert.equal(migrated.pets[0].saturation,.52);assert.equal(migrated.pets[0].marking,'socks');console.log('PASS 1,500 coat inheritance trials and legacy color defaults.');
