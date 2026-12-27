const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
global.document={createElement:()=>createCanvas(1,1)};
(async()=>{
 const p=await import('../horse/wildblood-profiles.js'),m=await import('../horse/model.js'),mu=await import('../horse/mutations.js'),art=await import('../horse/whole-model-renderer.js'),motion=await import('../horse/motion.js'),coats=await import('../horse/coats.js');
 const rng=(()=>{let s=7358;return()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296})();
 assert.equal(p.SPAWN_BREEDS.length,13);assert.equal(m.BREEDS.length,44);
 const parents=m.BREEDS.map(b=>m.newHorse('Pony',undefined,rng,b));
 const legacy=m.freshState();legacy.horses=[...parents];legacy.coins=173;legacy.treats=28;
 for(const h of legacy.horses){delete h.modelId;delete h.morphology;delete h.mutationRates;}
 const saved=m.loadState(JSON.parse(JSON.stringify(legacy)));
 assert.equal(saved.coins,173);assert.equal(saved.treats,28);assert.deepEqual(saved.horses.map(h=>h.breed),parents.map(h=>h.breed));assert(saved.horses.every(h=>Object.hasOwn(p.MODEL_BREEDS,h.modelId)));
 let crossed=0,mutationCount=0;
 for(let i=0;i<1500;i++){
  const a={...parents[i%44],sex:'Mare'},b={...parents[(i*17+3)%44],sex:'Stallion'};if(a.id===b.id)continue;
  const h=m.breed(a,b,rng),body=[a,b].find(x=>x.id===h.bodyDonor),color=[a,b].find(x=>x.id===h.coatDonor);
  assert.equal(h.modelId,p.wholeModelFor(body));assert.equal(h.breed,body.breed);
  for(const k of ['body','ears','mane','tail','hump','feathering','ruff','beard'])assert.equal(p.appearanceFor(h)[k]??null,p.appearanceFor(body)[k]??null);
  if(!h.mutations.some(x=>x.gene==='coat')){assert.equal(h.coat,color.coat);assert.deepEqual(h.shade,color.shade);assert.deepEqual(h.coatMix??null,color.coatMix??null);}
  if(!h.mutations.some(x=>x.gene==='appearance.pattern'))assert.equal(h.appearance.pattern,color.appearance.pattern);
  assert(h.mutations.every(x=>mu.ACTIVE_MUTATION_LOCI.includes(x.gene)));
  if(h.type!=='Pony')assert(h.mutations.some(x=>x.gene.startsWith('magic.')));
  if(h.modelId!==p.wholeModelFor(color))crossed++;
  mutationCount+=h.mutations.length;
 }
 for(const loc of Object.keys(m.LOCATIONS))for(let i=0;i<50;i++)for(const h of m.visitLocation(loc,rng))assert((loc==='Paddock'?p.DOMESTIC_EQUINES:p.WILD_BREEDS).includes(h.breed));
 for(const pose of ['idle','walk','run','strokeA'])assert(new Set(Array.from({length:75},(_,i)=>motion.frameForMotion(pose,i*100))).size>1);
 assert.equal(new Set(motion.MOTIONS.run.frames).size,4);
 const root=path.resolve(__dirname,'../horse/wildblood'),manifest=require(root+'/whole-model-atlas.json'),traits=await loadImage(root+'/'+manifest.traits.file);
 let rendered=0;
 for(const [id,breed] of Object.entries(p.MODEL_BREEDS)){
  const body=await loadImage(root+'/'+manifest.models.files[id]),h=m.newHorse('Alicorn',undefined,rng,breed),diag={frames:{}},atlas={manifest,traits,body,partCache:new Map()};
  const palette=coats.coatPalette(h.coat),c=art.composeWholeModel(atlas,h,h.shade,palette.points,{diagnostics:diag});
  assert.equal(c.width,1536);assert.equal(c.height,1280);assert.equal(Object.keys(diag.frames).length,16);
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  for(let i=0;i<16;i++){let n=0;for(let y=Math.floor(i/4)*320;y<(Math.floor(i/4)+1)*320;y++)for(let x=i%4*384;x<(i%4+1)*384;x++)if(d[(y*c.width+x)*4+3]>110)n++;assert(n>1000,id+' frame '+i+' empty');}
  rendered++;
 }
 console.log({models:p.SPAWN_BREEDS.length,legacyBreeds:m.BREEDS.length,hybridTests:1500,distinctBodyColorCrosses:crossed,mutationCount,renderedAtlases:rendered,renderedFrames:rendered*16,locations:'verified',motion:'verified'});
})().catch(e=>{console.error(e);process.exit(1)})
