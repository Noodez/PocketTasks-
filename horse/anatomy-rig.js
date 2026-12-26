// One shared pose-space deformation for artwork AND attachment landmarks.
// This is deliberately a body rig, not a pile of independently scaled stickers.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/Math.max(.0001,b-a),0,1);return t*t*(3-2*t);};
const gaussian=(v,c,s)=>Math.exp(-.5*((v-c)/s)**2);
const line=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.max(1,Math.hypot(dx,dy));return {dx:dx/l,dy:dy/l,length:l,origin:a};};
const project=(x,y,l)=>((x-l.origin[0])*l.dx+(y-l.origin[1])*l.dy)/l.length;
const normal=(x,y,l)=>-(x-l.origin[0])*l.dy+(y-l.origin[1])*l.dx;
export function bodyRig(frame,morph,profile,cellWidth,cellHeight,padding){
 const [bx,by,bw,bh]=frame.bounds,a=frame.anchors,ground=by+bh-1;
 const shoulder=a.shoulder,rump=a.rump,crown=a.crown;
 const torso=line(rump,shoulder),neck=line(shoulder,crown);
 const crest=frame.neckline||[a.back,crown];
 const backY=a.back[1],torsoHeight=Math.max(15,Math.abs(backY-(rump[1]+shoulder[1])/2));
 const mid=(rump[0]+shoulder[0])/2,torsoWidth=Math.max(35,Math.abs(shoulder[0]-rump[0]));
 const frontHoof=a.hoofFront,rearHoof=a.hoofRear;
 const legAxes=[line(rump,rearHoof),line(shoulder,frontHoof)];
 const shape=(x,y)=>{
  const u=project(x,y,torso),v=normal(x,y,torso),n=project(x,y,neck),nv=normal(x,y,neck);
  const torsoGate=smooth(-.18,.04,u)*(1-smooth(.98,1.2,u))*(1-smooth(torsoHeight*1.0,torsoHeight*2.3,Math.abs(v)));
  // Give the body real depth in its own pose-space, not a horizontal stretch.
  const trunkX=(x-mid)*(morph.bodyLength-1);
  let dx=trunkX,dy=v*(morph.bodyWidth-1)*torsoGate;
  // Neck/head displacement follows the vector of the actual neck in this pose.
  // Translates the poll, forehead, and both ear roots together.
  const nw=smooth(-.12,.35,n)*smooth(.42,.80,(x-bx)/Math.max(1,bw));
  const neckTravel=clamp(n,0,1)*(morph.neckLength-1)*neck.length*nw;
  dx+=neck.dx*neckTravel;dy+=neck.dy*neckTravel;
  const headGate=smooth(.72,.96,n)*smooth(.52,.80,(x-bx)/bw);
  dx+=(x-crown[0])*(morph.headSize-1)*headGate+(Math.max(0,x-crown[0])*(morph.muzzleLength-1))*headGate;
  dy+=(y-crown[1])*(morph.headSize-1)*headGate;
  // Stretch the lower body from the ground line, with legs retaining their
  // contact points during a planted gait. Deep belly regions are protected.
  const legs=smooth(.46,.82,(y-by)/bh)*(1-torsoGate*.75);
  dy+=(y-ground)*(morph.legLength-1)*(1-legs*.82);
  // A hump is a continuous deformation of the dorsal torso. Its coat, outline,
  // and texture are the same pixels as the body; no seam, no floating mount.
  if(profile.hump){
   const xT=(x-rump[0])/torsoWidth;
   const hump=profile.hump==='double-hump'
     ? .93*gaussian(xT,.27,.145)+1.0*gaussian(xT,.70,.145)
     : 1.05*gaussian(xT,.47,.235);
   const topGate=(1-smooth(-torsoHeight*.65,torsoHeight*.85,v))*smooth(-.08,.14,xT)*(1-smooth(.85,1.04,xT));
   dy-=Math.min(profile.body==='large-camel'?48:28,torsoWidth*(profile.body==='large-camel'?.38:.26))*morph.humpSize*hump*topGate;
  }
  // A neck ruff changes the outer neck volume. Fur is part of the body,
  // not an unrelated tuft with its own rectangular-looking root border.
  if(profile.ruff){
   const amount=gaussian(n,.43,.26)*(1-smooth(.60,1.02,n))*smooth(.45,.75,(x-bx)/bw);
   const dist=nv/Math.max(8,torsoHeight);
   const spread=clamp(dist,-1.6,1.6)*Math.min(13,torsoHeight*.28)*amount*morph.furSize;
   dx-=neck.dy*spread;dy+=neck.dx*spread;
  }
  // Feathered legs are a wider, irregular silhouette toward actual hoof
  // landmarks. A hybrid cannot have a floating cuff on an empty pixel.
  if(profile.feathering){
   for(const l of legAxes){
    const t=project(x,y,l),d=normal(x,y,l),w=gaussian(t,.96,.18)*(1-smooth(8,23,Math.abs(d)));
    const s=d*.24*w*morph.furSize*(.9+.10*Math.sin(y*.38+x*.20));
    dx-=l.dy*s;dy+=l.dx*s;
   }
  }
  return [padding+mid+(x-mid+dx)*morph.height,padding+ground+(y-ground+dy)*morph.height];
 };
 // A dense regular mesh avoids hard boundaries between independent body
 // regions. Raster triangles map the exact same coordinates as the landmarks.
 const xs=[],ys=[];
 for(let x=bx-2;x<bx+bw+2;x+=7)xs.push(x);xs.push(bx+bw+2);
 for(let y=by-2;y<by+bh+2;y+=7)ys.push(y);ys.push(by+bh+2);
 const verts=ys.map(y=>xs.map(x=>({src:[x,y],dst:shape(x,y)})));
 const anchors=Object.fromEntries(Object.entries(a).map(([k,p])=>[k,shape(...p).map(v=>v-padding)]));
 const neckline=crest.map(p=>shape(...p).map(v=>v-padding));
 const meta={...frame,anchors,neckline};
 // Roots are oriented in the local pose's coordinate system.
 meta.axes={neck:line(anchors.shoulder,anchors.crown),torso:line(anchors.rump,anchors.shoulder)};
 function paint(ctx,source){
   const src=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,cellWidth,cellHeight).data;
   const out=ctx.createImageData(ctx.canvas.width,ctx.canvas.height),d=out.data,w=out.width,h=out.height;
   function tri(A,B,C){
    const [ax,ay]=A.dst,[bx,by]=B.dst,[cx,cy]=C.dst;
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(det)<.001)return;
    for(let y=Math.max(0,Math.floor(Math.min(ay,by,cy)));y<=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));y++){
     for(let x=Math.max(0,Math.floor(Math.min(ax,bx,cx)));x<=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));x++){
      const U=((x+.5-ax)*(cy-ay)-(y+.5-ay)*(cx-ax))/det,V=((bx-ax)*(y+.5-ay)-(by-ay)*(x+.5-ax))/det,T=1-U-V;
      if(U<-.00001||V<-.00001||T<-.00001)continue;
      const sx=A.src[0]*T+B.src[0]*U+C.src[0]*V-.5,sy=A.src[1]*T+B.src[1]*U+C.src[1]*V-.5;
      const ix=Math.floor(sx),iy=Math.floor(sy);if(ix<0||iy<0||ix+1>=cellWidth||iy+1>=cellHeight)continue;
      const a=(iy*cellWidth+ix)*4,b=a+4,c=a+cellWidth*4,e=c+4;
      if(!src[a+3]&&!src[b+3]&&!src[c+3]&&!src[e+3])continue;
      const fx=sx-ix,fy=sy-iy,wa=(1-fx)*(1-fy)*src[a+3],wb=fx*(1-fy)*src[b+3],wc=(1-fx)*fy*src[c+3],we=fx*fy*src[e+3],alpha=wa+wb+wc+we;
      if(alpha<2)continue;
      const j=(y*w+x)*4;for(let k=0;k<3;k++)d[j+k]=(src[a+k]*wa+src[b+k]*wb+src[c+k]*wc+src[e+k]*we)/alpha;d[j+3]=alpha;
     }
    }
   }
   for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
    const A=verts[j][i],B=verts[j][i+1],C=verts[j+1][i],D=verts[j+1][i+1];tri(A,B,C);tri(B,D,C);
   }
   const tmp=typeof document==='undefined'&&typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');tmp.width=w;tmp.height=h;tmp.getContext('2d').putImageData(out,0,0);
   ctx.drawImage(tmp,0,0);
 }
 return {frame:meta,paint};
}
