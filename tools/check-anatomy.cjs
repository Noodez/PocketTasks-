const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
function components(c){
 const {width:w,height:h}=c,d=c.getContext('2d').getImageData(0,0,w,h).data,q=new Int32Array(w*h),seen=new Uint8Array(w*h),sizes=[];
 for(let k=0;k<w*h;k++){
  if(seen[k]||d[4*k+3]<100)continue;let a=0,b=0;q[b++]=k;seen[k]=1;
  while(a<b){const p=q[a++],x=p%w,y=p/w|0;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
     const X=x+dx,Y=y+dy,j=Y*w+X;if(X>=0&&X<w&&Y>=0&&Y<h&&!seen[j]&&d[j*4+3]>=100){seen[j]=1;q[b++]=j;}
    }
  }sizes.push(b);
 }return sizes.sort((a,b)=>b-a);
}
(async()=>{
 const p=await import('../horse/wildblood-profiles.js'),m=await import('../horse/model.js'),mu=await import('../horse/mutations.js'),art=await import('../horse/wildblood-renderer.js'),motion=await import('../horse/motion.js');
 assert.equal(m.BREEDS.length,44);assert.equal(p.DOMESTIC_EQUINES.length,16);
 const rng=(()=>{let s=3456;return()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;})();
 const parents=m.BREEDS.map(b=>m.newHorse('Pony',undefined,rng,b));
 for(const h of parents){
  assert.equal(Object.keys(h.anatomy).length,6);
  assert.equal(Object.keys(h.mutationRates).length,mu.MUTATION_LOCI.length);
  for(const [k,v] of Object.entries(h.anatomy)){const s=p.ANATOMY_SCHEMA[k];assert(v>=s.min&&v<=s.max);}
 }
 // Validate legacy defaults and per-gene mutation rates from old saves.
 const legacy={breed:'Arabian',type:'Pony',id:'legacy'};const normalized=p.normalizedHorseAppearance(legacy);
 assert.equal(Object.keys(normalized.anatomy).length,6);
 assert.equal(p.appearanceFor(normalized).body,'refined-equine');
 const ancient=p.normalizedHorseAppearance({breed:'Bactrian Camel',type:'Pony',appearance:{ears:'camelid-ears',tail:'llama-tail'}});assert.equal(ancient.appearance.ears,'camel-ears');
 let magic=0,reported=0;
 const hybrids=[];
 for(let i=0;i<1200;i++){
  const a={...parents[i%parents.length],sex:'Mare'},b={...parents[(i*17+3)%parents.length],sex:'Stallion'},h=m.breed(a,b,rng);
  if(h.type!=='Pony'){magic++;assert(h.mutations.some(e=>e.gene.startsWith('magic.')));}
  if(h.mutations.length)reported++;
  for(const [k,v] of Object.entries(h.anatomy)){const s=p.ANATOMY_SCHEMA[k];assert(v>=s.min&&v<=s.max);}
  if(i<22)hybrids.push(h);
 }
 for(const locus of mu.MUTATION_LOCI){
  const h=JSON.parse(JSON.stringify(hybrids[0]));const ix=mu.MUTATION_LOCI.indexOf(locus);
  const test=mu.applyMutations(h,()=>((ix+.5)/mu.MUTATION_LOCI.length),{simulate:true});
  assert(test.mutations.length===1,'mutation '+locus);assert.equal(test.mutations[0].gene,locus);
 }
 for(const id of ['walk','run','stride','jump','strokeA'])assert(new Set(Array.from({length:25},(_,i)=>motion.frameForMotion(id,i*100))).size>1);
 const root=path.resolve(__dirname,'../horse/wildblood'),manifest=require(root+'/anatomy-atlas.json'),traits=await loadImage(root+'/'+manifest.traits.file),atlasByFamily=new Map();
 const preview=createCanvas(1100,Math.ceil(parents.length/5)*183),pc=preview.getContext('2d');pc.fillStyle='#f2f5e9';pc.fillRect(0,0,preview.width,preview.height);pc.font='13px sans-serif';pc.textAlign='center';
 let issues=[];
 for(const [i,h] of [...parents,...hybrids].entries()){
  h.foal=false;
  const family=p.appearanceFor(h).body;
  if(!atlasByFamily.has(family))atlasByFamily.set(family,{manifest,traits,bodies:await loadImage(root+'/'+manifest.bodies.files[family]),partCache:new Map()});
  const atlas=atlasByFamily.get(family),palette=(await import('../horse/coats.js')).coatPalette(h.coat),out=art.composeWildblood(atlas,h,h.shade||palette.body,h.coatMix?.points||palette.points,{previewOnly:true});
  const sizes=components(out);assert(sizes[0]>2000);
  if(sizes[1]>28)issues.push({breed:h.breed,carriedBreed:h.carriedBreed,appearance:p.appearanceFor(h),sizes:sizes.slice(0,4)});
  if(i<parents.length){const x=i%5*220,y=Math.floor(i/5)*183;pc.drawImage(out,x+22,y,176,147);pc.fillStyle='#21362c';pc.fillText(h.breed,x+110,y+164);}
 }
 fs.writeFileSync('/tmp/anatomy-all-breeds.png',preview.toBuffer('image/png'));
 console.log('All 44 breed founders, 1200 genetic crosses, forced mutation at every locus, 66 rendered creatures. Magic:',magic,'mutation reports:',reported,'Detached components:',JSON.stringify(issues));
 if(issues.length)process.exitCode=2;
})().catch(e=>{console.error(e);process.exit(1)});
