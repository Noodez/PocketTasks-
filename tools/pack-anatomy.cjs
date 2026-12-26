/* Pack the approved Storybook sheets into game atlases. Raw artwork stays unchanged. */
const fs=require('fs'),path=require('path'),sharp=require('sharp');
const root=path.resolve(__dirname,'../horse/wildblood'),src=path.resolve(__dirname,'../../generated_images');
const old=JSON.parse(fs.readFileSync(path.join(root,'wildblood_atlas.json')));
const W=384,H=320,base=292;
const families=Object.keys(old.bodies.frames);
const sources=JSON.parse(fs.readFileSync(path.join(__dirname,'anatomy-sources.json')));
const poses=['stand','walkA','walkB','walkC','trotA','trotB','runA','runB','jumpA','jumpB','swimA','swimB'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const alloc=(w,h)=>({data:Buffer.alloc(w*h*4),w,h});
const gray=(r,g,b)=>Math.round(.2126*r+.7152*g+.0722*b);
async function decode(file){
 const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data,w:info.width,h:info.height};
}
function components(im){
 const {w,h,data}=im,n=w*h,mark=new Uint8Array(n),q=new Int32Array(n),found=[];
 for(let k=0;k<n;k++){const i=k*4;mark[k]=data[i+3]>35&&Math.min(data[i],data[i+1],data[i+2])<244?1:0;}
 for(let k=0;k<n;k++){if(mark[k]!==1)continue;let a=0,b=0,l=w,r=-1,t=h,bottom=-1;mark[k]=2;q[b++]=k;
  while(a<b){const z=q[a++],x=z%w,y=(z/w)|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bottom=Math.max(bottom,y);
   const visit=j=>{if(mark[j]===1){mark[j]=2;q[b++]=j;}};
   if(x>0)visit(z-1);if(x+1<w)visit(z+1);if(y>0)visit(z-w);if(y+1<h)visit(z+w);
  }
  if(b>350)found.push({x:l,y:t,w:r-l+1,h:bottom-t+1,area:b,cx:(l+r)/2,cy:(t+bottom)/2});
 }return found.sort((a,b)=>b.area-a.area);
}
// Extract each outlined animal. Exterior white is flood filled; white interior
// stays opaque. This is raster packing, not recoloring the illustrated designs.
function crop(im,box,pad=3){
 const x0=Math.max(0,box.x-pad),y0=Math.max(0,box.y-pad),w=Math.min(im.w-x0,box.w+2*pad),h=Math.min(im.h-y0,box.h+2*pad),out=alloc(w,h);
 for(let y=0;y<h;y++)im.data.copy(out.data,y*w*4,((y+y0)*im.w+x0)*4,((y+y0)*im.w+x0+w)*4);
 const q=new Int32Array(w*h),seen=new Uint8Array(w*h);let head=0,tail=0;
 function mark(k){if(k<0||k>=w*h||seen[k])return;let i=k*4;if(out.data[i+3]<40||Math.min(out.data[i],out.data[i+1],out.data[i+2])>=218){seen[k]=1;q[tail++]=k;}}
 for(let x=0;x<w;x++){mark(x);mark((h-1)*w+x)}for(let y=0;y<h;y++){mark(y*w);mark(y*w+w-1)}
 while(head<tail){const k=q[head++],x=k%w,y=k/w|0;if(x)mark(k-1);if(x+1<w)mark(k+1);if(y)mark(k-w);if(y+1<h)mark(k+w);}
 for(let k=0;k<w*h;k++){const i=k*4;if(seen[k]){out.data.fill(0,i,i+4);}else{let v=gray(out.data[i],out.data[i+1],out.data[i+2]);out.data[i]=out.data[i+1]=out.data[i+2]=v;out.data[i+3]=255;}}
 return out;
}
async function resize(im,w,h){return {data:await sharp(im.data,{raw:{width:im.w,height:im.h,channels:4}}).resize(w,h,{fit:'fill',kernel:'lanczos3'}).raw().toBuffer(),w,h};}
function blit(dst,im,x,y){for(let j=0;j<im.h;j++){const d=((j+y)*dst.w+x)*4;im.data.copy(dst.data,d,j*im.w*4,(j+1)*im.w*4)}}
function bbox(im){let l=im.w,r=-1,t=im.h,b=-1;for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++)if(im.data[(y*im.w+x)*4+3]>=128){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}return [l,t,r-l+1,b-t+1]}
function anchorFrame(im,oldframe){
 const bounds=bbox(im),[x,y,w,h]=bounds,oldb=oldframe.bounds;
 const transform=p=>[Math.round(x+(p[0]-oldb[0])*w/oldb[2]),Math.round(y+(p[1]-oldb[1])*h/oldb[3])];
 const a=Object.fromEntries(Object.entries(oldframe.anchors).map(([k,v])=>[k,transform(v)]));
 const top=xx=>{xx=clamp(Math.round(xx),0,im.w-1);for(let yy=0;yy<im.h;yy++)if(im.data[(yy*im.w+xx)*4+3]>127)return yy;return -1};
 // Locate the actual poll in the upper-right silhouette and the dark eye inside
 // the head, then sample the entire neck crest instead of assuming the old curve.
 let headRight=x;
 for(let xx=x;xx<x+w;xx++)if(top(xx)>=0&&top(xx)<y+h*.28)headRight=xx;
 let crownX=x+Math.round(w*.72),crownY=im.h;
 for(let xx=Math.round(x+w*.53);xx<=headRight-9;xx++){let yy=top(xx);if(yy>=0&&yy<crownY){crownX=xx;crownY=yy;}}
 // Choose the center of the top plateau, not the leftmost edge.
 let end=crownX;while(end+1<headRight&&top(end+1)<=crownY+2&&top(end+1)>=0)end++;
 crownX=Math.round((crownX+end)/2);crownY=top(crownX);
 const headWidth=Math.max(21,headRight-crownX);
 let eyeX=crownX+Math.round(headWidth*.35),eyeY=crownY+Math.max(10,Math.round(h*.065)),best=-Infinity;
 for(let yy=crownY+5;yy<Math.min(y+h*.32,crownY+headWidth*.74);yy++)for(let xx=crownX;xx<Math.min(headRight-7,crownX+headWidth*.72);xx++){
  const i=(yy*im.w+xx)*4;if(im.data[i+3]<128||im.data[i]>110)continue;
  let enclosed=true;for(const [dx,dy] of [[-3,0],[3,0],[0,-3],[0,3]])if(im.data[((yy+dy)*im.w+xx+dx)*4+3]<128)enclosed=false;
  if(!enclosed)continue;let strength=255-im.data[i]-.8*Math.abs(xx-(crownX+headWidth*.38))-.6*Math.abs(yy-(crownY+headWidth*.31));if(strength>best){best=strength;eyeX=xx;eyeY=yy}
 }
 a.crown=[crownX,crownY+3];a.earNear=[crownX-Math.round(headWidth*.12),crownY+3];a.earFar=[crownX+Math.round(headWidth*.15),crownY+3];
 for(const k of ['earNear','earFar']){const t=top(a[k][0]);if(t>=0)a[k][1]=t+4;}
 a.ear=a.earNear.slice();a.naturalHorn=[crownX-Math.round(headWidth*.10),crownY+3];a.magicHorn=[crownX+Math.round(headWidth*.49),top(crownX+Math.round(headWidth*.49))+3];a.horn=a.magicHorn.slice();
 // Crest: the bottom of the rising neck is the last high-y point before the poll.
 let witherX=Math.round(x+w*.52),maxY=-1;
 for(let xx=Math.round(x+w*.38);xx<Math.min(crownX-10,x+w*.74);xx++){let yy=top(xx);if(yy>=0&&yy>=maxY){maxY=yy;witherX=xx;}}
 witherX=clamp(witherX,x+4,crownX-5);
 const witherY=top(witherX);const path=[];
 for(let xx=witherX;xx<=a.earNear[0];xx+=2){const yy=top(xx);if(yy>=0)path.push([xx,yy]);}
 if(path.length<2)path.push([witherX,witherY],[crownX,crownY]);
 a.mane=path[Math.max(0,path.length-2)];a.wingRoot=[witherX+Math.round(headWidth*.10),witherY+Math.max(9,Math.round(h*.075))];
 a.shoulder=[clamp(witherX+Math.round(headWidth*.32),x+3,x+w-3),clamp(witherY+Math.round(h*.15),y+3,y+h-3)];
 a.back=[Math.round(x+w*.42),top(x+w*.42)+14];a.neck=[Math.round((a.shoulder[0]+crownX)/2),Math.round((a.shoulder[1]+crownY)/2)];
 // Tail root: the left flank contour in the upper torso, not the extended legs.
 let rumpTop=im.h;for(let xx=Math.round(x+w*.17);xx<x+w*.43;xx++)if(top(xx)>=0)rumpTop=Math.min(rumpTop,top(xx));
 let searchY=clamp(rumpTop+Math.round(h*.12),y+6,y+Math.round(h*.65));
 for(let xx=x;xx<x+w;xx++){if(im.data[(searchY*im.w+xx)*4+3]>=128){a.rump=[xx+7,searchY];break}}
 // Locate actual fore and hind hoof silhouettes rather than transferring
 // outdated coordinates from the previous art. This keeps feathering attached
 // even when the front legs are tucked beneath the chest.
 const bottom=xx=>{for(let yy=y+h-1;yy>=y;yy--)if(im.data[(yy*im.w+xx)*4+3]>=128)return yy;return -1};
 for(const [name,left,right] of [['hoofRear',x,x+Math.round(w*.48)],['hoofFront',x+Math.round(w*.51),x+w-1]]){
   let max=-1;for(let xx=left;xx<=right;xx++)max=Math.max(max,bottom(xx));
   let groups=[],current=[];for(let xx=left;xx<=right;xx++){if(bottom(xx)>=max-5)current.push(xx);else if(current.length){groups.push(current);current=[];}}if(current.length)groups.push(current);
   let best=groups.sort((a,b)=>b.length-a.length)[0];let xx=best?Math.round((best[0]+best.at(-1))/2):Math.round((left+right)/2);
   a[name]=[xx,Math.max(y+5,max-24)];
 }
 a.chin=[eyeX+Math.round(headWidth*.25),eyeY+Math.round(headWidth*.43)];
 return {bounds,anchors:a,neckline:path,eye:[eyeX,eyeY,Math.max(4,headWidth*.10),Math.max(3,headWidth*.075)]};
}
function sortRows(cs,cols,rows){const out=[];const list=cs.slice(0,cols*rows).sort((a,b)=>a.cy-b.cy);if(list.length!==cols*rows)throw Error('Expected '+cols*rows+' shapes, got '+list.length);for(let row=0;row<rows;row++)out.push(...list.slice(row*cols,(row+1)*cols).sort((a,b)=>a.cx-b.cx));return out;}

