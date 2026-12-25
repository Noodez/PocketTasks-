// Canvas assembly of the two neutral-grayscale Wild Bloodlines atlases.
// Compatible with Pocket Stable's existing 4x2 CSS sprite grid.
import {appearanceFor,morphologyFor} from './wildblood-profiles.js?v=02200';
const W=96,H=80, PAD=48, SX=W+PAD*2,SY=H+PAD*2;
const ROOT=new URL('./wildblood/',import.meta.url);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const stableHash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const makeCanvas=(width,height)=>{const c=document.createElement('canvas');c.width=width;c.height=height;return c;};
const readImage=url=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Could not load '+url));image.src=url;});
const url=f=>new URL(f+'?v=02200',ROOT).href;
let loading;
export function loadWildbloodAtlas(){
  return loading??=Promise.all([fetch(url('wildblood_atlas.json')).then(r=>{if(!r.ok)throw Error('Atlas metadata unavailable');return r.json();}),
    readImage(url('wildblood_bodies.png')),readImage(url('wildblood_traits.png'))]).then(([manifest,bodies,traits])=>({manifest,bodies,traits,partCache:new Map()}));
}
function mix(a,b,w){return a.map((c,i)=>Math.round(c*(1-w)+b[i]*w));}
const lum=(d,i)=>d[i]; // Packed atlas source is strictly grayscale.
function recolor(d,i,color){
  const v=lum(d,i);
  if(v<=42){d[i]=d[i+1]=d[i+2]=v;return;}
  const t=clamp((v-28)/227,0,1);
  for(let k=0;k<3;k++)d[i+k]=Math.round(28*(1-t)+color[k]*t);
}
const random=(s,i)=>{let x=(s^Math.imul(i+1,0x9e3779b1))>>>0;x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);return ((x^x>>>16)>>>0)/4294967296;};
function bodyCoordinates(x,y,f){
  const a=f.anchors, r=a.rump,s=a.shoulder,c=a.crown,b=f.bounds;
  const dx=s[0]-r[0],dy=s[1]-r[1],len2=Math.max(1,dx*dx+dy*dy),u=((x-r[0])*dx+(y-r[1])*dy)/len2,
    v=((y-r[1])*dx-(x-r[0])*dy)/Math.sqrt(len2) / Math.max(8,b[3]*.34);
  const nx=c[0]-s[0],ny=c[1]-s[1],n2=Math.max(1,nx*nx+ny*ny);
  const neck=((x-s[0])*nx+(y-s[1])*ny)/n2;
  const leg= v>0.8 && y>Math.min(a.hoofRear[1],a.hoofFront[1])-b[3]*.28;
  return {u,v,neck,leg,torso:u>-.22&&u<1.12&&v<.92&&v>-.75,bodyX:(x-b[0])/b[2],bodyY:(y-b[1])/b[3]};
}
function patternPixel(p,pat,seed,base,pointColor,morph){
  const white=[248,248,248],dark=mix(pointColor,[26,26,29],.45),u=p.u/morph.patternScale,v=p.v/morph.patternScale;
  if(pat==='zebra'||pat==='grevy'){
    const density=(pat==='grevy'?13:8)*morph.patternDensity;
    const phase=p.leg?p.bodyY*17:p.torso?u*density+v*.35+Math.sin(v*7)*.18:p.neck*7+p.bodyY*2;
    return Math.sin(phase*Math.PI*2)>0.05?dark:white;
  }
  if(pat==='okapi'&&p.leg&&u<.58)return Math.sin(p.bodyY*18*Math.PI)>0?white:dark;
  if(pat==='kudu'&&p.torso&&Math.abs(v)<1)return Math.sin(u*7*Math.PI*2)>.79?white:base;
  if(pat==='deer-spots'||pat==='appaloosa'){
    if(!p.torso || u<-.1 || u>(pat==='appaloosa'?.62:1.04))return base;
    for(let i=0;i<Math.round(23*morph.patternDensity);i++){
      const a=.03+random(seed,i*3)*.94,b=-.48+random(seed,i*3+1)*1.0,r=.035+random(seed,i*3+2)*.023;
      if(((u-a)/r)**2+((v-b)/(r*2))**2<1)return pat==='appaloosa'?dark:white;
    }
    return pat==='appaloosa'&&u<.40?mix(base,white,.58):base;
  }
  if(pat==='pinto'){
    const wave=Math.sin(u*6+seed%7)*.7+Math.sin(v*4.5+u*3)*.6+Math.cos((p.neck||0)*4+seed%13)*.3;
    return wave>.5?white:base;
  }
  return base;
}
function tintedBody(atlas,f,horse,profile,base,points,seed,morph){
  const c=makeCanvas(W,H),ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
  ctx.drawImage(atlas.bodies,...f.cell,0,0,W,H);
  const im=ctx.getImageData(0,0,W,H),d=im.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=(y*W+x)*4;if(!d[i+3])continue;
    let p=bodyCoordinates(x,y,f),color=base;
    if(p.leg)color=mix(color,points,clamp((p.bodyY-.65)*2,.0,.75));
    if(profile.pattern)color=patternPixel(p,profile.pattern,seed,color,points,morph);
    // Preserve existing roan and dapple genetics without adding a separate colored atlas.
    if(!profile.pattern&&p.torso&&horse.coat?.endsWith('Roan')&&random(seed,x+y*W)>.73)color=mix(color,[236,236,236],.27);
    if(!profile.pattern&&p.torso&&horse.coat==='Dapple Gray'&&random(seed,x+y*W)>.91)color=mix(color,[238,238,238],.26);
    recolor(d,i,color);
  }
  ctx.putImageData(im,0,0);return c;
}
function tintedPart(atlas,name,color){
  const p=atlas.manifest.traits.parts[name];if(!p)return null;
  const k=name+':'+color.join(',');
  if(atlas.partCache.has(k))return atlas.partCache.get(k);
  const [, ,w,h]=p.rect,c=makeCanvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingEnabled=false;ctx.drawImage(atlas.traits,...p.rect,0,0,w,h);
  const im=ctx.getImageData(0,0,w,h);for(let i=0;i<im.data.length;i+=4)if(im.data[i+3])recolor(im.data,i,color);ctx.putImageData(im,0,0);
  if(atlas.partCache.size>256)atlas.partCache.delete(atlas.partCache.keys().next().value);
  atlas.partCache.set(k,c);return c;
}
// Break the flat body into smoothly mapped horizontal/vertical anatomical zones.
// This preserves the pixel-art base pose and transforms every attachment point with it.
function makeWarp(f,morph){
  const [x,y,w,h]=f.bounds, a=f.anchors, xEnd=x+w,yEnd=y+h;
  const shoulderX=clamp(a.shoulder[0],x+1,xEnd-2),crownX=clamp(a.crown[0],shoulderX+1,xEnd-1);
  const xSource=[x,shoulderX,crownX,xEnd], xScale=[morph.bodyLength,morph.bodyLength*.35+morph.neckLength*.65,morph.headSize*morph.muzzleLength];
  const headBottom=clamp(Math.round(y+h*.20),y+1,yEnd-3);
  const shoulderY=clamp(a.shoulder[1]+1,headBottom+1,yEnd-2);
  const torsoBottom=clamp(Math.round(y+h*.69),shoulderY+1,yEnd-1);
  const ySource=[y,headBottom,shoulderY,torsoBottom,yEnd], yScale=[morph.headSize,morph.neckLength,morph.bodyWidth,morph.legLength].map(v=>v*morph.height);
  const axis=(src,sc,align)=>{
    let dest=[0];for(let i=0;i<sc.length;i++)dest.push(dest[i]+(src[i+1]-src[i])*sc[i]);
    const shift=align==='end'?src.at(-1)-dest.at(-1):(src[0]+src.at(-1)-dest.at(-1))/2;
    dest=dest.map(n=>Math.round(n+shift));
    for(let i=1;i<dest.length;i++)dest[i]=Math.max(dest[i],dest[i-1]+1);
    const map=n=>{let i=0;while(i<src.length-2&&n>src[i+1])i++;return dest[i]+(n-src[i])*(dest[i+1]-dest[i])/(src[i+1]-src[i]);};
    return {src,dest,map};
  };
  const ax=axis(xSource,xScale,'center'),ay=axis(ySource,yScale,'end');
  const anchors=Object.fromEntries(Object.entries(f.anchors).map(([key,[px,py]])=>[key,[Math.round(ax.map(px)),Math.round(ay.map(py))]]));
  return {frame:{...f,anchors},paint(ctx,body){
    ctx.imageSmoothingEnabled=false;
    for(let i=0;i<ax.src.length-1;i++)for(let j=0;j<ay.src.length-1;j++){
      const sw=ax.src[i+1]-ax.src[i],sh=ay.src[j+1]-ay.src[j];
      ctx.drawImage(body,ax.src[i],ay.src[j],sw,sh,PAD+ax.dest[i],PAD+ay.dest[j],ax.dest[i+1]-ax.dest[i],ay.dest[j+1]-ay.dest[j]);
    }
  }};
}
const traitGene=(part,m,name)=>part.group==='head'?(name.includes('antler')?m.antlerSize:m.hornSize):part.group==='wing'?m.wingSize:part.group==='ears'?m.earSize:part.group==='mane'?m.maneLength:part.group==='tail'?m.tailLength:part.group==='hump'?m.humpSize:m.furSize;

