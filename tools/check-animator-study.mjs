import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
import {drawHorse,poseData} from '../horse/paper-doll-concepts/animator-study/horse-motion.js';
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clone=structuredClone;
for(const motion of ['trot','run']){
 const start=poseData(0,motion),end=poseData(1,motion);assert.deepEqual(start,end,'Loop must close');
 const expected=Object.fromEntries(start.legs.map(l=>[l.name,l.pts.slice(1).map((p,i)=>length(l.pts[i],p))]));let frames=0;
 for(let i=0;i<120;i++){
  const pose=poseData(i/120,motion);
  for(const l of pose.legs){for(let k=1;k<l.pts.length;k++)assert(Math.abs(length(l.pts[k-1],l.pts[k])-expected[l.name][k-1])<1e-6,'Segment length drift');
   if(l.contact)assert.equal(l.p[1],296,'Contact foot baseline');}
  if(motion==='trot'){assert.equal(pose.legs[0].contact,pose.legs[3].contact);assert.equal(pose.legs[1].contact,pose.legs[2].contact)}
  const c=createCanvas(500,370),ctx=c.getContext('2d');drawHorse(ctx,i/120,{motion});
  const {data}=ctx.getImageData(0,0,500,370);let minX=500,minY=370,maxX=-1,maxY=-1,active=new Uint8Array(500*370);
  for(let y=0;y<370;y++)for(let x=0;x<500;x++)if(data[(y*500+x)*4+3]>128){active[y*500+x]=1;minX=Math.min(x,minX);minY=Math.min(y,minY);maxX=Math.max(x,maxX);maxY=Math.max(y,maxY)}
  assert(minX>3&&minY>3&&maxX<496&&maxY<366,'Clipped sprite');
  let components=[];for(let k=0;k<active.length;k++){if(!active[k])continue;active[k]=0;let q=[k];for(let n=0;n<q.length;n++){const j=q[n],x=j%500,y=(j/500)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy,p=yy*500+xx;if(xx>=0&&xx<500&&yy>=0&&yy<370&&active[p]){active[p]=0;q.push(p)}}}components.push(q.length)}
  assert.equal(components.filter(n=>n>20).length,1,'Significant floating artwork');
  frames++;
 }console.log(motion+': '+frames+' frames, fixed bone lengths, loop closure, ground contacts and connected art.');
}
