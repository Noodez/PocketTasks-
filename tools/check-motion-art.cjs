const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{createCanvas,loadImage}=require('@napi-rs/canvas'),crypto=require('crypto');
globalThis.document={createElement:()=>createCanvas(1,1)};
(async()=>{
 const p=await import('../horse/wildblood-profiles.js'),r=await import('../horse/wildblood-renderer.js'),motion=await import('../horse/motion.js');
 const root=path.resolve(__dirname,'../horse/wildblood'),manifest=require(root+'/anatomy-atlas.json'),traits=await loadImage(root+'/'+manifest.traits.file);
 const horses=[
  {breed:'Icelandic',carriedBreed:'Arabian',coat:'Dapple Gray',type:'Pony',appearance:{ears:'horse-ears'}},
  {breed:'Bactrian Camel',type:'Pony'}, {breed:'Clydesdale',type:'Alicorn'},
  {breed:'Llama',type:'Pegasus'},{breed:"Grevy's Zebra",carriedBreed:'Clydesdale',type:'Pony',appearance:{pattern:'grevy'}},
  {breed:'Moose',type:'Pony'},
 ];
 for(const h of horses){
  const family=p.appearanceFor(h).body,atlas={manifest,traits,bodies:await loadImage(root+'/'+manifest.bodies.files[family]),partCache:new Map()},d={frames:{}};
  const out=r.composeWildblood(atlas,h,[188,150,112],[99,78,61],{diagnostics:d}),ctx=out.getContext('2d');
  assert.equal(Object.keys(d.frames).length,16);assert(Object.values(d.frames).every(f=>f.rejected.length===0),h.breed+' attachment rejected');
  const hash=id=>{const [x,y]=motion.POSE_CELLS[id],im=ctx.getImageData(x*384,y*320,384,320);return crypto.createHash('sha256').update(im.data).digest('hex');};
  for(const key of ['walk','run','stride','jump','strokeA'])assert(new Set(motion.MOTIONS[key].frames.map(hash)).size>=2, key+' needs distinct actual artwork');
  for(const [id,[x,y]] of Object.entries(motion.POSE_CELLS)){
   const im=ctx.getImageData(x*384,y*320,384,320).data;let opacity=0;const seen=new Uint8Array(384*320),q=new Int32Array(384*320),cc=[];
   for(let k=0;k<seen.length;k++)if(im[k*4+3]>100&&!seen[k]){
    let a=0,b=0;q[b++]=k;seen[k]=1;while(a<b){const i=q[a++],X=i%384,Y=i/384|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
     const nx=X+dx,ny=Y+dy,j=ny*384+nx;if(nx>=0&&nx<384&&ny>=0&&ny<320&&!seen[j]&&im[j*4+3]>100){q[b++]=j;seen[j]=1;}
    }}cc.push(b);opacity+=b;
   }
   assert(opacity>1800);
   cc.sort((a,b)=>b-a);
   assert((cc[1]||0)<=30,'Detached accessory: '+h.breed+' '+id+' '+cc.slice(0,3));
  }
  console.log(h.breed,h.type,'all 16 cells, distinct movement art, actual anchor metadata.');
 }
})().catch(e=>{console.error(e);process.exit(1)});
