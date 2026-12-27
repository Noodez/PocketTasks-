/* Pack complete-body neutral storybook sprites. The source illustrations are
 * kept unchanged. No detached ears, hair, hooves, necks or tails are assembled. */
const fs=require('fs'),path=require('path'),sharp=require('sharp');
const root=path.resolve(__dirname,'../horse/wildblood'),src=path.resolve(__dirname,'../../generated_images');
const W=384,H=320,base=280,old=JSON.parse(fs.readFileSync(path.join(root,'anatomy-atlas.json')));
const sources=JSON.parse(fs.readFileSync(path.join(__dirname,'whole-model-sources.json')));
const alloc=(w,h)=>({data:Buffer.alloc(w*h*4),w,h}),clamp=(p,a,b)=>Math.max(a,Math.min(b,p));
const names=['stand','walkA','walkB','walkC','runContact','runGather','runExtend','runTuck','jumpA','jumpB','swimA','swimB'];
async function decode(file){const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data,w:info.width,h:info.height};}
function components(im){
 const {w,h,data}=im,n=w*h,mark=new Uint8Array(n),q=new Int32Array(n),found=[];
 for(let k=0;k<n;k++)mark[k]=data[k*4+3]>35&&Math.min(...data.subarray(k*4,k*4+3))<238?1:0;
 for(let k=0;k<n;k++){if(mark[k]!==1)continue;let a=0,b=0,l=w,r=-1,t=h,bottom=-1;mark[k]=2;q[b++]=k;
  while(a<b){const z=q[a++],x=z%w,y=(z/w)|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bottom=Math.max(bottom,y);
   const visit=j=>{if(mark[j]===1){mark[j]=2;q[b++]=j;}};
   if(x>0)visit(z-1);if(x+1<w)visit(z+1);if(y>0)visit(z-w);if(y+1<h)visit(z+w);}
  if(b>400)found.push({x:l,y:t,w:r-l+1,h:bottom-t+1,area:b,cx:(l+r)/2,cy:(t+bottom)/2});}
 return found.sort((a,b)=>b.area-a.area);
}
function crop(im,box,pad=2){
 const x0=Math.max(0,box.x-pad),y0=Math.max(0,box.y-pad),w=Math.min(im.w-x0,box.w+2*pad),h=Math.min(im.h-y0,box.h+2*pad),out=alloc(w,h);
 for(let y=0;y<h;y++)im.data.copy(out.data,y*w*4,((y+y0)*im.w+x0)*4,((y+y0)*im.w+x0+w)*4);
 // Exterior flood-fill only: retain pale interior highlights and color-coded hair.
 const q=new Int32Array(w*h),seen=new Uint8Array(w*h);let a=0,b=0;
 function mark(k){if(k<0||k>=w*h||seen[k])return;const i=k*4;if(out.data[i+3]<50||Math.min(out.data[i],out.data[i+1],out.data[i+2])>=225){seen[k]=1;q[b++]=k;}}
 for(let x=0;x<w;x++){mark(x);mark((h-1)*w+x)}for(let y=0;y<h;y++){mark(y*w);mark(y*w+w-1)}
 while(a<b){const k=q[a++],x=k%w,y=k/w|0;if(x)mark(k-1);if(x+1<w)mark(k+1);if(y)mark(k-w);if(y+1<h)mark(k+w);}
 for(let k=0;k<w*h;k++){const i=k*4;if(seen[k])out.data.fill(0,i,i+4);else out.data[i+3]=255;}
 return out;
}
async function resize(im,w,h){return {data:await sharp(im.data,{raw:{width:im.w,height:im.h,channels:4}}).resize(w,h,{fit:'fill',kernel:'lanczos3'}).raw().toBuffer(),w,h};}
function blit(dst,im,x,y){for(let j=0;j<im.h;j++){if(j+y<0||j+y>=dst.h)continue;let l=Math.max(0,-x),r=Math.min(im.w,dst.w-x);im.data.copy(dst.data,((j+y)*dst.w+x+l)*4,(j*im.w+l)*4,(j*im.w+r)*4)}}
function bbox(im){let l=im.w,r=-1,t=im.h,b=-1;for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++)if(im.data[(y*im.w+x)*4+3]>=128){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}return [l,t,r-l+1,b-t+1]}
const px=(im,x,y)=>im.data.subarray((Math.round(y)*im.w+Math.round(x))*4,(Math.round(y)*im.w+Math.round(x))*4+4);
const solid=(im,x,y)=>x>=0&&x<im.w&&y>=0&&y<im.h&&px(im,x,y)[3]>150;
const warm=(im,x,y)=>{if(!solid(im,x,y))return false;const [r,g,b]=px(im,x,y);return r-b>14&&r>115&&g>90;};
function geometry(im,id){
 const bounds=bbox(im),[x,y,w,h]=bounds;
 const top=(xx,condition=solid)=>{for(let yy=y;yy<y+h;yy++)if(condition(im,xx,yy))return yy;return y+h;};
 const bottom=(xx)=>{for(let yy=y+h-1;yy>=y;yy--)if(solid(im,xx,yy))return yy;return y;};
 const headArea=[Math.round(x+w*.58),Math.round(y+h*.02),Math.round(x+w*.98),Math.round(y+h*.40)];
 // Eyes are small dark enclosed marks, unlike the outer contour.
 let eye=[x+w*.82,y+h*.17],best=-Infinity;
 for(let yy=headArea[1];yy<headArea[3];yy++)for(let xx=headArea[0];xx<headArea[2];xx++){
  if(!solid(im,xx,yy))continue;let [r,g,b]=px(im,xx,yy);if(r+g+b>330)continue;
  let enclosed=0,light=0;
  for(const [dx,dy] of [[5,0],[-5,0],[0,5],[0,-5],[4,4],[-4,-4],[-4,4],[4,-4]]){
   if(solid(im,xx+dx,yy+dy))enclosed++;const p=px(im,xx+dx,yy+dy);if(p[0]>140)light++;
  }
  if(enclosed<7||light<4)continue;
  const score=255-(r+g+b)/3+light*3-(xx-(x+w*.84))**2/(w*.18)**2*18-(yy-(y+h*.15))**2/(h*.20)**2*18;
  if(score>best){best=score;eye=[xx,yy]}
 }
 let headWidth=Math.max(20,(x+w-eye[0])*1.55),headDepth=Math.max(18,Math.min(h*.24,headWidth*.65));
 // Follow the painted forehead immediately forward of the eye, never the ear tips.
 const magicX=clamp(Math.round(eye[0]+headWidth*.13),x+3,x+w-3);
 let magicY=top(magicX,warm);if(magicY>eye[1])magicY=eye[1]-headDepth*.36;
 magicY=Math.max(magicY,eye[1]-headDepth*.65)+3;
 const naturalX=Math.round(eye[0]-headWidth*.27);
 let naturalY=top(naturalX,warm);naturalY=clamp(naturalY,eye[1]-headDepth*.71,eye[1]-4)+3;
 const crown=[naturalX,naturalY],magicHorn=[magicX,magicY];
 // Determine barrel center from the actual warm body, ignoring mane and tail.
 let coreX=Math.round(x+w*.48),coreY=top(coreX,warm);
 let shoulderX=Math.round(x+w*(['bactrian','llama','okapi'].includes(id)?.65:.64));
 let wingY=top(shoulderX,warm)+Math.max(10,h*.11);
 // In a long-necked pose, do not attach up the neck: embed in the barrel.
 wingY=Math.max(wingY,coreY+Math.max(10,h*.085));
 let wingRoot=[shoulderX,Math.round(wingY)];
 function snap(p,depth=4){let found=p,score=Infinity;for(let dy=-25;dy<=25;dy++)for(let dx=-25;dx<=25;dx++){const v=dx*dx+dy*dy;if(v>=score)continue;let xx=p[0]+dx,yy=p[1]+dy;if([[-depth,0],[depth,0],[0,-depth],[0,depth],[0,0]].every(([a,b])=>solid(im,xx+a,yy+b))){found=[xx,yy];score=v;}}return found;}
 wingRoot=snap(wingRoot,7);let shoulder=snap([shoulderX+Math.round(h*.025),Math.round(wingRoot[1]+h*.10)]);
 let rump=snap([Math.round(x+w*.32),Math.round(coreY+h*.16)]);
 let back=snap([coreX,Math.round(coreY+4)]);
 function hoof(a,b){let xx=a,yy=0;for(let i=a;i<=b;i++){let j=bottom(i);if(j>yy){xx=i;yy=j;}}return [xx,yy-2];}
 const anchors={crown,magicHorn,naturalHorn:[naturalX,naturalY],wingRoot,shoulder,rump,back,hoofRear:hoof(Math.floor(x+w*.07),Math.floor(x+w*.49)),hoofFront:hoof(Math.floor(x+w*.51),Math.floor(x+w-1)),chin:[eye[0]+headWidth*.28,eye[1]+headDepth*.65]};
 return {bounds,anchors,eye:[...eye,5,3],core:[coreX,coreY]};
}
const write=(im,name)=>sharp(im.data,{raw:{width:im.w,height:im.h,channels:4}}).webp({quality:94,alphaQuality:100,smartSubsample:true,effort:5}).toFile(path.join(root,name));
function sortRows(cs){let out=[],list=cs.slice(0,12).sort((a,b)=>a.cy-b.cy);if(list.length!==12)throw Error('Expected 12 animals, found '+list.length);for(let r=0;r<3;r++)out.push(...list.slice(r*4,r*4+4).sort((a,b)=>a.cx-b.cx));return out;}
async function pack(){
 const manifest={version:'whole-model-v1',cell:[W,H],bodyBaseline:base,models:{files:{},frames:{}},traits:structuredClone(old.traits),
 gamePoseMap:{forward:'stand',stand:'stand',idle:'stand',walk:'walkA',walkB:'walkB',walkC:'walkC',strideB:'walkB',stride:'runContact',run:'runExtend',runB:'runGather',runC:'runTuck',jump:'jumpA',jumpB:'jumpB',landing:'walkA',strokeA:'swimA',strokeB:'swimB'}};
 for(const [id,file] of Object.entries(sources.models)){
  const raw=await decode(path.join(src,file)),cs=sortRows(components(raw)),crops=cs.map(c=>crop(raw,c)),atlas=alloc(W*4,H*3);
  const scale=Math.min(209/crops[0].h,330/Math.max(...crops.map(c=>c.w)),278/Math.max(...crops.map(c=>c.h)));
  const pics=await Promise.all(crops.map(c=>resize(c,Math.round(c.w*scale),Math.round(c.h*scale))));
  // Fix scale for the entire gait. Align the trunk instead of changing scale
  // to fill the frame whenever the animal extends or tucks its legs.
  const stand=geometry(pics[0],id),standCoreY=base-pics[0].h+stand.core[1],frames={};
  for(let i=0;i<pics.length;i++){
   const im=pics[i],pose=names[i],local=geometry(im,id),cell=alloc(W,H);
   const isRun=pose.startsWith('run'),inWater=pose.startsWith('swim');
   const tx=Math.round(W*.49-local.core[0]),yGround=base-im.h;
   let ty=isRun?standCoreY-local.core[1]+(i===6?-7:i===7?-3:3):pose==='jumpB'?standCoreY-local.core[1]-15:yGround;
   if(inWater)ty=standCoreY-local.core[1]+35+(i===11?4:0);
   ty=clamp(Math.round(ty),5,H-im.h-4);
   blit(cell,im,clamp(tx,4,W-im.w-4),ty);
   const f=geometry(cell,id);f.cell=[(i%4)*W,Math.floor(i/4)*H,W,H];
   if(inWater)f.waterline=Math.round(f.anchors.shoulder[1]-3);
   frames[pose]=f;blit(atlas,cell,...f.cell);
  }
  const dest='whole-'+id+'.webp';manifest.models.files[id]=dest;manifest.models.frames[id]=frames;await write(atlas,dest);console.log(id,cs.map(c=>c.area).join(','));
 }
 const oldParts=await decode(path.join(root,old.traits.file)),newParts=await decode(path.join(src,sources.parts));
 const atlas=alloc(Math.max(oldParts.w,1250),oldParts.h+700);blit(atlas,oldParts,0,0);manifest.traits.file='whole-traits.webp';
 const regions=[
  ['pegasus-wing',0,.0,.307,.56,.92,.76,166],['alicorn-wing',.307,0,.405,.56,.94,.76,202],
  ['unicorn-horn',.74,0,.26,.55,.17,.94,65],
  ['whitetail-antlers',0,.57,.292,.43,.77,.94,105],
  ['moose-antlers',.31,.57,.37,.43,.74,.94,145],
  ['kudu-horns',.70,.57,.30,.43,.71,.94,105]
 ];
 for(let i=0;i<regions.length;i++){
  const [name,x,y,w,h,ax,ay,target]=regions[i],r=crop(newParts,{x:Math.round(newParts.w*x),y:Math.round(newParts.h*y),w:Math.round(newParts.w*w),h:Math.round(newParts.h*h)},0),bb=bbox(r),im=crop(r,{x:bb[0],y:bb[1],w:bb[2],h:bb[3]},1);
  const scale=Math.min(385/im.w,330/im.h),pic=await resize(im,Math.round(im.w*scale),Math.round(im.h*scale)),px=(i%3)*410,py=oldParts.h+Math.floor(i/3)*345;
  blit(atlas,pic,px,py);manifest.traits.parts[name]={...manifest.traits.parts[name],rect:[px,py,pic.w,pic.h],pivot:[Math.round(pic.w*ax),Math.round(pic.h*ay)],nativeScale:target/Math.max(pic.w,pic.h),wholePart:true};
 }
 await write(atlas,manifest.traits.file);fs.writeFileSync(path.join(root,'whole-model-atlas.json'),JSON.stringify(manifest));
}
pack().catch(e=>{console.error(e);process.exit(1)});
