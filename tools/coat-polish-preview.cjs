const fs=require('fs'),path=require('path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
global.document={createElement:()=>createCanvas(1,1)};
(async()=>{
 const {composeWholeModel}=await import('../horse/whole-model-renderer.js'),{newHorse}=await import('../horse/model.js'),{coatPalette,createCoat}=await import('../horse/coats.js');
 const dir=path.resolve(__dirname,'../horse/wildblood'),manifest=require('../horse/wildblood/whole-model-atlas.json'),traits=await loadImage(path.join(dir,manifest.traits.file)),partCache=new Map();
 const samples=[['moose','Moose','Pony','Bay',null],['haflinger','Haflinger','Pony','Palomino','appaloosa'],['arabian','Arabian','Pegasus','Bay',null],['deer','White-tailed Deer','Pony','Chestnut','deer-spots'],['zebra','Plains Zebra','Alicorn','Dapple Gray','zebra'],['bactrian','Bactrian Camel','Pony','Buckskin',null],['moose','Moose','Pony','Palomino','appaloosa'],['shetland','Shetland','Pony','Chestnut','pinto'],['llama','Llama','Pony','Bay',null]];
 const grid=createCanvas(960,810),ctx=grid.getContext('2d');ctx.fillStyle='#eef3e8';ctx.fillRect(0,0,grid.width,grid.height);
 for(let i=0;i<samples.length;i++){
  const [id,breed,type,coat,pat]=samples[i],h=newHorse(type,undefined,()=>.55,breed),atlas={manifest,traits,partCache,body:await loadImage(path.join(dir,manifest.models.files[id]))};
  Object.assign(h,createCoat(coat,()=>.5));h.appearance.pattern=pat;h.appearance.patternSeed=12345;
  const c=composeWholeModel(atlas,h,h.shade,coatPalette(h.coat).points,{previewOnly:true});
  const x=i%3*320,y=Math.floor(i/3)*270;ctx.drawImage(c,x+10,y,300,250);ctx.font='14px sans-serif';ctx.fillStyle='#375041';ctx.textAlign='center';ctx.fillText(id+' / '+coat+(pat?' / '+pat:''),x+160,y+263);
 }
 fs.writeFileSync(process.argv[2]||'/tmp/coat-polish.png',grid.toBuffer('image/png'));
})().catch(e=>{console.error(e);process.exit(1)})
