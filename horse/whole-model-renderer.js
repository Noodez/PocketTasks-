// Render one cohesive source character. Hair, ears, limbs and tails are
// never separate geometry; only the horns and wings are composited.
import {appearanceFor,morphologyFor,wholeModelFor} from './wildblood-profiles.js?v=02209';
import {POSE_ORDER} from './motion.js?v=02209';
import {stableHash,poseGeometry,bodyCoordinates,patternPixel} from './wildblood-renderer.js?v=02209';
const ROOT=new URL('./wildblood/',import.meta.url),W=384,H=320,PAD=105,SX=W+PAD*2,SY=H+PAD*2;
const canvas=(w,h)=>{const c=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c;};
const url=name=>new URL(name+'?v=02209',ROOT).href;
const readImage=name=>typeof Image==='undefined'?fetch(url(name)).then(r=>{if(!r.ok)throw Error('Missing model artwork: '+name);return r.blob()}).then(blob=>createImageBitmap(blob)):new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Missing model artwork: '+name));im.src=url(name);});
let meta;
const models=new Map();
export function loadWholeAtlas(id){
 if(!models.has(id)){
  meta??=fetch(url('whole-model-atlas.json')).then(r=>{if(!r.ok)throw Error('No whole-model atlas');return r.json()}).then(async manifest=>({manifest,traits:await readImage(manifest.traits.file),partCache:new Map()}));
  const job=meta.then(async shared=>({...shared,body:await readImage(shared.manifest.models.files[id])})).catch(error=>{models.delete(id);throw error});
  models.set(id,job);
 }return models.get(id);
}
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a.map((c,i)=>Math.round(c+(b[i]-c)*t));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
const ink=[46,36,32];
function shade(color,value){
 // Preserve the artist's painted outlines and volumes. No added rim or stroke.
 if(value<93)return mix(ink,mix(color,ink,.6),clamp((value-33)/60));
 if(value<215)return mix(mix(color,ink,.43),color,(value-93)/122);
 return mix(color,[255,248,239],clamp((value-215)/40)*.45);
}
// The source's fur shading is not itself a marking. Average its cool/warm
// pigments across a neighbourhood before identifying the painted mane/tail.
const furModels=new Set(['moose','bactrian','llama','deer','kudu','okapi']);
function pigmentField(d){
 const pitch=W+1,weight=new Float32Array(pitch*(H+1)),chroma=new Float32Array(weight.length);
 for(let y=0;y<H;y++){
  let w=0,h=0;
  for(let x=0;x<W;x++){
   const i=(y*W+x)*4,k=(y+1)*pitch+x+1;
   const a=d[i+3]/255,light=lum(d[i],d[i+1],d[i+2]);
   // Deep painted contours are not reliable color samples.
   const strength=a*smooth(45,120,light);
   w+=strength;h+=(d[i]-d[i+2])*strength;
   weight[k]=weight[k-pitch]+w;chroma[k]=chroma[k-pitch]+h;
  }
 }
 return (x,y)=>{
  const x0=Math.max(0,x-4),x1=Math.min(W,x+5),y0=Math.max(0,y-4),y1=Math.min(H,y+5);
  const tl=y0*pitch+x0,tr=y0*pitch+x1,bl=y1*pitch+x0,br=y1*pitch+x1;
  const w=weight[br]-weight[bl]-weight[tr]+weight[tl];
  return w>.1?(chroma[br]-chroma[bl]-chroma[tr]+chroma[tl])/w:35;
 };
}
const random=(seed,i)=>{
 let n=(seed^Math.imul(i+1,0x9e3779b1))>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
};
const ivory=[248,243,235];
function spotLayout(seed,blanket,morph){
 const spots=[],count=Math.round((blanket?28:35)*clamp(morph.patternDensity,.55,1.5));
 for(let i=0;i<260&&spots.length<count;i++){
  const cx=(blanket?-.31:-.14)+random(seed,i*7)*(blanket?.90:1.10);
  const cy=-1.30+random(seed,i*7+1)*(blanket?1.94:1.68);
  const rx=((blanket?.019:.023)+.022*random(seed,i*7+2))*clamp(morph.patternScale,.65,1.4),ry=rx*(2.0+.9*random(seed,i*7+3));
  if(spots.some(o=>Math.hypot((cx-o.cx)/.060,(cy-o.cy)/.15)<1))continue;
  spots.push({cx,cy,rx,ry,phase:random(seed,i*7+4)*6.28});
 }
 return spots;
}
function coatPattern(p,pat,seed,base,points,morph,spots){
 // Anatomical coordinates keep markings with the pose. In contrast to a
 // rectangular torso crop, these fields wrap around the silhouette.
 const u=p.u,v=p.v,phase=random(seed,991)*Math.PI*2;
 if(pat==='appaloosa'||pat==='deer-spots'){
  const blanket=pat==='appaloosa';
  const edge=.52+.10*Math.sin(v*3.1+phase)+.035*Math.sin(v*9.2+1.5);
  const lower=.53+.18*Math.cos(u*3.6+phase)+.06*Math.sin(u*11);
  const blanketMask=(1-smooth(edge-.04,edge+.055,u))*(1-smooth(lower-.10,lower+.20,v))*(1-p.neckWeight);
  // Allow the blanket to follow the upper haunch, but not extend down the leg.
  const field=blanket?blanketMask*(1-p.legWeight*smooth(.12,.55,p.lt)):smooth(-.32,-.08,u)*(1-smooth(.78,1.1,u))*(1-smooth(.24,.77,v))*(1-p.neckWeight);
  if(field<.001)return base;
  let spot=0;
  // Unequal, slightly elongated pigment spots: no polka-dot grid and no
  // second outline. Centers and sizes are stable for an inherited seed.
  for(const {cx,cy,rx,ry,phase:shape} of spots){
   const dx=(u-cx)/rx,dy=(v-cy)/ry;
   if(Math.abs(dx)>1.3||Math.abs(dy)>1.3)continue;
   const d=Math.hypot(dx,dy),w=1+.13*Math.sin(Math.atan2(dy,dx)*3+shape);
   spot=Math.max(spot,1-smooth(w-.13,w+.16,d));
  }
  if(blanket)return mix(mix(base,ivory,field*.96),mix(base,mix(points,ink,.49),.38),spot*field);
  return mix(base,ivory,spot*field*.92);
 }
 if(pat==='pinto'){
  const patch=(cx,cy,rx,ry,k)=>{
   const X=(u-cx)/rx,Y=(v-cy)/ry,a=Math.atan2(Y,X);
   const edge=1+.16*Math.sin(a*3+random(seed,k)*6.28)+.09*Math.cos(a*5+random(seed,k+1)*6.28);
   return 1-smooth(edge-.06,edge+.08,Math.hypot(X,Y));
  };
  let mask=Math.max(patch(.06,-.61,.31,1.05,601),patch(.57,.09,.23,.86,607),patch(.94,-.64,.21,.73,615));
  mask=Math.max(mask,p.legWeight*smooth(p.isRear?.64:.79,p.isRear?.73:.87,p.lt));
  mask=Math.max(mask,(1-smooth(.20,.52,p.neck))*p.neckWeight*.8);
  mask=Math.max(mask,p.headWeight*(1-smooth(.13,.23,Math.abs(p.headX-.47)))*smooth(.15,.4,p.headY)*.94);
  return mix(base,ivory,mask*(p.hoof?0:1));
 }
 return patternPixel(p,pat,seed,base,points,morph);
}
function tintModel(atlas,f,horse,p,base,points,seed,morph,id){
 const c=canvas(W,H),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(atlas.body,...f.cell,0,0,W,H);
 const im=ctx.getImageData(0,0,W,H),d=im.data,hair=ctx.createImageData(W,H);
 const geometry=poseGeometry(f),[ex,ey]=f.eye,a0=f.anchors,fur=furModels.has(id);
 const pigment=pigmentField(d),spots=(p.pattern==='appaloosa'||p.pattern==='deer-spots')?spotLayout(seed,p.pattern==='appaloosa',morph):[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,a=d[i+3];if(!a)continue;
  const r=d[i],g=d[i+1],b=d[i+2],l=lum(r,g,b),q=bodyCoordinates(x,y,f,geometry);
  const tailZone=1-smooth(a0.rump[0]-7,a0.rump[0]+12,x);
  const maneZone=smooth(a0.back[0]-23,a0.back[0]+1,x)*(1-smooth(a0.shoulder[1]-2,a0.shoulder[1]+21,y))*(1-smooth(ex-2,ex+10,x));
  const chroma=pigment(x,y),cool=1-smooth(25,36,chroma);
  // A short animal tail can have a colored tip, but wool, ruffs and beards
  // stay one continuous coat. Never tint individual cool fur strands black.
  const isHair=fur?(1-smooth(a0.rump[0]-17,a0.rump[0]-4,x))*(1-smooth(19,31,chroma))*(1-smooth(.15,.55,q.lt)*q.legWeight):Math.max(tailZone,maneZone)*cool;
  const coatTone=1-isHair,hooves=q.leg&&q.lt>.88&&l<150&&isHair<.35;
  const aroundEye=(x-ex)**2+(y-ey)**2<75;
  let color=base;
  if(q.leg&&!p.pattern)color=mix(base,points,smooth(.55,.91,q.lt)*.65);
  // Model-specific ruff shading is broad and continuous, not a second mane.
  if(id==='moose')color=mix(color,mix(base,points,.38),q.neckWeight*(1-q.headWeight)*smooth(.02,.48,q.neck)*.8);
  if(p.pattern&&coatTone>.12&&!aroundEye&&!hooves)color=mix(color,coatPattern(q,p.pattern,seed,color,points,morph,spots),smooth(.43,.90,coatTone));
  if(!p.pattern&&q.torso&&horse.coat?.endsWith('Roan')&&stableHash(seed+':'+Math.round(q.u*70)+':'+Math.round(q.v*27))%100>78)color=mix(color,[237,233,228],.17);
  if(!p.pattern&&q.torso&&horse.coat==='Dapple Gray'){
   const xx=q.u*9,yy=q.v*4,dx=xx-Math.round(xx),dy=yy-Math.round(yy),spot=1-smooth(.18,.48,Math.hypot(dx,dy));
   color=mix(color,[241,238,232],spot*.23);
  }
  if(hooves)color=mix(points,ink,.42);
  else color=mix(color,points,isHair);
  let rgb=shade(color,l);
  // Keep painted eye detail and a small catchlight, not an artificial eye.
  if(aroundEye&&l<125)rgb=mix(rgb,[r,g,b],.85);
  for(let k=0;k<3;k++){d[i+k]=rgb[k];hair.data[i+k]=rgb[k];}
  // Only a coherent, high-confidence mane may occlude another layer.
  hair.data[i+3]=fur?0:Math.round(a*smooth(.74,.97,isHair));
 }
 ctx.putImageData(im,0,0);const hc=canvas(W,H);hc.getContext('2d').putImageData(hair,0,0);return {body:c,hair:hc,alpha:d};
}
function partImage(atlas,name,color){
 const p=atlas.manifest.traits.parts[name];if(!p)return null;
 const key=name+'/'+color.join();if(atlas.partCache.has(key))return atlas.partCache.get(key);
 const [,,w,h]=p.rect,c=canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(atlas.traits,...p.rect,0,0,w,h);const im=ctx.getImageData(0,0,w,h),d=im.data;
 for(let i=0;i<d.length;i+=4)if(d[i+3]){
  const y=Math.floor(i/4/w);
  const root=p.group==='head'?smooth(p.pivot[1]-h*.26,p.pivot[1]-h*.01,y):0;
  const pigment=mix(color,[112,91,73],root*(name==='unicorn-horn'?.30:.50));
  const rgb=shade(pigment,lum(d[i],d[i+1],d[i+2]));
  for(let k=0;k<3;k++)d[i+k]=rgb[k];
 }
 ctx.putImageData(im,0,0);if(atlas.partCache.size>100)atlas.partCache.clear();atlas.partCache.set(key,c);return c;
}
function drawPart(ctx,atlas,name,anchor,color,scale,rotation=0){
 if(!name||!anchor)return;const p=atlas.manifest.traits.parts[name],im=partImage(atlas,name,color);if(!p||!im)return;
 ctx.save();ctx.translate(PAD+anchor[0],PAD+anchor[1]);ctx.rotate(rotation);const s=(p.nativeScale||1.2)*scale;ctx.scale(s,s);ctx.drawImage(im,-p.pivot[0],-p.pivot[1]);ctx.restore();
}
function headContact(painted,f,anchor,magic=false){
 const [x,y]=anchor,[ex,ey]=f.eye;
 // The landmark is near the upper skull. Follow the opaque head surface
 // rather than a detached ear tip, and bed the root just inside the fur.
 const xx=Math.round(Math.min(ex+5,Math.max(ex-24,x)));
 let yy=Math.round(y);
 for(let step=0;step<15;step++,yy++){
  const alpha=(px,py)=>painted.alpha[(py*W+px)*4+3]||0;
  if(alpha(xx,yy)>210&&alpha(xx-2,yy+2)>180&&alpha(xx+2,yy+2)>180)break;
 }
 // A tiny overlap reads as a horn growing from the skull.
 return [xx,Math.min(ey-3,yy+(magic?1:4))];
}
function bounds(c){const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;let l=c.width,r=-1,t=c.height,b=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>90){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}return [l,t,r,b];}
export function composeWholeModel(atlas,horse,base,points,{previewOnly=false,diagnostics=null}={}){
 const id=wholeModelFor(horse),p=appearanceFor(horse),m=morphologyFor(horse),{manifest}=atlas,seed=horse.appearance?.patternSeed??stableHash(horse.id||horse.breed);
 const magic=horse.type==='Unicorn'||horse.type==='Alicorn',wing=horse.type==='Alicorn'?'alicorn-wing':horse.type==='Pegasus'?'pegasus-wing':null;
 const head=p.head&&(!magic||p.dualHorns)?p.head:null,wingColor=mix(base,[249,242,231],.22);
 const frames=[],cached=new Map(),center=W/2+PAD,baseline=manifest.bodyBaseline+PAD;
 const ext={left:1,right:1,above:1,below:1};
 for(const pose of previewOnly?['stand']:POSE_ORDER){
  const source=manifest.gamePoseMap[pose]||'stand';
  if(!cached.has(source)){
   const f=manifest.models.frames[id][source],a=f.anchors,c=canvas(SX,SY),ctx=c.getContext('2d',{willReadFrequently:true});
   const painted=tintModel(atlas,f,horse,p,base,points,seed,m,id);
   const attachments={};
   ctx.drawImage(painted.body,PAD,PAD);
   if(wing){
    // Actual shoulder contact per source drawing. A little original mane
    // can occlude the wing base without moving or warping any hair.
    attachments.wingRoot=[a.wingRoot[0]+5,a.wingRoot[1]+4];
    drawPart(ctx,atlas,wing,attachments.wingRoot,wingColor,m.wingSize,source.startsWith('run')?.03:0);
    ctx.save();
    const [wx,wy]=a.wingRoot;ctx.beginPath();ctx.rect(PAD+wx+4,PAD+wy-39,35,34);ctx.clip();ctx.drawImage(painted.hair,PAD,PAD);ctx.restore();
   }
   if(head){attachments.naturalHorn=headContact(painted,f,[a.naturalHorn[0]-(magic?8:0),a.naturalHorn[1]]);drawPart(ctx,atlas,head,attachments.naturalHorn,[185,166,140],m.antlerSize*(magic?.80:1));}
   if(magic){attachments.magicHorn=headContact(painted,f,a.magicHorn,true);drawPart(ctx,atlas,'unicorn-horn',attachments.magicHorn,[235,220,190],m.hornSize*(head?.82:1));}
   if(f.waterline){
    // Water conceals the paddling legs, rather than displaying a gallop on water.
    ctx.clearRect(0,PAD+f.waterline,SX,SY-PAD-f.waterline);
    const y=PAD+f.waterline,x=PAD+f.bounds[0]+8;
    ctx.strokeStyle='rgba(135,185,190,.7)';ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(x,y+2);ctx.quadraticCurveTo(x+f.bounds[2]*.24,y-4,x+f.bounds[2]*.43,y+1);ctx.moveTo(x+f.bounds[2]*.48,y+4);ctx.quadraticCurveTo(x+f.bounds[2]*.7,y-3,x+f.bounds[2]*.89,y+2);ctx.stroke();
   }
   const q=bounds(c);ext.left=Math.max(ext.left,center-q[0]);ext.right=Math.max(ext.right,q[2]-center);ext.above=Math.max(ext.above,baseline-q[1]);ext.below=Math.max(ext.below,q[3]-baseline);
   cached.set(source,{c,info:{sourcePose:source,sourceCell:f.cell,anchors:a,attachments,wholeModel:true,wing,head,waterline:f.waterline??null}});
  }
  const frame=cached.get(source);frames.push(frame.c);if(diagnostics){diagnostics.frames??={};diagnostics.frames[pose]=frame.info;}
 }
 // A single transform for all poses in the atlas. Avoid jitter from resizing
 // each stretched or gathered frame; use padding for antlers/wings.
 const outputBaseline=279,fit=Math.min(1,(W/2-7)/Math.max(ext.left,ext.right),(outputBaseline-7)/ext.above,(H-outputBaseline-7)/ext.below);
 const out=canvas(previewOnly?W:4*W,previewOnly?H:4*H),ctx=out.getContext('2d');
 frames.forEach((f,i)=>{const x=i%4*W,y=Math.floor(i/4)*H;ctx.save();ctx.beginPath();ctx.rect(x,y,W,H);ctx.clip();ctx.drawImage(f,x+W/2-center*fit,y+outputBaseline-baseline*fit,SX*fit,SY*fit);ctx.restore()});
 if(diagnostics)Object.assign(diagnostics,{assetVersion:manifest.version,rendererVersion:"coat-polish-2",family:id,fit,wholeModel:true,cell:[W,H]});
 return out;
}
