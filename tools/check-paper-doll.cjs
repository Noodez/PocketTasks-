const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
const rng=(()=>{let s=98124;return()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;})();
function components(c){
 const {width:w,height:h}=c,d=c.getContext('2d').getImageData(0,0,w,h).data,q=new Int32Array(w*h),seen=new Uint8Array(w*h),sizes=[];
 for(let k=0;k<seen.length;k++){
  if(seen[k]||d[k*4+3]<120)continue;let a=0,b=0;q[b++]=k;seen[k]=1;
  while(a<b){const p=q[a++],x=p%w,y=p/w|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const nx=x+dx,ny=y+dy,j=ny*w+nx;if(nx>=0&&nx<w&&ny>=0&&ny<h&&!seen[j]&&d[j*4+3]>=120){q[b++]=j;seen[j]=1;}
  }}sizes.push(b);
 }
 return sizes.sort((a,b)=>b-a);
}
(async()=>{
 const p=await import('../horse/wildblood-profiles.js'),m=await import('../horse/model.js'),mu=await import('../horse/mutations.js'),art=await import('../horse/wildblood-renderer.js'),motion=await import('../horse/motion.js'),coats=await import('../horse/coats.js');
 const groups=new Set(m.BREEDS.map(p.breedingGroup));assert.deepEqual([...groups],['Equine','Cervid','Camelid']);assert.equal(m.BREEDS.length,34);
 const parents=m.BREEDS.map(b=>m.newHorse('Pony',undefined,rng,b));
 let compatible=0,blocked=0;
 for(const a of parents)for(const b of parents){
  const child=m.breed({...a,id:'a',sex:'Mare'},{...b,id:'b',sex:'Stallion'},rng);
  if(p.breedingGroup(a.breed)!==p.breedingGroup(b.breed)){assert.equal(child,null);blocked++;continue;}
  compatible++;assert(child);assert([a.breed,b.breed].includes(child.breed));assert.equal(child.breed,child.anatomyBreed);
  assert.equal(p.appearanceFor(child).body,p.getDefaultProfile(child.breed).body);
  assert.equal(p.breedingGroup(child.breed),p.breedingGroup(a.breed));
  assert(Math.abs(Object.values(child.lineage).reduce((n,v)=>n+v,0)-1)<1e-9);
  assert(Math.abs(child.heightCm-(a.heightCm+b.heightCm)/2)<=5);
  const anatomy=child.breed===a.breed?a.anatomy:b.anatomy;
  assert.deepEqual(child.anatomy,anatomy);
 }
 // Legacy animals are retained with exact IDs, progress and raw genetics, but
 // excluded from catches and new pairings.
 const old=m.freshState();Object.assign(old.horses[0],{breed:'Okapi',carriedBreed:'Pronghorn',appearance:{body:'okapi',ears:'donkey-ears',mane:'curly-mane'},anatomy:{bodyLength:1.31},xp:237});delete old.horses[0].heightCm;delete old.horses[0].lineage;delete old.horses[0].anatomyBreed;
 const restored=m.loadState(old),legacy=restored.horses[0];assert.equal(legacy.id,old.horses[0].id);assert.equal(legacy.xp,237);assert.equal(legacy.breed,'Okapi');assert.equal(legacy.carriedBreed,'Pronghorn');assert.equal(legacy.appearance.ears,'donkey-ears');assert.equal(legacy.anatomy.bodyLength,1.31);assert.equal(p.appearanceFor(legacy).ears,'deer-ears');assert.equal(m.breed({...legacy,sex:'Mare'},{...parents[0],sex:'Stallion'}),null);
 for(let i=0;i<100;i++)for(const place of Object.keys(m.LOCATIONS))for(const h of m.visitLocation(place,rng))assert(m.BREEDS.includes(h.breed));
 const root=path.resolve(__dirname,'../horse/wildblood'),manifest=require(root+'/anatomy-atlas.json'),traits=await loadImage(root+'/'+manifest.traits.file),atlases=new Map();
 const getAtlas=async h=>{const f=p.appearanceFor(h).body;if(!atlases.has(f))atlases.set(f,{manifest,traits,bodies:await loadImage(root+'/'+manifest.bodies.files[f]),partCache:new Map()});return atlases.get(f);};
 const compose=async(h,opts)=>{const palette=coats.coatPalette(h.coat);return art.composeWildblood(await getAtlas(h),h,h.shade||palette.body,h.coatMix?.points||palette.points,opts)};
 const outdir=process.env.PAPER_DOLL_QA_DIR||'/tmp/paper-doll-qa';fs.mkdirSync(outdir,{recursive:true});
 const overview=createCanvas(1200,Math.ceil(parents.length/5)*190),ctx=overview.getContext('2d');ctx.fillStyle='#f5f5e9';ctx.fillRect(0,0,overview.width,overview.height);ctx.font='14px sans-serif';ctx.textAlign='center';
 let rejects=[],detached=[];
 for(const [i,h] of parents.entries()){
  const diagnostics={frames:{}},out=await compose(h,{previewOnly:true,diagnostics});const cc=components(out);
  if(cc[1]>25)detached.push([h.breed,'stand',cc.slice(0,3)]);
  if(diagnostics.frames.stand.rejected.length)rejects.push([h.breed,'stand',diagnostics.frames.stand.rejected]);
  assert(cc[0]>500,h.breed);
  const x=i%5*240,y=(i/5|0)*190;ctx.drawImage(out,x+3,y,234,165);ctx.fillStyle='#25332b';ctx.fillText(h.breed+' · '+Math.round(h.heightCm)+' cm',x+120,y+177);
 }
 fs.writeFileSync(outdir+'/founders.png',overview.toBuffer('image/png'));
 const pair=(x,y)=>m.breed({...parents.find(h=>h.breed===x),sex:'Mare'},{...parents.find(h=>h.breed===y),sex:'Stallion'},rng);
 const hybrids=[pair('Clydesdale','Plains Zebra'),pair('Moose','White-tailed Deer'),pair('Bactrian Camel','Llama')];
 const cases=[...['Arabian','White-tailed Deer','Bactrian Camel'].map(b=>parents.find(h=>h.breed===b)),...hybrids];
 const preview=createCanvas(384*4,320*cases.length),pc=preview.getContext('2d');
 pc.fillStyle='#f5f5e9';pc.fillRect(0,0,preview.width,preview.height);pc.font='18px sans-serif';pc.fillStyle='#24372b';
 for(const [i,h] of cases.entries()){
  const diagnostics={frames:{}},out=await compose(h,{diagnostics});const name=h.breed+(h.carriedBreed?' x '+h.carriedBreed:'');
  fs.writeFileSync(outdir+'/case-'+i+'.png',out.toBuffer('image/png'));
  for(const [id,[x,y]] of Object.entries(motion.POSE_CELLS)){
   const cell=createCanvas(384,320);cell.getContext('2d').drawImage(out,x*384,y*320,384,320,0,0,384,320);const cc=components(cell);assert(cc[0]>500);
   if(cc[1]>25)detached.push([name,id,cc.slice(0,3)]);
   if(diagnostics.frames[id].rejected.length)rejects.push([name,id,diagnostics.frames[id].rejected]);
  }
  for(const [j,id] of ['stand','walk','run','runB'].entries()){
   const [x,y]=motion.POSE_CELLS[id];pc.drawImage(out,x*384,y*320,384,320,j*384,i*320,384,320);pc.fillText(name+' / '+id,j*384+10,i*320+24);
  }
 }
 fs.writeFileSync(outdir+'/movement.png',preview.toBuffer('image/png'));
 const h=parents.find(h=>h.breed==='Arabian'),a={frames:{}},b={frames:{}};
 await compose({...h,heightCm:100},{previewOnly:true,diagnostics:a});await compose({...h,heightCm:150},{previewOnly:true,diagnostics:b});
 assert(Math.abs(b.fit/a.fit-1.5)<.015,'Uniform height scaling');
 fs.writeFileSync(outdir+'/report.json',JSON.stringify({compatible,blocked,rejects,detached},null,2));
 console.log(JSON.stringify({compatible,blocked,founders:parents.length,animatedCases:cases.length,rejected:rejects.length,detached:detached.length,outdir}));
 assert.equal(detached.length,0,'Detached components; see report');
})().catch(e=>{console.error(e);process.exit(1)});
