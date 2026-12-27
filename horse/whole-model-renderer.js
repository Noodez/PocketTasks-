// Render one cohesive source character. Hair, ears, limbs and tails are
// never separate geometry; only the horns and wings are composited.
import {appearanceFor,morphologyFor,wholeModelFor} from './wildblood-profiles.js?v=02208';
import {POSE_ORDER} from './motion.js?v=02208';
import {stableHash,poseGeometry,bodyCoordinates,patternPixel} from './wildblood-renderer.js?v=02208';
const ROOT=new URL('./wildblood/',import.meta.url),W=384,H=320,PAD=105,SX=W+PAD*2,SY=H+PAD*2;
const canvas=(w,h)=>{const c=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c;};
const url=name=>new URL(name+'?v=02208',ROOT).href;
const readImage=name=>typeof Image==='undefined'?fetch(url(name)).then(r=>{if(!r.ok)throw Error('Missing model artwork: '+name);return r.blob()}).then(createImageBitmap):new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Missing model artwork: '+name));im.src=url(name);});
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
 if(value<215)return mix(mix(color,ink,.48),color,(value-93)/122);
 return mix(color,[255,248,239],clamp((value-215)/40)*.45);
}
function tintModel(atlas,f,horse,p,base,points,seed,morph){
 const c=canvas(W,H),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(atlas.body,...f.cell,0,0,W,H);
 const im=ctx.getImageData(0,0,W,H),d=im.data,hair=ctx.createImageData(W,H);
 const geometry=poseGeometry(f),[ex,ey]=f.eye;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,a=d[i+3];if(!a)continue;
  const [r,g,b]=d.subarray(i,i+3),l=lum(r,g,b),q=bodyCoordinates(x,y,f,geometry);
  // Neutral cool mane/tail are semantic pixels of this SAME complete frame.
  // The source art uses warm ivory for coat and cool silver for hair.
  const a0=f.anchors;
  const tailZone=1-smooth(a0.rump[0]-6,a0.rump[0]+8,x);
  const maneZone=smooth(a0.back[0]-7,a0.shoulder[0]+1,x)*(1-smooth(a0.shoulder[1]-6,a0.shoulder[1]+6,y))*(1-smooth(ex+1,ex+10,x));
  const isHair=(1-smooth(19,30,r-b))*Math.max(tailZone,maneZone),coatTone=1-isHair,hooves=q.leg&&q.lt>.88&&l<150;
  const aroundEye=(x-ex)**2+(y-ey)**2<75;
  let color=base;
  if(q.leg&&!p.pattern)color=mix(base,points,smooth(.55,.91,q.lt)*.75);
  if(p.pattern&&coatTone>.04&&!aroundEye&&!hooves)color=patternPixel(q,p.pattern,seed,color,points,morph);
  if(!p.pattern&&q.torso&&horse.coat?.endsWith('Roan')&&stableHash(seed+':'+Math.round(x/2)+':'+Math.round(y/2))%100>78)color=mix(color,[237,233,228],.17);
  if(!p.pattern&&q.torso&&horse.coat==='Dapple Gray'){
   const xx=q.u*9,yy=q.v*4,dx=xx-Math.round(xx),dy=yy-Math.round(yy),spot=1-smooth(.18,.48,Math.hypot(dx,dy));
   color=mix(color,[241,238,232],spot*.23);
  }
  if(hooves)color=mix(points,ink,.42);
  else color=mix(color,points,isHair);
  let rgb=shade(color,l);
  // Do not redraw the eye; retain the original expressive little iris.
  if(aroundEye&&l<125)rgb=mix(rgb,[r,g,b],.85);
  for(let k=0;k<3;k++){d[i+k]=rgb[k];hair.data[i+k]=rgb[k];}
  hair.data[i+3]=Math.round(a*isHair*smooth(.08,.65,isHair));
 }
 ctx.putImageData(im,0,0);const hc=canvas(W,H);hc.getContext('2d').putImageData(hair,0,0);return {body:c,hair:hc};
}
function partImage(atlas,name,color){
 const p=atlas.manifest.traits.parts[name];if(!p)return null;
 const key=name+'/'+color.join();if(atlas.partCache.has(key))return atlas.partCache.get(key);
 const [,,w,h]=p.rect,c=canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(atlas.traits,...p.rect,0,0,w,h);const im=ctx.getImageData(0,0,w,h),d=im.data;
 for(let i=0;i<d.length;i+=4)if(d[i+3]){
  const rgb=shade(color,lum(d[i],d[i+1],d[i+2]));
  for(let k=0;k<3;k++)d[i+k]=rgb[k];
 }
 ctx.putImageData(im,0,0);if(atlas.partCache.size>100)atlas.partCache.clear();atlas.partCache.set(key,c);return c;
}
function drawPart(ctx,atlas,name,anchor,color,scale,rotation=0){
 if(!name||!anchor)return;const p=atlas.manifest.traits.parts[name],im=partImage(atlas,name,color);if(!p||!im)return;
 ctx.save();ctx.translate(PAD+anchor[0],PAD+anchor[1]);ctx.rotate(rotation);const s=(p.nativeScale||1.2)*scale;ctx.scale(s,s);ctx.drawImage(im,-p.pivot[0],-p.pivot[1]);ctx.restore();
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
   const painted=tintModel(atlas,f,horse,p,base,points,seed,m);
   ctx.drawImage(painted.body,PAD,PAD);
   if(wing){
    // Actual shoulder contact per source drawing. A little original mane
    // can occlude the wing base without moving or warping any hair.
    drawPart(ctx,atlas,wing,a.wingRoot,wingColor,m.wingSize,source.startsWith('run')?.03:0);
    ctx.save();
    const [wx,wy]=a.wingRoot;ctx.beginPath();ctx.rect(PAD+wx-5,PAD+wy-50,44,42);ctx.clip();ctx.drawImage(painted.hair,PAD,PAD);ctx.restore();
   }
   if(head)drawPart(ctx,atlas,head,[a.naturalHorn[0]-(magic?8:0),a.naturalHorn[1]], [185,166,140],m.antlerSize*(magic?.80:1));
   if(magic)drawPart(ctx,atlas,'unicorn-horn',a.magicHorn,[235,220,190],m.hornSize*(head?.82:1));
   if(f.waterline){
    // Water conceals the paddling legs, rather than displaying a gallop on water.
    ctx.clearRect(0,PAD+f.waterline,SX,SY-PAD-f.waterline);
    const y=PAD+f.waterline,x=PAD+f.bounds[0]+8;
    ctx.strokeStyle='rgba(135,185,190,.7)';ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(x,y+2);ctx.quadraticCurveTo(x+f.bounds[2]*.24,y-4,x+f.bounds[2]*.43,y+1);ctx.moveTo(x+f.bounds[2]*.48,y+4);ctx.quadraticCurveTo(x+f.bounds[2]*.7,y-3,x+f.bounds[2]*.89,y+2);ctx.stroke();
   }
   const q=bounds(c);ext.left=Math.max(ext.left,center-q[0]);ext.right=Math.max(ext.right,q[2]-center);ext.above=Math.max(ext.above,baseline-q[1]);ext.below=Math.max(ext.below,q[3]-baseline);
   cached.set(source,{c,info:{sourcePose:source,sourceCell:f.cell,anchors:a,wholeModel:true,wing,head,waterline:f.waterline??null}});
  }
  const frame=cached.get(source);frames.push(frame.c);if(diagnostics){diagnostics.frames??={};diagnostics.frames[pose]=frame.info;}
 }
 // A single transform for all poses in the atlas. Avoid jitter from resizing
 // each stretched or gathered frame; use padding for antlers/wings.
 const outputBaseline=279,fit=Math.min(1,(W/2-7)/Math.max(ext.left,ext.right),(outputBaseline-7)/ext.above,(H-outputBaseline-7)/ext.below);
 const out=canvas(previewOnly?W:4*W,previewOnly?H:4*H),ctx=out.getContext('2d');
 frames.forEach((f,i)=>{const x=i%4*W,y=Math.floor(i/4)*H;ctx.save();ctx.beginPath();ctx.rect(x,y,W,H);ctx.clip();ctx.drawImage(f,x+W/2-center*fit,y+outputBaseline-baseline*fit,SX*fit,SY*fit);ctx.restore()});
 if(diagnostics)Object.assign(diagnostics,{assetVersion:manifest.version,family:id,fit,wholeModel:true,cell:[W,H]});
 return out;
}