const sizes={'miniature-pony':.81,'stocky-equine':1,'standard-equine':1,'refined-equine':1.05,'slender-hoofed':.88,'heavy-hoofed':1.06,camelid:.95,'large-camel':1.04,okapi:1.01};
function drawPart(ctx,atlas,f,name,color,pose,scale,attachOverride,morph){
  if(!name)return;
  const part=atlas.manifest.traits.parts[name];if(!part)return;
  const im=tintedPart(atlas,name,color);if(!im)return;
  const anchor=f.anchors[attachOverride||part.attach];if(!anchor)return;
  let rotation=0;
  if(pose==='jump'&&['tail','hump','mane','wing'].includes(part.group))rotation=-12;
  if(pose==='run'&&part.group==='tail')rotation=25;
  if(pose==='stride'&&part.group==='tail')rotation=9;
  if(pose==='swim'&&part.group==='tail')rotation=25;
  if(part.group==='wing'&&pose==='run')rotation=5;
  ctx.save();ctx.translate(PAD+anchor[0],PAD+anchor[1]);ctx.rotate(rotation*Math.PI/180);
  scale*=traitGene(part,morph,name);ctx.scale(scale,scale);ctx.imageSmoothingEnabled=false;ctx.drawImage(im,-part.pivot[0],-part.pivot[1]);ctx.restore();
}
function bounds(c){
  const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
  let left=c.width,right=-1,top=c.height,bottom=-1;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>100){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  return {left,right,top,bottom};
}
export function composeWildblood(atlas,horse,base,points){
  const morph=morphologyFor(horse),profile=appearanceFor(horse),family=atlas.manifest.bodies.frames[profile.body]?profile.body:'standard-equine';
  const seed=Number.isInteger(horse.appearance?.patternSeed)?horse.appearance.patternSeed:stableHash(horse.id||horse.breed||'Pocket Stable');
  const {manifest}=atlas,frames=[],scale=sizes[family]??1,magicHorn=horse.type==='Alicorn'||horse.type==='Unicorn';
  const magicWing=horse.type==='Alicorn'?'alicorn-wing':horse.type==='Pegasus'?'pegasus-wing':null;
  const antlerColor=[232,232,230],hornColor=[245,245,244];
  const baseline=manifest.bodyBaseline+PAD, center=W/2+PAD;
  let ext={left:0,right:0,above:0,below:0};
  for(const id of manifest.gamePoseOrder){
    const pose=manifest.gamePoseMap[id],f=manifest.bodies.frames[family][pose],c=makeCanvas(SX,SY),ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
    const warp=makeWarp(f,morph);
    const draw=(name,col,anchor)=>drawPart(ctx,atlas,warp.frame,name,col,pose,scale,anchor,morph);
    // Back layers first, then the actual body; paint masks are clipped to the white body silhouette.
    draw(profile.hump,base);draw(profile.tail,points);
    warp.paint(ctx,tintedBody(atlas,f,horse,profile,base,points,seed,morph));
    if(profile.feathering){draw(profile.feathering,points,'hoofRear');draw(profile.feathering,points,'hoofFront');}
    draw(profile.ruff,base);draw(profile.beard,points);
    draw(magicWing,mix(base,[248,248,248],.32));
    draw(profile.mane,points);draw(profile.ears,base);
    draw(profile.head,antlerColor);if(magicHorn)draw('unicorn-horn',hornColor);
    frames.push(c);const q=bounds(c);
    ext.left=Math.max(ext.left,center-q.left);ext.right=Math.max(ext.right,q.right-center);
    ext.above=Math.max(ext.above,baseline-q.top);ext.below=Math.max(ext.below,q.bottom-baseline);
  }
  const outputBaseline=70;
  const fit=Math.min(1,(W/2-4)/Math.max(1,Math.max(ext.left,ext.right)),(outputBaseline-4)/Math.max(1,ext.above),(H-outputBaseline-4)/Math.max(1,ext.below));
  const output=makeCanvas(W*4,H*2),ctx=output.getContext('2d');ctx.imageSmoothingEnabled=false;
  frames.forEach((frame,i)=>{
    const x=(i%4)*W+(W/2-center*fit),y=Math.floor(i/4)*H+(outputBaseline-baseline*fit);
    ctx.save();ctx.beginPath();ctx.rect((i%4)*W,Math.floor(i/4)*H,W,H);ctx.clip();
    ctx.drawImage(frame,Math.round(x),Math.round(y),Math.round(SX*fit),Math.round(SY*fit));ctx.restore();
  });
  return output;
}
