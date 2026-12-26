const path=require('path'),fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
(async()=>{
 const {composeWildblood}=await import('../horse/wildblood-renderer.js');
 const {appearanceFor,morphologyFor,breedAnatomy}=await import('../horse/wildblood-profiles.js');
 const root=path.resolve(__dirname,'../horse/wildblood'),manifest=require(root+'/anatomy-atlas.json'),traits=await loadImage(root+'/'+manifest.traits.file);
 const a=(breed,coat,base,points,extra={})=>({id:breed,breed,type:'Pony',coat,foal:false,base,points,...extra});
 const cases=[
 a('Icelandic','Flaxen Chestnut',[162,94,49],[234,208,160]),
 a('Arabian','Dapple Gray',[204,198,187],[112,104,96]),
 a('Clydesdale','Bay',[149,81,40],[53,40,30]),
 a('Shetland','Chestnut',[168,86,45],[104,64,37]),
 a('Bactrian Camel','Buckskin',[200,149,96],[126,93,66]),
 a('Icelandic','Dapple Gray',[201,195,185],[111,106,101],{id:'camel-cross',carriedBreed:'Bactrian Camel',appearance:{hump:'double-hump',ruff:'neck-ruff',ears:'camel-ears'},type:'Pony'}),
 a('Icelandic','Buckskin',[201,170,121],[90,72,52],{id:'camel-cross-2',carriedBreed:'Bactrian Camel',appearance:{hump:'single-hump',ruff:'neck-ruff',ears:'horse-ears'},type:'Pony'}),
 a("Grevy's Zebra",'Gray',[220,214,204],[45,40,36]),
 a('Llama','Palomino',[210,173,117],[148,99,59],{type:'Pegasus'}),
 a('Moose','Bay',[151,102,70],[80,55,37]),
 a('Kudu','Buckskin',[173,132,91],[110,80,50]),
 a('Okapi','Bay',[141,81,51],[69,50,42]),
 ];
 const cell=300,pw=cell*4,ph=cell*3,preview=createCanvas(pw,ph),ctx=preview.getContext('2d');ctx.fillStyle='#f2f5e9';ctx.fillRect(0,0,pw,ph);ctx.font='15px sans-serif';ctx.textAlign='center';
 const atlases=new Map();
 for(let i=0;i<cases.length;i++){
  const h=cases[i],family=appearanceFor(h).body;
  if(!atlases.has(family))atlases.set(family,{manifest,traits,bodies:await loadImage(root+'/'+manifest.bodies.files[family]),partCache:new Map()});
  const t=Date.now(),out=composeWildblood(atlases.get(family),h,h.base,h.points);
  console.log(h.id,Date.now()-t+'ms',out.width,out.height);
  if(i===5||i===8||i===0)fs.writeFileSync('/tmp/anatomy-'+i+'.png',out.toBuffer('image/png'));
  const x=i%4*cell,y=Math.floor(i/4)*cell;ctx.drawImage(out,384,0,384,320,x+4,y+5,292,243);ctx.fillStyle='#243b32';ctx.fillText(h.id,x+150,y+270);
 }
 fs.writeFileSync('/tmp/anatomy-preview.png',preview.toBuffer('image/png'));
})().catch(e=>{console.error(e);process.exit(1)});