const oldStory=JSON.parse(fs.readFileSync(path.join(root,'storybook-atlas.json')));
const write=(im,file)=>sharp(im.data,{raw:{width:im.w,height:im.h,channels:4}}).webp({lossless:true,effort:4}).toFile(path.join(root,file));
function bodyTop(im){
 const ys=[];for(let x=Math.floor(im.w*.36);x<im.w*.54;x++){for(let y=0;y<im.h;y++){if(im.data[(y*im.w+x)*4+3]>127){ys.push(y);break;}}}
 ys.sort((a,b)=>a-b);return ys[Math.floor(ys.length/2)]??0;
}
async function main(){
 const manifest=structuredClone(oldStory);manifest.version='anatomy-rig-1';manifest.bodyBaseline=base;manifest.bodies.cell=[W,H];manifest.bodies.frames={};manifest.bodies.files={};delete manifest.bodies.file;
 manifest.poseOrder=poses;manifest.gamePoseOrder=['forward','stand','walk','run','stride','jump','strokeA','strokeB','walkB','walkC','strideB','runB','jumpB','landing','idle','runC'];
 manifest.gamePoseMap={forward:'stand',stand:'stand',walk:'walkA',run:'runA',stride:'trotA',jump:'jumpA',strokeA:'swimA',strokeB:'swimB',walkB:'walkB',walkC:'walkC',strideB:'trotB',runB:'runB',jumpB:'jumpB',landing:'walkC',idle:'stand',runC:'trotA'};
 for(const family of families){
  const im=await decode(path.join(src,sources[family])),cs=sortRows(components(im),4,3),raw=cs.map(c=>crop(im,c)),atlas=alloc(W*4,H*3);
  // retain the exact same scale for every pose; align the topline in the suspended phases.
  const scale=Math.min(221/raw[0].h,337/Math.max(...raw.map(x=>x.w)),280/Math.max(...raw.map(x=>x.h)));
  const imgs=await Promise.all(raw.map(r=>resize(r,Math.round(r.w*scale),Math.round(r.h*scale))));
  const standTop=base-imgs[0].h+1+bodyTop(imgs[0]),out={};
  for(let i=0;i<poses.length;i++){
   const pose=poses[i],im=imgs[i],cell=alloc(W,H),cx=(i%4)*W,cy=Math.floor(i/4)*H;
   let oy=base-im.h+1;
   if(pose.startsWith('run'))oy=standTop-bodyTop(im)+5;
   if(pose==='jumpB')oy=standTop-bodyTop(im)-14;
   if(pose.startsWith('swim'))oy=standTop-bodyTop(im)+25;
   oy=clamp(Math.round(oy),7,H-im.h-4);
   blit(cell,im,Math.round((W-im.w)/2),oy);
   const oldPose=pose==='stand'?'stand':pose.startsWith('walk')||pose.startsWith('trot')?'stride':pose.startsWith('run')?'run':pose.startsWith('jump')?'jump':'swim';
   const f=anchorFrame(cell,old.bodies.frames[family][oldPose]);f.cell=[cx,cy,W,H];out[pose]=f;blit(atlas,cell,cx,cy);
  }
  manifest.bodies.frames[family]=out;
  const file='anatomy-'+family+'.webp';manifest.bodies.files[family]=file;await write(atlas,file);console.log(family,cs.map(c=>c.area).join(','));
 }
 // Preserve legacy natural horns/wings until there is a matching new art set.
 const oldTraits=await decode(path.join(root,oldStory.traits.file));
 const traitAtlas=alloc(Math.max(1400,oldTraits.w),oldTraits.h+6*275);blit(traitAtlas,oldTraits,0,0);
 const earImg=await decode(path.join(src,sources.ears)),earBoxes=sortRows(components(earImg),5,2);
 const names=['horse-ears','donkey-ears','deer-ears','camelid-ears','marwari-ears'];
 const partImg=await decode(path.join(src,sources.parts)),parts=sortRows(components(partImg),4,3);
 // Accessory source dimensions are retained at 3x the old atlas size.
 async function insert(name,raw,oldPart,px,py,w,h,mode){
  const ratio=Math.min(w/raw.w,h/raw.h);
  const part=await resize(raw,Math.max(1,Math.round(raw.w*ratio)),Math.max(1,Math.round(raw.h*ratio)));
  blit(traitAtlas,part,px,py);
  let pivot;
  if(mode==='ear'){
   let sum=0,count=0;for(let x=0;x<part.w;x++)for(let y=Math.floor(part.h*.84);y<part.h;y++)if(part.data[(y*part.w+x)*4+3]>=128){sum+=x;count++;}
   pivot=[Math.round(count?sum/count:part.w*.5),Math.round(part.h*.90)];
  }else if(mode==='tail'||mode==='forelock'){
   // root is the cut edge at the upper-right of tails, not the center.
   let sx=0,sy=0,n=0;const x0=mode==='tail'?part.w*.83:0,x1=mode==='tail'?part.w:part.w*.20;
   for(let x=Math.floor(x0);x<x1;x++)for(let y=0;y<part.h*.40;y++)if(part.data[(y*part.w+x)*4+3]>=128){sx+=x;sy+=y;n++;}
   pivot=n?[Math.round(sx/n),Math.round(sy/n)]:[Math.round(part.w*.9),Math.round(part.h*.10)];
  }else pivot=[Math.round(part.w*.86),Math.round(part.h*.14)];
  manifest.traits.parts[name]={...oldPart,rect:[px,py,part.w,part.h],pivot,nativeScale:1/3};
 }
 for(let i=0;i<10;i++){
  const name=names[i%5],state=i<5?'upright':'back',raw=crop(earImg,earBoxes[i]),template=old.traits.parts[old.traits.parts[name].near];
  const px=i%5*250+10,py=oldTraits.h+Math.floor(i/5)*275+10;
  await insert(name+'-'+state,raw,{group:'ears',attach:'earNear'},px,py,template.rect[2]*3.0,template.rect[3]*3.0,'ear');
  manifest.traits.parts[name].poses[state]={near:name+'-'+state,far:name+'-'+state};
 }
 const order=['short-mane','long-mane','upright-mane','curly-mane','horse-tail','zebra-tail','deer-tail','llama-tail','camel-ears-upright','camel-ears-back','camel-tail','forelock'];
 for(let i=0;i<order.length;i++){
  const name=order[i],raw=crop(partImg,parts[i]);
  const template=oldStory.traits.parts[name]|| (i<10?{group:'ears',attach:'earNear',rect:[0,0,23,24]}:i===10?oldStory.traits.parts['zebra-tail']:{group:'mane',attach:'crown',rect:[0,0,29,26]});
  const px=i%4*340+10,py=oldTraits.h+(2+Math.floor(i/4))*275+8,mode=i<4?'mane':i<8||i===10?'tail':i<10?'ear':'forelock';
  // For the long tail preserve original proportions instead of stretching to a rectangle.
  const [,,dw,dh]=template.rect;
  await insert(name,raw,template,px,py,Math.min(310,dw*(mode==='tail'?4.6:3)),Math.min(260,dh*(mode==='tail'?4.6:3)),mode);
 }
 manifest.traits.parts['camel-ears']={group:'ears',near:'camel-ears-upright',far:'camel-ears-upright',poses:{upright:{near:'camel-ears-upright',far:'camel-ears-upright'},back:{near:'camel-ears-back',far:'camel-ears-back'}}};
 manifest.traits.file='anatomy-traits.webp';await write(traitAtlas,manifest.traits.file);
 fs.writeFileSync(path.join(root,'anatomy-atlas.json'),JSON.stringify(manifest));console.log('Packed 108 pose cells and accessories.');
}
main().catch(e=>{console.error(e);process.exit(1)});
