// Canvas assembly of the two neutral-grayscale Wild Bloodlines atlases.
// Compatible with Pocket Stable's existing 4x2 CSS sprite grid.
import {appearanceFor,morphologyFor} from './wildblood-profiles.js?v=02204';
// Keep the existing 4x2 logical sprite grid, but retain three times the source detail.
const R=3,W=96*R,H=80*R, PAD=48*R, SX=W+PAD*2,SY=H+PAD*2;
const ROOT=new URL('./wildblood/',import.meta.url);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const stableHash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const makeCanvas=(width,height)=>{const c=document.createElement('canvas');c.width=width;c.height=height;return c;};
const readImage=url=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Could not load '+url));image.src=url;});
const url=f=>new URL(f+'?v=02204',ROOT).href;
let loading;
export function loadWildbloodAtlas(){
  return loading??=Promise.all([fetch(url('wildblood_atlas.json')).then(r=>{if(!r.ok)throw Error('Atlas metadata unavailable');return r.json();}),
    readImage(url('wildblood_bodies.png')),readImage(url('wildblood_traits.png'))]).then(([manifest,bodies,traits])=>({manifest,bodies,traits,partCache:new Map()}));
}
function mix(a,b,w){return a.map((c,i)=>Math.round(c*(1-w)+b[i]*w));}
const lum=(d,i)=>d[i]; // Packed atlas source is strictly grayscale.
const INK=[43,35,32];
// Normalize outlines to the same source-pixel width and ink color on every
// body and module. The distance mask also identifies old outer ink so the
// thicker body outline is softened without erasing disconnected eyes/details.
function inkGeometry(atlas,key,d,w,h){
  atlas.inkCache??=new Map();
  if(atlas.inkCache.has(key))return atlas.inkCache.get(key);
  const n=w*h,dist=new Float32Array(n),oldEdge=new Uint8Array(n),queue=new Int32Array(n),diag=Math.SQRT2;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=y*w+x;dist[k]=d[k*4+3]>=128?Math.min(x+1,w-x,y+1,h-y):0;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=y*w+x;if(!dist[k])continue;
    let q=dist[k];if(x)q=Math.min(q,dist[k-1]+1);if(y)q=Math.min(q,dist[k-w]+1);
    if(x&&y)q=Math.min(q,dist[k-w-1]+diag);if(x+1<w&&y)q=Math.min(q,dist[k-w+1]+diag);dist[k]=q;
  }
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
    const k=y*w+x;if(!dist[k])continue;
    let q=dist[k];if(x+1<w)q=Math.min(q,dist[k+1]+1);if(y+1<h)q=Math.min(q,dist[k+w]+1);
    if(x+1<w&&y+1<h)q=Math.min(q,dist[k+w+1]+diag);if(x&&y+1<h)q=Math.min(q,dist[k+w-1]+diag);dist[k]=q;
  }
  let a=0,b=0;
  const mark=k=>{if(!oldEdge[k]&&dist[k]>0&&dist[k]<6.5&&d[k*4]<145){oldEdge[k]=1;queue[b++]=k;}};
  for(let k=0;k<n;k++)if(dist[k]&&dist[k]<=1.5)mark(k);
  while(a<b){const k=queue[a++],x=k%w,y=(k/w)|0;if(x)mark(k-1);if(x+1<w)mark(k+1);if(y)mark(k-w);if(y+1<h)mark(k+w);}
  const geometry={dist,oldEdge};atlas.inkCache.set(key,geometry);return geometry;
}
function recolor(d,i,color,geometry){
  const k=i/4,depth=geometry.dist[k];let v=lum(d,i);
  if(geometry.oldEdge[k]&&depth>2.1&&depth<6){
    // Remove the old heavy border past the common stroke, not the inner shading.
    const lift=clamp((6-depth)/3.1,0,1);
    v=v+(Math.max(v,169)-v)*lift;
  }
  const t=clamp((v-45)/186,0,1),highlight=clamp((v-231)/24,0,1)*.10;
  const stroke=clamp((2.95-depth)/.85,0,1);
  for(let j=0;j<3;j++){
    const shade=INK[j]*(1-t)+color[j]*t;
    const fill=shade*(1-highlight)+255*highlight;
    d[i+j]=Math.round(INK[j]*stroke+fill*(1-stroke));
  }
}
const random=(s,i)=>{let x=(s^Math.imul(i+1,0x9e3779b1))>>>0;x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);return ((x^x>>>16)>>>0)/4294967296;};
function bodyCoordinates(x,y,f){
  const a=f.anchors, r=a.rump,s=a.shoulder,c=a.crown,b=f.bounds;
  const dx=s[0]-r[0],dy=s[1]-r[1],len2=Math.max(1,dx*dx+dy*dy),u=((x-r[0])*dx+(y-r[1])*dy)/len2,
    v=((y-r[1])*dx-(x-r[0])*dy)/Math.sqrt(len2) / Math.max(8*R,b[3]*.34);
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
  const outline=inkGeometry(atlas,'body:'+f.cell.join(','),d,W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=(y*W+x)*4;if(!d[i+3])continue;
    let p=bodyCoordinates(x,y,f),color=base;
    if(p.leg)color=mix(color,points,clamp((p.bodyY-.65)*2,.0,.75));
    if(profile.pattern)color=patternPixel(p,profile.pattern,seed,color,points,morph);
    // Preserve existing roan and dapple genetics without adding a separate colored atlas.
    // Finer, softer flecks rather than the old noisy blocks of bright pixels.
    const grain=Math.floor(x/2)+Math.floor(y/2)*Math.ceil(W/2);
    if(!profile.pattern&&p.torso&&horse.coat?.endsWith('Roan')&&random(seed,grain)>.72)color=mix(color,[236,236,236],.16);
    if(!profile.pattern&&p.torso&&horse.coat==='Dapple Gray'&&random(seed,grain)>.90)color=mix(color,[238,238,238],.22);
    recolor(d,i,color,outline);
  }
  ctx.putImageData(im,0,0);return c;
}
function tintedPart(atlas,name,color){
  const p=atlas.manifest.traits.parts[name];if(!p)return null;
  const k=name+':'+color.join(',');
  if(atlas.partCache.has(k))return atlas.partCache.get(k);
  const [, ,w,h]=p.rect,c=makeCanvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingEnabled=false;ctx.drawImage(atlas.traits,...p.rect,0,0,w,h);
  const im=ctx.getImageData(0,0,w,h),outline=inkGeometry(atlas,'part:'+name,im.data,w,h);
  for(let i=0;i<im.data.length;i+=4)if(im.data[i+3])recolor(im.data,i,color,outline);ctx.putImageData(im,0,0);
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
  const neckline=f.neckline?.map(([px,py])=>[ax.map(px),ay.map(py)]);
  return {frame:{...f,anchors,neckline},paint(ctx,body){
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
// The mane is a ribbon whose roots follow the actual back of the neck.
// Map the neutral source art's lower edge to the pose-specific crest, using
// a smooth column warp. Long hair overlaps and hangs down the side of the neck.
const maneEdges=new WeakMap();
function drawMane(ctx,atlas,f,name,color,scale,morph){
  if(!name||!f.neckline?.length)return;
  const im=tintedPart(atlas,name,color);if(!im)return;
  let edges=maneEdges.get(im);
  if(!edges){
    const d=im.getContext('2d',{willReadFrequently:true}).getImageData(0,0,im.width,im.height).data;
    edges=Array.from({length:im.width},(_,x)=>{
      let lo=im.height,hi=-1;
      for(let y=0;y<im.height;y++)if(d[(y*im.width+x)*4+3]>=128){lo=Math.min(lo,y);hi=y;}
      return [lo,hi];
    });
    maneEdges.set(im,edges);
  }
  const path=f.neckline,first=path[0],last=path.at(-1);
  const long=name==='long-mane'||name==='curly-mane';
  const rootFraction=name==='upright-mane'?.96:name==='short-mane'?.88:.50;
  const start=Math.round(first[0]-(long?R*1.6:R*.45)),end=Math.round(last[0]+R*.5);
  const width=Math.max(2,end-start+1);
  const depth=(long?clamp(width/im.width,.88,1.22)*1.18:clamp(width/im.width,.78,1.20))*scale*morph.maneLength;
  function crest(x){
    let j=0;while(j<path.length-2&&path[j+1][0]<x)j++;
    const a=path[j],b=path[j+1],q=clamp((x-a[0])/Math.max(1,b[0]-a[0]),0,1);
    return a[1]+q*(b[1]-a[1]);
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  for(let dx=0;dx<width;dx++){
    const sx=Math.min(im.width-1,Math.floor((dx+.5)*im.width/width)),[lo,hi]=edges[sx];if(hi<lo)continue;
    const t=dx/Math.max(1,width-1),root=lo+(hi-lo)*rootFraction;
    const overlap=R*(long?1.3:.7)*(1-.65*t),y=crest(start+dx)+overlap-root*depth;
    ctx.drawImage(im,sx,0,1,im.height,PAD+start+dx,PAD+Math.round(y),1,Math.max(1,Math.round(im.height*depth)));
  }
  ctx.restore();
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
  const antlerColor=[193,184,167],hornColor=[242,235,214];
  const baseline=manifest.bodyBaseline+PAD, center=W/2+PAD;
  let ext={left:0,right:0,above:0,below:0};
  const poseCache=new Map();
  for(const id of manifest.gamePoseOrder){
    const pose=manifest.gamePoseMap[id];
    if(poseCache.has(pose)){frames.push(poseCache.get(pose));continue;}
    const f=manifest.bodies.frames[family][pose],c=makeCanvas(SX,SY),ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
    const warp=makeWarp(f,morph);
    const draw=(name,col,anchor)=>drawPart(ctx,atlas,warp.frame,name,col,pose,scale,anchor,morph);
    const ears=manifest.traits.parts[profile.ears];
    // Back layers first, then the actual body; paint masks are clipped to the white body silhouette.
    draw(profile.hump,base);draw(profile.tail,points);
    if(ears?.far)drawPart(ctx,atlas,warp.frame,ears.far,mix(base,INK,.12),pose,scale*.86,'earFar',morph);
    warp.paint(ctx,tintedBody(atlas,f,horse,profile,base,points,seed,morph));
    if(profile.feathering){draw(profile.feathering,points,'hoofRear');draw(profile.feathering,points,'hoofFront');}
    draw(profile.ruff,base);draw(profile.beard,points);
    draw(magicWing,mix(base,[248,248,248],.32),'wingRoot');
    drawMane(ctx,atlas,warp.frame,profile.mane,points,scale,morph);
    if(ears?.near)draw(ears.near,base,'earNear');else draw(profile.ears,base);
    draw(profile.head,antlerColor);if(magicHorn)draw('unicorn-horn',hornColor);
    frames.push(c);poseCache.set(pose,c);const q=bounds(c);
    ext.left=Math.max(ext.left,center-q.left);ext.right=Math.max(ext.right,q.right-center);
    ext.above=Math.max(ext.above,baseline-q.top);ext.below=Math.max(ext.below,q.bottom-baseline);
  }
  const outputBaseline=70*R;
  const fit=Math.min(1,(W/2-4*R)/Math.max(1,Math.max(ext.left,ext.right)),(outputBaseline-4*R)/Math.max(1,ext.above),(H-outputBaseline-4*R)/Math.max(1,ext.below));
  const output=makeCanvas(W*4,H*2),ctx=output.getContext('2d');ctx.imageSmoothingEnabled=false;
  frames.forEach((frame,i)=>{
    const x=(i%4)*W+(W/2-center*fit),y=Math.floor(i/4)*H+(outputBaseline-baseline*fit);
    ctx.save();ctx.beginPath();ctx.rect((i%4)*W,Math.floor(i/4)*H,W,H);ctx.clip();
    ctx.drawImage(frame,Math.round(x),Math.round(y),Math.round(SX*fit),Math.round(SY*fit));ctx.restore();
  });
  return output;
}
