const fs=require('fs'),path=require('path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
global.document={createElement:()=>createCanvas(1,1)};
(async()=>{
 const {composeWholeModel}=await import('../horse/whole-model-renderer.js'),{newHorse,breed}=await import('../horse/model.js'),{coatPalette,createCoat}=await import('../horse/coats.js'),{MODEL_BREEDS}=await import('../horse/wildblood-profiles.js');
 const dir=path.resolve(__dirname,'../horse/wildblood'),manifest=require('../horse/wildblood/whole-model-atlas.json'),traits=await loadImage(path.join(dir,manifest.traits.file)),partCache=new Map();
 const ids=Object.keys(MODEL_BREEDS),grid=createCanvas(1200,Math.ceil(ids.length/4)*290),ctx=grid.getContext('2d');ctx.fillStyle='#f0f5ea';ctx.fillRect(0,0,grid.width,grid.height);
 for(let i=0;i<ids.length;i++){
  const id=ids[i],h=newHorse(i%3===0?'Pegasus':i%3===1?'Alicorn':'Pony',undefined,()=>.55,MODEL_BREEDS[id]),atlas={manifest,traits,partCache,body:await loadImage(path.join(dir,manifest.models.files[id]))};
  Object.assign(h,createCoat(i%3===0?'Bay':i%3===1?'Palomino':'Chestnut',()=>.5));if(id==='zebra'){Object.assign(h,createCoat('Dapple Gray',()=>.5));h.appearance.pattern='zebra';}
  const c=composeWholeModel(atlas,h,h.shade,coatPalette(h.coat).points,{previewOnly:true});
  const x=i%4*300,y=Math.floor(i/4)*290;ctx.drawImage(c,x,y,300,250);ctx.font='18px sans-serif';ctx.fillStyle='#375041';ctx.textAlign='center';ctx.fillText(id+' / '+h.type,x+150,y+255);
 }
 fs.writeFileSync('/tmp/whole-preview.png',grid.toBuffer('image/png'));
 const body=await loadImage(path.join(dir,manifest.models.files.arabian)),h=newHorse('Pegasus',null,()=>.5,'Arabian');Object.assign(h,createCoat('Palomino',()=>.5));
 const c=composeWholeModel({manifest,traits,partCache,body},h,h.shade,coatPalette(h.coat).points);fs.writeFileSync('/tmp/whole-motion.png',c.toBuffer('image/png'));
})().catch(e=>{console.error(e);process.exit(1)})
