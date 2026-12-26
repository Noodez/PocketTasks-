// Compose neutral source illustrations with shared pose-space anatomy.
// Outputs a 4x4 game atlas; existing 4x2 art remains a loading fallback.
import {appearanceFor,morphologyFor,renderMorphologyFor,heightFor} from './wildblood-profiles.js?v=02210';
// Keep the existing 4x2 logical sprite grid, but retain three times the source detail.
import {bodyRig} from './anatomy-rig.js?v=02210';
import {POSE_ORDER,LEGACY_POSE} from './motion.js?v=02210';
const R=4,W=96*R,H=80*R, PAD=48*R, SX=W+PAD*2,SY=H+PAD*2;
const ROOT=new URL('./wildblood/',import.meta.url);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const stableHash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const makeCanvas=(width,height)=>{if(typeof document==='undefined'&&typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(width,height);const c=document.createElement('canvas');c.width=width;c.height=height;return c;};
const readImage=url=>typeof Image==='undefined'?fetch(url).then(r=>{if(!r.ok)throw Error('Could not load '+url);return r.blob();}).then(blob=>createImageBitmap(blob)):new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Could not load '+url));image.src=url;});
const url=f=>new URL(f+'?v=02210',ROOT).href;
let manifestLoading,legacyLoading;
const familiesLoading=new Map();
const manifestRead=name=>fetch(url(name)).then(r=>{if(!r.ok)throw Error('Atlas metadata unavailable');return r.json();});
export function loadWildbloodAtlas(family='standard-equine'){
 if(familiesLoading.has(family))return familiesLoading.get(family);
 manifestLoading??=manifestRead('anatomy-atlas.json').then(async manifest=>({manifest,traits:await readImage(url(manifest.traits.file)),partCache:new Map(),inkCache:new Map()}));
 const promise=manifestLoading.then(async shared=>{
  const file=shared.manifest.bodies.files[family]||shared.manifest.bodies.files['standard-equine'];
  return {...shared,bodies:await readImage(url(file)),inkCache:new Map()};
 }).catch(async error=>{
  console.warn('Anatomical atlas unavailable; using compatibility atlas.',error);
  legacyLoading??=manifestRead('storybook-atlas.json').then(async manifest=>({manifest,bodies:await readImage(url(manifest.bodies.file)),traits:await readImage(url(manifest.traits.file)),partCache:new Map()}));
  return legacyLoading;
 });
 familiesLoading.set(family,promise);return promise;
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
function recolor(d,i,color,geometry,lumOverride,natural=false){
  const k=i/4;let v=lumOverride??lum(d,i);
  if(natural){for(let j=0;j<3;j++){const c=color[j],shadow=c*.52+INK[j]*.48,hi=c*.68+[255,248,235][j]*.32;d[i+j]=v<112?INK[j]+(shadow-INK[j])*clamp((v-45)/67,0,1):v<202?shadow+(c-shadow)*(v-112)/90:c+(hi-c)*clamp((v-202)/48,0,1);}return;}
  const depth=geometry.dist[k];
  if(!natural&&geometry.edgeFill[k]&&lumOverride==null)v=geometry.edgeFill[k];
  // Values around 202 are the animal's genetic base coat, rather than treating
  // every gray pixel as black mixed into the coat. Bright highlights preserve
  // the painted volumes on the new white sources.
  const shadow=mix(color,INK,.48),highlight=mix(color,[255,248,235],.32);
  let col=v<112?mix(INK,shadow,clamp((v-45)/67,0,1)):v<202?mix(shadow,color,(v-112)/90):mix(color,highlight,clamp((v-202)/48,0,1));
  const stroke=natural?0:clamp((1.95-depth)/.9,0,1);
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
    if(!p.torso)return base;
    const blanket=pat==='appaloosa',edge=.52+.10*Math.sin(v*4.1+phaseSeed)+.035*Math.sin(v*9.2+1.5);
    if(blanket&&p.u>edge+.12)return base;
    const field=blanket?1-smooth(edge-.10,edge+.10,p.u):1;
    let spot=0;
    for(let r=0;r<(blanket?4:3);r++)for(let c=0;c<(blanket?7:9);c++){
      const i=r*11+c,limit=blanket?.57:.91;
      const cx=.04+(c+.05+.90*random(seed,i*3))/(blanket?7:9)*limit;
      const cy=-1.20+(r+.10+.8*random(seed,i*3+1))*(blanket?.47:.45);
      const rx=(blanket?.022:.025)+.018*random(seed,i*3+2),ry=rx*(2.8+.55*random(seed,700+i));
      const d=Math.hypot((p.u-cx)/rx,(v-cy)/ry);
      spot=Math.max(spot,1-smooth(.80,1.13,d));
    }
    if(blanket)return mix(mix(base,white,field*.91),dark,spot*field);
    return mix(base,white,spot*.89);
  }
  if(pat==='pinto'){
    // A few large irregular tobiano patches, rather than periodic white bars.
    // Use the same anatomical coordinates as the rest of the coat for every gait.
    const patch=(cx,cy,rx,ry,k)=>{
      const X=(p.u-cx)/rx,Y=(v-cy)/ry,a=Math.atan2(Y,X);
      const boundary=1+.14*Math.sin(a*3+random(seed,k)*tau)+.09*Math.cos(a*5+random(seed,k+1)*tau);
      return 1-smooth(boundary-.055,boundary+.055,Math.hypot(X,Y));
    };
    const rump=patch(.16,-.44,.21,.91,601),barrel=patch(.58,.1,.19,.78,607),shoulder=patch(.91,-.64,.16,.63,615);
    let mask=p.torso?Math.max(rump,barrel,shoulder):0;
    if(p.leg)mask=Math.max(mask,smooth(p.isRear?.64:.79,p.isRear?.73:.87,p.lt));
    if(p.neckWeight>.3)mask=Math.max(mask,(1-smooth(.20,.52,p.neck))*smooth(.24,.55,p.neckWeight)*(.75+.25*Math.sin(p.nw*1.6)));
    if(p.headWeight>.4)mask=Math.max(mask,(1-smooth(.13,.23,Math.abs(p.headX-.47)))*smooth(.15,.4,p.headY)*.94);
    if(p.hoof)mask=0;
    return mix(base,white,mask);
  }
  return base;
}
function tintedBody(atlas,f,horse,profile,base,points,seed,morph){
  const c=makeCanvas(W,H),ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
  ctx.drawImage(atlas.bodies,...f.cell,0,0,W,H);
  const im=ctx.getImageData(0,0,W,H),d=im.data;
  const outline=atlas.manifest.version==='anatomy-rig-1'?null:inkGeometry(atlas,'body:'+f.cell.join(','),d,W,H),geometry=poseGeometry(f),eye=f.eye;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=(y*W+x)*4;if(!d[i+3])continue;
    let p=bodyCoordinates(x,y,f,geometry),color=base;
    if(p.leg)color=mix(color,points,clamp((p.bodyY-.65)*2,.0,.75));
    if(profile.pattern)color=patternPixel(p,profile.pattern,seed,color,points,morph);
    // Preserve existing roan and dapple genetics without adding a separate colored atlas.
    // Finer, softer flecks rather than the old noisy blocks of bright pixels.
    const grain=Math.floor(x/2)+Math.floor(y/2)*Math.ceil(W/2);
    if(!profile.pattern&&p.torso&&horse.coat?.endsWith('Roan')&&random(seed,grain)>.72)color=mix(color,[236,236,236],.16);
    if(!profile.pattern&&p.torso&&horse.coat==='Dapple Gray'){
      const gx=p.u*9,gy=p.v*3.5;let spot=0;
      for(let i=Math.floor(gx)-1;i<=Math.floor(gx)+1;i++)for(let j=Math.floor(gy)-1;j<=Math.floor(gy)+1;j++){
        const k=i*507+j*39+3400,dx=gx-i-random(seed,k),dy=gy-j-random(seed,k+1);
        spot=Math.max(spot,1-smooth(.14,.46,Math.hypot(dx,dy)));
      }
      color=mix(color,[240,237,231],spot*.30);
    }
    // Clear the source eye's dark ring and replace with a small warm,
    // softly almond-shaped eye. Patterns remain underneath rather than
    // painting stripes across the iris.
    let eyeErase=0,eyeDraw=0,ex=0,ey=0;
    if(eye){
      const [cx,cy,rx,ry]=eye;ex=(x-cx)/Math.max(3.1,rx);ey=(y-cy)/Math.max(2.5,ry);
      const clear=(ex/1.35)**2+(ey/1.35)**2;eyeErase=(1-smooth(.88,1.12,clear));
      eyeDraw=1-smooth(.83,1.14,(ex*1.01)**2+(ey*1.30+.05*ex)**2);
    }
    const original=lum(d,i),natural=atlas.manifest.version==='anatomy-rig-1',storybook=natural||atlas.manifest.version==='storybook-realism-1';
    recolor(d,i,color,outline,!storybook&&eyeErase>.01?Math.round(blend(original,224,eyeErase)):undefined,natural);
    if(storybook&&eyeErase>.01&&original<135){const natural=mix([36,25,22],[154,122,91],clamp((original-22)/115,0,1));for(let j=0;j<3;j++)d[i+j]=Math.round(blend(d[i+j],natural[j],eyeErase));}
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
  const im=ctx.getImageData(0,0,w,h),outline=p.nativeScale?null:inkGeometry(atlas,'part:'+name,im.data,w,h);
  for(let i=0;i<im.data.length;i+=4)if(im.data[i+3]){
    recolor(im.data,i,color,outline,undefined,Boolean(p.nativeScale));
    if(p.nativeScale&&p.group==='ears'){
     const y=Math.floor(i/4/w),fade=1-.82*smooth(h*.84,h-1,y);im.data[i+3]=Math.round(im.data[i+3]*fade);
    }
  }ctx.putImageData(im,0,0);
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
  if(pose.startsWith('jump')&&['tail','wing'].includes(part.group))rotation=10;
  if(pose.startsWith('run')&&part.group==='tail')rotation=20;
  if(pose.startsWith('run')&&part.group==='ears'&&!name.endsWith('-back'))rotation=-38;
  if(pose.startsWith('trot')&&part.group==='tail')rotation=10;
  if(pose.startsWith('swim')&&part.group==='tail')rotation=20;
  if(part.group==='wing'&&pose.startsWith('run'))rotation=5;
  ctx.save();ctx.translate(PAD+anchor[0],PAD+anchor[1]);ctx.rotate(rotation*Math.PI/180);
  scale*=(atlas.manifest.partScale||1)*(part.nativeScale||1)*traitGene(part,morph,name);ctx.scale(scale,scale);ctx.imageSmoothingEnabled=true;ctx.drawImage(im,-part.pivot[0],-part.pivot[1]);ctx.restore();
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
  const fresh=atlas.manifest.version==='anatomy-rig-1', rootFraction=name==='upright-mane'?.96:name==='short-mane'?(fresh?.42:.88):(fresh?.35:.50);
  const start=Math.round(first[0]-(long?R*1.6:R*.45)),end=Math.round(last[0]+R*.5);
  const width=Math.max(2,end-start+1);
  const depth=fresh?clamp(width/im.width,.25,.70)*(long?1.04:.76)*scale*clamp(morph.maneLength,.7,1.3):(long?clamp(width/im.width,.92,1.65)*1.15:clamp(width/im.width,.80,1.45))*scale*morph.maneLength;
  function crest(x){
    let j=0;while(j<path.length-2&&path[j+1][0]<x)j++;
    const a=path[j],b=path[j+1],q=clamp((x-a[0])/Math.max(1,b[0]-a[0]),0,1);
    return a[1]+q*(b[1]-a[1]);
  }
  if(!fresh){
    ctx.save();ctx.imageSmoothingEnabled=false;
    for(let dx=0;dx<width;dx++){
     const sx=Math.min(im.width-1,Math.floor((dx+.5)*im.width/width)),[lo,hi]=edges[sx];if(hi<lo)continue;
     const root=lo+(hi-lo)*rootFraction,y=crest(start+dx)+R-root*depth;
     ctx.drawImage(im,sx,0,1,im.height,PAD+start+dx,PAD+Math.round(y),1,Math.max(1,Math.round(im.height*depth)));
    }ctx.restore();return;
  }
  // Resample the entire hair illustration first, then apply a smoothly varying
  // root displacement. Do not independently scale/twist individual locks.
  const height=Math.max(1,Math.round(im.height*depth)),ribbon=makeCanvas(width,height),rc=ribbon.getContext('2d');
  rc.imageSmoothingEnabled=true;rc.drawImage(im,0,0,width,height);
  const offset=[];
  for(let dx=0;dx<width;dx++){
    const sx=Math.min(im.width-1,Math.floor((dx+.5)*im.width/width)),win=Math.max(4,Math.floor(im.width*.055));
    let root=0,weight=0,crestY=0,crestWeight=0;
    for(let k=-win;k<=win;k++){
      const i=clamp(sx+k,0,im.width-1),[lo,hi]=edges[i];if(hi<lo)continue;
      const w=1-Math.abs(k)/(win+1);root+=(lo+(hi-lo)*rootFraction)*w;weight+=w;
    }
    for(let k=-5;k<=5;k++){const w=6-Math.abs(k);crestY+=crest(start+clamp(dx+k,0,width-1))*w;crestWeight+=w;}
    const t=dx/Math.max(1,width-1),overlap=R*(long?1.6:1.0)*(1-.45*t);
    offset.push(crestY/crestWeight+overlap-(weight?root/weight:im.height*.5)*depth);
  }
  ctx.save();ctx.imageSmoothingEnabled=true;
  for(let dx=0;dx<width;dx++){
    let y=0,n=0;for(let k=-4;k<=4;k++){y+=offset[clamp(dx+k,0,width-1)]*(5-Math.abs(k));n+=5-Math.abs(k);}
    ctx.drawImage(ribbon,dx,0,1,height,PAD+start+dx,PAD+Math.round(y/n),1,height);
  }
  ctx.restore();
}
function bounds(c){
  const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
  let left=c.width,right=-1,top=c.height,bottom=-1;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>100){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  return {left,right,top,bottom};
}
// Resolve every attachment against the actual deformed coat, not against a
// bounding box. Roots are embedded into the body by a few source pixels.
function contactFrame(f,body){
 const {width:w,height:h}=body,d=body.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
 const solid=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&d[(y*w+x)*4+3]>180;
 const inside=(x,y,r)=>solid(x,y)&&solid(x-r,y)&&solid(x+r,y)&&solid(x,y-r)&&solid(x,y+r);
 const snap=(p,embed=3,max=24)=>{
  const x=Math.round(PAD+p[0]),y=Math.round(PAD+p[1]);
  let best=Infinity,result=p;
  for(let dy=-max;dy<=max;dy++)for(let dx=-max;dx<=max;dx++){
   const score=dx*dx+dy*dy;if(score>=best||score>max*max)continue;
   if(inside(x+dx,y+dy,embed)){best=score;result=[x+dx-PAD,y+dy-PAD];}
  }return result;
 };
 const anchors={...f.anchors};
 for(const k of ['earNear','earFar','crown','naturalHorn','magicHorn','rump','wingRoot','chin']){
  if(!anchors[k])continue;const [x,y]=anchors[k];anchors[k]=snap([x+(k==='rump'?3:0),y+(k==='wingRoot'?3:0)],k==='wingRoot'?6:3,10);
 }
 // Keep the mane's crest on the coat even when a long neck is inherited.
 const neckline=f.neckline?.map(([px,py])=>{
  const x=Math.round(px+PAD),y=Math.round(py+PAD);
  let best=Infinity,actual=py;
  for(let dy=-13;dy<=13;dy++)if(solid(x,y+dy)&&!solid(x,y+dy-2)&&Math.abs(dy)<best){best=Math.abs(dy);actual=y+dy-PAD;}
  return [px,actual];
 }).sort((a,b)=>a[0]-b[0]);
 return {...f,anchors,neckline};
}
export function composeWildblood(atlas,horse,base,points,{previewOnly=false,diagnostics=null}={}){
  const profile=appearanceFor(horse),family=atlas.manifest.bodies.frames[profile.body]?profile.body:'standard-equine';
  const fresh=atlas.manifest.version==='anatomy-rig-1',morph=fresh?renderMorphologyFor(horse,family):morphologyFor(horse);
  const seed=Number.isInteger(horse.appearance?.patternSeed)?horse.appearance.patternSeed:stableHash(horse.id||horse.breed||'Pocket Stable');
  const {manifest}=atlas,frames=[],scale=sizes[family]??1,magicHorn=horse.type==='Alicorn'||horse.type==='Unicorn';
  const magicWing=horse.type==='Alicorn'?'alicorn-wing':horse.type==='Pegasus'?'pegasus-wing':null;
  const antlerColor=[193,184,167],hornColor=[242,235,214];
  const earColor=['zebra','grevy'].includes(profile.pattern)?mix([239,235,228],points,.20):base;
  const baseline=manifest.bodyBaseline+PAD, center=W/2+PAD;
  let ext={left:0,right:0,above:0,below:0};
  const poseCache=new Map();
  for(const id of previewOnly?['stand']:POSE_ORDER){
    const pose=manifest.gamePoseMap[id]||manifest.gamePoseMap[LEGACY_POSE[id]]||'stand';
    const earState=pose.startsWith('run')||pose.startsWith('jump')||id==='runC'?'back':'upright',key=pose+'/'+earState;
    if(poseCache.has(key)){const cached=poseCache.get(key);frames.push(cached.canvas);if(diagnostics)diagnostics.frames[id]=cached.info;continue;}
    const f=manifest.bodies.frames[family][pose],c=makeCanvas(SX,SY),ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=true;
    const warp=fresh?bodyRig(f,morph,profile,W,H,PAD):makeWarp(f,morph);
    const bodyCanvas=makeCanvas(SX,SY),bodyCtx=bodyCanvas.getContext('2d',{willReadFrequently:true});
    warp.paint(bodyCtx,tintedBody(atlas,f,horse,profile,base,points,seed,morph));
    const attached=fresh?contactFrame(warp.frame,bodyCanvas):warp.frame;
    const rejected=[];
    const layer=makeCanvas(SX,SY),lc=layer.getContext('2d',{willReadFrequently:true});
    const bodyPixels=bodyCtx.getImageData(0,0,SX,SY).data;
    // Validate real opaque contact, not just metadata. An uncalibrated feature
    // is omitted rather than placed at an arbitrary nearby point.
    function safeLayer(name,paint,threshold=.008){
      if(!name)return;
      lc.clearRect(0,0,SX,SY);paint(lc);
      const data=lc.getImageData(0,0,SX,SY).data;let count=0,overlap=0;
      for(let i=3;i<data.length;i+=4)if(data[i]>110){count++;if(bodyPixels[i]>110)overlap++;}
      if(count&&overlap>=Math.max(5,count*threshold))ctx.drawImage(layer,0,0);
      else rejected.push({name,overlap,count});
    }
    const draw=(name,col,anchor,extra=1)=>safeLayer(name,layerCtx=>drawPart(layerCtx,atlas,attached,name,col,pose,scale*extra,anchor,morph));
    const earType=manifest.traits.parts[profile.ears],ears=earType?.poses?.[earState]||earType,naturalHead=profile.head&&(!magicHorn||profile.dualHorns)?profile.head:null;
    // Hump/ruff/feathering live inside the body deformation; never overlaid.
    if(!fresh)draw(profile.hump,base);draw(profile.tail,points);
    if(fresh&&profile.beard)draw(profile.beard,points,'chin',.63);
    if(ears?.far)draw(ears.far,mix(earColor,INK,.12),'earFar',.82);
    ctx.drawImage(bodyCanvas,0,0);
    if(!fresh){if(profile.feathering){draw(profile.feathering,points,'hoofRear');draw(profile.feathering,points,'hoofFront');}draw(profile.ruff,base);draw(profile.beard,points);}
    // Wings sit inside the shoulder contact, hair follows the transformed crest.
    draw(magicWing,mix(base,[248,248,248],.32),'wingRoot');
    safeLayer(profile.mane,layerCtx=>drawMane(layerCtx,atlas,attached,profile.mane,points,scale,morph),.025);
    if(fresh&&['long-mane','curly-mane'].includes(profile.mane))draw('forelock',points,'crown',.62);
    if(naturalHead)draw(naturalHead,antlerColor,'naturalHorn',magicHorn?.82:1);
    if(ears?.near)draw(ears.near,earColor,'earNear');else draw(profile.ears,earColor);
    if(magicHorn)draw('unicorn-horn',hornColor,'magicHorn',naturalHead?.84:1);
    const info={sourcePose:pose,earState,sourceCell:f.cell,anchors:attached.anchors,neckline:attached.neckline,rejected};
    if(diagnostics){diagnostics.frames??={};diagnostics.frames[id]=info;}
    frames.push(c);poseCache.set(key,{canvas:c,info});const q=bounds(c);
    ext.left=Math.max(ext.left,center-q.left);ext.right=Math.max(ext.right,q.right-center);
    ext.above=Math.max(ext.above,baseline-q.top);ext.below=Math.max(ext.below,q.bottom-baseline);
  }
  const outputBaseline=70*R;
  const safetyFit=Math.min(1,(W/2-4*R)/Math.max(1,Math.max(ext.left,ext.right)),(outputBaseline-4*R)/Math.max(1,ext.above),(H-outputBaseline-4*R)/Math.max(1,ext.below));
  // A stable scale across all frames. The base's withers-to-ground height
  // defines its nominal physical size. The entire composite is resized, never
  // individual limbs or attachments. Exceptional wings/antlers may cap scale
  // to keep every pixel in the cell; the diagnostic reports this explicitly.
  const stand=manifest.bodies.frames[family][manifest.gamePoseMap.stand||'stand'];
  const authoredHeight=Math.max(50,manifest.bodyBaseline-stand.anchors.back[1]);
  const nominalFit=heightFor(horse)*.80/authoredHeight;
  const fit=Math.min(safetyFit,nominalFit);
  if(diagnostics)Object.assign(diagnostics,{assetVersion:'paper-doll-preview-1',family,effectiveMorphology:morph,fit,nominalFit,heightCm:heightFor(horse),sizeCapped:fit+1e-6<nominalFit,sourcePadding:PAD,cell:[W,H]});
  const output=makeCanvas(previewOnly?W:W*4,previewOnly?H:H*4),ctx=output.getContext('2d');ctx.imageSmoothingEnabled=true;
  frames.forEach((frame,i)=>{
    const x=(i%4)*W+(W/2-center*fit),y=Math.floor(i/4)*H+(outputBaseline-baseline*fit);
    ctx.save();ctx.beginPath();ctx.rect((i%4)*W,Math.floor(i/4)*H,W,H);ctx.clip();
    ctx.drawImage(frame,Math.round(x),Math.round(y),Math.round(SX*fit),Math.round(SY*fit));ctx.restore();
  });
  return output;
}
