// Canvas assembly of the two neutral-grayscale Wild Bloodlines atlases.
// Compatible with Pocket Stable's existing 4x2 CSS sprite grid.
import {appearanceFor,morphologyFor} from './wildblood-profiles.js?v=02206';
// Keep the existing 4x2 logical sprite grid, but retain three times the source detail.
const R=4,W=96*R,H=80*R, PAD=48*R, SX=W+PAD*2,SY=H+PAD*2;
const ROOT=new URL('./wildblood/',import.meta.url);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const stableHash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const makeCanvas=(width,height)=>{const c=document.createElement('canvas');c.width=width;c.height=height;return c;};
const readImage=url=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Could not load '+url));image.src=url;});
const url=f=>new URL(f+'?v=02206',ROOT).href;
let loading;
export function loadWildbloodAtlas(){
  const read=async(name)=>{
    const manifest=await fetch(url(name)).then(r=>{if(!r.ok)throw Error('Atlas metadata unavailable');return r.json();});
    const [bodies,traits]=await Promise.all([readImage(url(manifest.bodies.file)),readImage(url(manifest.traits.file))]);
    return {manifest,bodies,traits,partCache:new Map()};
  };
  return loading??=read('storybook-atlas.json').catch(async error=>{
    console.warn('Storybook atlas unavailable; using compatibility atlas.',error);
    const atlas=await read('wildblood_atlas.json'),m=atlas.manifest,scale=4/3,point=p=>p.map(v=>Math.round(v*scale));
    for(const family of Object.values(m.bodies.frames))for(const f of Object.values(family)){
      f.bounds=point(f.bounds);f.anchors=Object.fromEntries(Object.entries(f.anchors).map(([k,v])=>[k,point(v)]));
      f.neckline=f.neckline?.map(point);f.eye=f.eye&&point(f.eye);
    }
    m.bodyBaseline=Math.round(m.bodyBaseline*scale);m.partScale=scale;
    return atlas;
  });
}
function mix(a,b,w){return a.map((c,i)=>Math.round(c*(1-w)+b[i]*w));}
const lum=(d,i)=>d[i]; // Packed atlas source is strictly grayscale.
const INK=[43,35,32];
// A single, source-contour ink treatment. Never add a second outline or a
// bright inner border: the original silhouette and internal shading are kept.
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
  // Sample real adjacent coat shading, not an artificial white rim. Remove
  // only the old edge-connected ink beyond the target stroke.
  const edgeFill=new Uint8Array(n);
  for(let k=0;k<n;k++)if(oldEdge[k]&&dist[k]>2.4){
    const x=k%w,y=(k/w)|0;let best=Infinity,acc=0,weight=0;
    for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){
      const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;
      const j=yy*w+xx,r=dx*dx+dy*dy;
      if(dist[j]<=dist[k]||oldEdge[j]||d[j*4]<125||r>36)continue;
      if(r<best){best=r;acc=0;weight=0;}if(r===best){acc+=d[j*4];weight++;}
    }
    if(weight)edgeFill[k]=Math.round(acc/weight);
  }
  const geometry={dist,oldEdge,edgeFill};atlas.inkCache.set(key,geometry);return geometry;
}
function recolor(d,i,color,geometry,lumOverride){
  const k=i/4,depth=geometry.dist[k];let v=lumOverride??lum(d,i);
  if(geometry.edgeFill[k]&&lumOverride==null)v=geometry.edgeFill[k];
  // Values around 202 are the animal's genetic base coat, rather than treating
  // every gray pixel as black mixed into the coat. Bright highlights preserve
  // the painted volumes on the new white sources.
  const shadow=mix(color,INK,.48),highlight=mix(color,[255,248,235],.32);
  let col=v<112?mix(INK,shadow,clamp((v-45)/67,0,1)):v<202?mix(shadow,color,(v-112)/90):mix(color,highlight,clamp((v-202)/48,0,1));
  const stroke=clamp((2.65-depth)/.9,0,1);
  col=mix(col,INK,stroke);
  for(let j=0;j<3;j++)d[i+j]=col[j];
}
const random=(s,i)=>{let x=(s^Math.imul(i+1,0x9e3779b1))>>>0;x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);return ((x^x>>>16)>>>0)/4294967296;};
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const blend=(a,b,t)=>a+(b-a)*t;
const axis=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.max(1,Math.hypot(dx,dy));return {x:a[0],y:a[1],dx:dx/l,dy:dy/l,l};};
const along=(x,y,a)=>((x-a.x)*a.dx+(y-a.y)*a.dy)/a.l;
const across=(x,y,a)=>(y-a.y)*a.dx-(x-a.x)*a.dy;
function poseGeometry(f){
  const a=f.anchors,torso=axis(a.rump,a.shoulder),neck=axis(a.shoulder,a.crown);
  const half=Math.max(10,-across(...a.back,torso));
  const rear=axis(a.rump,a.hoofRear),front=axis(a.shoulder,a.hoofFront);
  return {a,torso,neck,half,rear,front};
}
function bodyCoordinates(x,y,f,g){
  const {a,torso,neck,half,rear,front}=g,b=f.bounds;
  const u=along(x,y,torso),v=across(x,y,torso)/half,n=along(x,y,neck),nw=across(x,y,neck)/half;
  const rd=Math.abs(across(x,y,rear)),fd=Math.abs(across(x,y,front));
  const isRear=rd<fd,legAxis=isRear?rear:front,lt=along(x,y,legAxis),lv=across(x,y,legAxis)/half;
  const neckWeight=smooth(.05,.42,n)*smooth(.62,.96,u);
  const legWeight=smooth(.68,1.13,v)*(1-neckWeight);
  const headWeight=smooth(.77,1.0,n)*smooth(-.15,.25,(x-a.crown[0])/Math.max(14,(a.chin[1]-a.crown[1])));
  const headX=(x-a.crown[0])/Math.max(12,a.chin[1]-a.crown[1]),headY=(y-a.crown[1])/Math.max(12,a.chin[1]-a.crown[1]);
  const hoof=legWeight>.5&&lt>.91;
  return {u,v,neck:n,nw,leg:legWeight>.5,legWeight,neckWeight,headWeight,headX,headY,lt,lv,isRear,hoof,
    torso:u>-.12&&u<1.06&&v<.82&&v>-1.35,bodyX:(x-b[0])/b[2],bodyY:(y-b[1])/b[3]};
}
function patternPixel(p,pat,seed,base,pointColor,morph){
  const white=[248,248,248],dark=mix(pointColor,[26,26,29],.45),u=p.u/morph.patternScale,v=p.v;
  const tau=Math.PI*2,phaseSeed=random(seed,991)*.45;
  if(pat==='zebra'||pat==='grevy'){
    if(p.hoof)return dark;
    // Curved, tapered stripe paths on each anatomical surface. The rump
    // wraps around the haunch; the mane/neck and limbs follow their own axes.
    const density=clamp((pat==='grevy'?12:7.5)*morph.patternDensity/morph.patternScale,4.5,19);
    const hip=1-smooth(.02,.43,p.u);
    const trunk=(p.u+.016*Math.sin(v*2.6+5*p.u+phaseSeed)+(.024+.050*hip)*v*v-.037*v*(1-p.u))*density+phaseSeed;
    const neckPhase=p.neck*(pat==='grevy'?9.2:6.5)*morph.patternDensity/morph.patternScale+.23*p.nw+.18*Math.sin(p.nw*2.4+p.neck*3)+phaseSeed;
    const legPhase=p.lt*(pat==='grevy'?6.7:5.2)*morph.patternDensity/morph.patternScale+.28*p.lv+.12*Math.sin(p.lv*2.8)+.2*(p.isRear?1:0)+phaseSeed;
    // Face sweeps from the brow toward the muzzle instead of horizontal bars.
    const facePhase=(p.headX+.43*p.headY+.13*Math.sin(p.headY*3.4))*4.0*morph.patternDensity/morph.patternScale+phaseSeed;
    const stripe=(phase,width)=>smooth(width-.09,width+.09,Math.sin(phase*tau));
    const width=pat==='grevy'?.21:.02;
    let mask=stripe(trunk,width+.08*Math.sin(trunk*.91));
    mask=blend(mask,stripe(neckPhase,width),p.neckWeight);
    mask=blend(mask,stripe(legPhase,width),p.legWeight);
    mask=blend(mask,stripe(facePhase,width+.08),p.headWeight);
    const muzzle=smooth(.76,1.12,p.headX)*smooth(.23,.60,p.headY);
    return mix(mix(white,dark,mask),dark,muzzle*.87);
  }
  if(pat==='okapi'){
    if(p.hoof)return dark;
    const haunch=(1-smooth(.19,.55,p.u))*smooth(-.26,.5,v);
    const mask=smooth(-.1,.12,Math.sin((p.lt*7.3+.3*p.lv+.22*Math.sin(v*2.6)+phaseSeed)*tau));
    return mix(base,mix(dark,white,mask),Math.max(haunch,p.legWeight*(p.isRear?1:.55)));
  }
  if(pat==='kudu'){
    // Narrow pale flank marks start at the topline and taper above the belly.
    // No stripes on the legs, head, or neck, even on other hybrid body shapes.
    if(!p.torso||p.u<.04||p.u>.90||v>.66||v< -1.3)return base;
    const density=clamp(7.5*morph.patternDensity/morph.patternScale,4.5,11);
    const phase=(p.u+.053*Math.sin((v+.45)*2.1)+.015*Math.sin(p.u*17+phaseSeed))*density+phaseSeed;
    const index=Math.round(phase),d=Math.abs(phase-index);
    const bottom=.31+.30*random(seed,index+500),tip=smooth(-1.35,-.85,v)*(1-smooth(bottom-.25,bottom,v));
    const taper=.085*tip*(.78+.38*random(seed,index+300));
    const m=(1-smooth(Math.max(0,taper-.035),taper+.035,d))*Math.min(1,tip*2);
    return mix(base,white,m);
  }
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
  const outline=inkGeometry(atlas,'body:'+f.cell.join(','),d,W,H),geometry=poseGeometry(f),eye=f.eye;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=(y*W+x)*4;if(!d[i+3])continue;
    let p=bodyCoordinates(x,y,f,geometry),color=base;
    if(p.leg)color=mix(color,points,clamp((p.bodyY-.65)*2,.0,.75));
    if(profile.pattern)color=patternPixel(p,profile.pattern,seed,color,points,morph);
    // Preserve existing roan and dapple genetics without adding a separate colored atlas.
    // Finer, softer flecks rather than the old noisy blocks of bright pixels.
    const grain=Math.floor(x/2)+Math.floor(y/2)*Math.ceil(W/2);
    if(!profile.pattern&&p.torso&&horse.coat?.endsWith('Roan')&&random(seed,grain)>.72)color=mix(color,[236,236,236],.16);
    if(!profile.pattern&&p.torso&&horse.coat==='Dapple Gray'&&random(seed,grain)>.90)color=mix(color,[238,238,238],.22);
    // Clear the source eye's dark ring and replace with a small warm,
    // softly almond-shaped eye. Patterns remain underneath rather than
    // painting stripes across the iris.
    let eyeErase=0,eyeDraw=0,ex=0,ey=0;
    if(eye){
      const [cx,cy,rx,ry]=eye;ex=(x-cx)/Math.max(3.1,rx);ey=(y-cy)/Math.max(2.5,ry);
      const clear=(ex/1.35)**2+(ey/1.35)**2;eyeErase=(1-smooth(.88,1.12,clear));
      eyeDraw=1-smooth(.83,1.14,(ex*1.01)**2+(ey*1.30+.05*ex)**2);
    }
    const original=lum(d,i),storybook=atlas.manifest.version==='storybook-realism-1';
    recolor(d,i,color,outline,!storybook&&eyeErase>.01?Math.round(blend(original,224,eyeErase)):undefined);
    if(storybook&&eyeErase>.01&&original<125){const natural=mix([36,25,22],[154,122,91],clamp((original-22)/115,0,1));for(let j=0;j<3;j++)d[i+j]=Math.round(blend(d[i+j],natural[j],eyeErase));}
    if(!storybook&&eyeDraw>0){
      const iris=mix([43,31,26],[105,70,46],clamp(.2+ey*.42,0,.68));
      const glint=Math.pow(clamp(1-Math.hypot(ex+.30,ey+.34)*2.8,0,1),1.3);
      const eyeColor=mix(iris,[239,222,192],glint*.76);
      for(let j=0;j<3;j++)d[i+j]=Math.round(blend(d[i+j],eyeColor[j],eyeDraw));
    }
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
  if(pose==='run'&&part.group==='ears'&&!name.endsWith('-back'))rotation=-38;
  if(pose==='stride'&&part.group==='tail')rotation=9;
  if(pose==='swim'&&part.group==='tail')rotation=25;
  if(part.group==='wing'&&pose==='run')rotation=5;
  ctx.save();ctx.translate(PAD+anchor[0],PAD+anchor[1]);ctx.rotate(rotation*Math.PI/180);
  scale*=(atlas.manifest.partScale||1)*traitGene(part,morph,name);ctx.scale(scale,scale);ctx.imageSmoothingEnabled=false;ctx.drawImage(im,-part.pivot[0],-part.pivot[1]);ctx.restore();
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
  const depth=(long?clamp(width/im.width,.92,1.65)*1.15:clamp(width/im.width,.80,1.45))*scale*morph.maneLength;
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
    const earType=manifest.traits.parts[profile.ears],earState=pose==='run'||pose==='jump'?'back':'upright',ears=earType?.poses?.[earState]||earType,naturalHead=profile.head&&(!magicHorn||profile.dualHorns)?profile.head:null;
    // Back layers first, then the actual body; paint masks are clipped to the white body silhouette.
    draw(profile.hump,base);draw(profile.tail,points);
    if(ears?.far)drawPart(ctx,atlas,warp.frame,ears.far,mix(base,INK,.12),pose,scale*.86,'earFar',morph);
    warp.paint(ctx,tintedBody(atlas,f,horse,profile,base,points,seed,morph));
    if(profile.feathering){draw(profile.feathering,points,'hoofRear');draw(profile.feathering,points,'hoofFront');}
    draw(profile.ruff,base);draw(profile.beard,points);
    draw(magicWing,mix(base,[248,248,248],.32),'wingRoot');
    drawMane(ctx,atlas,warp.frame,profile.mane,points,scale,morph);
    // Natural horns grow at the poll; a magical horn grows forward on the
    // forehead. Only the rare dual-expression phenotype draws both sets.
    if(naturalHead)drawPart(ctx,atlas,warp.frame,naturalHead,antlerColor,pose,scale*(magicHorn?.82:1),'naturalHorn',morph);
    if(ears?.near)draw(ears.near,base,'earNear');else draw(profile.ears,base);
    if(magicHorn)drawPart(ctx,atlas,warp.frame,'unicorn-horn',hornColor,pose,scale*(naturalHead?.84:1),'magicHorn',morph);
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
