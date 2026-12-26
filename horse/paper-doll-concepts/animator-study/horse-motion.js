// Original hand-authored animation study. No frame-to-frame image generation.
// All dimensions describe a single, persistent anatomy; ground-relative hoof
// paths and inverse kinematics drive legs, while the body, head and hair use arcs.
const TAU=Math.PI*2, mod=(v,n=1)=>(v%n+n)%n;
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const palette={ink:'#81624e',coat:'#f2e4ca',light:'#fff2d3',shade:'#d6b38d',far:'#c9ab8e',farShadow:'#b39276',hoof:'#997654',mane:'#edcf9b',maneDark:'#c79c69',maneLight:'#f8e5bb'};
function path(ctx,fn,fill,stroke,sw=1.5){ctx.beginPath();fn(ctx);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke()}}
function gradient(ctx,x1,y1,x2,y2,colors){const g=ctx.createLinearGradient(x1,y1,x2,y2);colors.forEach(([p,c])=>g.addColorStop(p,c));return g}
function line(ctx,points,color,sw=1.3){path(ctx,p=>{p.moveTo(...points[0]);for(let i=1;i<points.length;i++)if(points[i].length===6)p.bezierCurveTo(...points[i]);else p.lineTo(...points[i])},null,color,sw)}
function ik(a,b,l1,l2,side){const dx=b[0]-a[0],dy=b[1]-a[1],dist=clamp(Math.hypot(dx,dy),Math.abs(l1-l2)+.01,l1+l2-.01),angle=Math.atan2(dy,dx);
 const bend=Math.acos(clamp((l1*l1+dist*dist-l2*l2)/(2*l1*dist),-1,1));
 const k=angle+side*bend;return [a[0]+l1*Math.cos(k),a[1]+l1*Math.sin(k)]
}
function bodyTransform(t,motion){if(motion==="trot")return {y:4.2*Math.cos(2*TAU*(t-.20)),angle:.017*Math.sin(2*TAU*(t-.14)),neck:.022*Math.sin(2*TAU*(t-.26))};return {y:3.8*Math.cos(TAU*(t-.33))-3.5*Math.cos(TAU*(t-.77)),angle:.058*Math.sin(TAU*(t-.10)),neck:.045*Math.sin(TAU*(t-.26))}}
const origin=[248,150], ground=306;
function transform(p,b){let x=p[0]-origin[0],y=p[1]-origin[1],a=b.angle;return [origin[0]+x*Math.cos(a)-y*Math.sin(a),origin[1]+b.y+x*Math.sin(a)+y*Math.cos(a)]}
function inverse(p,b){let x=p[0]-origin[0],y=p[1]-origin[1]-b.y,a=-b.angle;return [origin[0]+x*Math.cos(a)-y*Math.sin(a),origin[1]+x*Math.sin(a)+y*Math.cos(a)]}
function footPath(t,offset,anchor,front,motion){const phase=mod(t-offset),stance=motion==="trot"?.41:front?.29:.31,reach=motion==="trot"?35:front?43:36,back=motion==="trot"?35:front?39:46;let x,y,roll=0;
 if(phase<stance){let s=phase/stance;x=lerp(reach,-back,s);y=0;roll=s>.84?(s-.84)/.16*.29:0}
 else{let s=(phase-stance)/(1-stance);x=lerp(-back,reach,ease(s))-7*Math.sin(TAU*s);y=-(motion==="trot"?(front?37:33):(front?54:45))*Math.sin(Math.PI*s)**1.3;roll=-.64*Math.sin(TAU*s)}
 return {p:[anchor+x,ground+y-10],roll,contact:phase<stance}
}
function limbContour(ctx,pts,widths,fill,stroke){const left=[],right=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.max(1,Math.hypot(dx,dy)),nx=-dy/n,ny=dx/n;left.push([pts[i][0]+nx*widths[i],pts[i][1]+ny*widths[i]]);right.push([pts[i][0]-nx*widths[i],pts[i][1]-ny*widths[i]])}
 path(ctx,p=>{const edges=[...left,...right.reverse()];const n=edges.length;for(let i=0;i<n;i++){const prev=edges[(i-1+n)%n],a=edges[i],next=edges[(i+1)%n],r=i===0||i===n-1||i===pts.length-1||i===pts.length?.32:.23;const entry=[lerp(a[0],prev[0],r),lerp(a[1],prev[1],r)],exit=[lerp(a[0],next[0],r),lerp(a[1],next[1],r)];if(i===0)p.moveTo(...entry);else p.lineTo(...entry);p.quadraticCurveTo(...a,...exit)}p.closePath()},fill,stroke,1.15)
}
function drawHoof(ctx,at,roll,far){ctx.save();ctx.translate(...at);ctx.rotate(roll);path(ctx,p=>{p.moveTo(-5,-2);p.quadraticCurveTo(2,-4,6,0);p.lineTo(10,8);p.quadraticCurveTo(11,10,7,10);p.lineTo(-8,10);p.quadraticCurveTo(-11,9,-9,5);p.closePath()},far?'#977c65':palette.hoof,palette.ink,1.15);line(ctx,[[-7,6],[8,6]],far?'#826c59':'#bc9468',.9);ctx.restore()}
function limbData(t,name,b,motion){const front=name.toLowerCase().includes('fore'),far=name.startsWith('far'),offset=(motion==="trot"?{farHind:0,nearFore:0,farFore:.5,nearHind:.5}:{farHind:0,nearHind:.13,farFore:.34,nearFore:.47})[name],anchor=front?314:164;
 const foot=footPath(t,offset,anchor,front,motion),target=inverse(foot.p,b),root=front?[310+(far?-8:0),149+(far?0:1)]:[163+(far?-7:0),145+(far?-2:0)];
 let pts;
 if(front){const elbow=[root[0]-7,root[1]+34],joint=ik(elbow,target,62,72,-1);pts=[root,elbow,joint,target]}
 else {const a=.66+clamp((target[0]-root[0])*.0045,-.20,.20),stifle=[root[0]+46*Math.sin(a),root[1]+46*Math.cos(a)],hock=ik(stifle,target,59,79,1);pts=[root,stifle,hock,target]}
 return {...foot,roll:foot.roll-b.angle,pts,far,front,name}
}
function drawLimb(ctx,l){const {pts,far,front,roll}=l;const fill=gradient(ctx,pts[0][0]-18,pts[0][1],pts[pts.length-1][0]+22,pts[pts.length-1][1],far?[[0,palette.far],[1,palette.farShadow]]:[[0,palette.light],[.55,palette.coat],[1,palette.shade]]);
 limbContour(ctx,pts,front?[17,12,6.5,4.4]:[23,15,7.5,4.5],fill,far?'#957961':palette.ink);if(!far){const k=pts[2],a=pts[1],f=pts[3];line(ctx,[[lerp(a[0],k[0],.38),lerp(a[1],k[1],.38)],[lerp(a[0],k[0],.82),lerp(a[1],k[1],.82)],[lerp(k[0],f[0],.46),lerp(k[1],f[1],.46)]],'#d3ac84',.95)}drawHoof(ctx,pts.at(-1),roll,far)}
function headMap(x,y,b){const a=b.neck,cx=310,cy=129,X=x-cx,Y=y-cy;return [cx+X*Math.cos(a)-Y*Math.sin(a),cy+X*Math.sin(a)+Y*Math.cos(a)]}
function nPath(ctx,b){const map=(...v)=>{const a=[];for(let i=0;i<v.length;i+=2)a.push(...headMap(v[i],v[i+1],b));return a};return {M:(...v)=>ctx.moveTo(...map(...v)),L:(...v)=>ctx.lineTo(...map(...v)),B:(...v)=>ctx.bezierCurveTo(...map(...v)),Q:(...v)=>ctx.quadraticCurveTo(...map(...v))}}
function drawTail(ctx,t){const wave=Math.sin(TAU*(t-.14)),wave2=Math.sin(TAU*(t-.31));const fill=gradient(ctx,124,120,61,205,[[0,palette.maneLight],[.60,palette.mane],[1,palette.maneDark]]);
 path(ctx,p=>{p.moveTo(148,125);p.bezierCurveTo(120,115,111,117+4*wave,90,136+8*wave);p.bezierCurveTo(72,151+10*wave,55,166+10*wave2,40,159+13*wave2);p.bezierCurveTo(46,178+12*wave2,69,184+10*wave,88,173+7*wave);p.bezierCurveTo(81,185+7*wave,72,189+9*wave2,64,189+10*wave2);p.bezierCurveTo(88,199+9*wave2,108,178+5*wave,118,160);p.bezierCurveTo(132,142,137,139,151,136);p.closePath()},fill,palette.ink,1.3);
 line(ctx,[[143,130],[115,129,108,150+5*wave,61,175+9*wave2]],'#b38860',1.1);line(ctx,[[140,131],[114,145,116,162,87,181+7*wave]],'#f9e9c5',1.3)
}
function drawHorseBody(ctx,b){const fill=gradient(ctx,260,100,262,198,[[0,palette.light],[.45,palette.coat],[1,palette.shade]]);
 path(ctx,p=>{const n=nPath(p,b);p.moveTo(138,127);p.bezierCurveTo(159,111,180,110,211,117);p.bezierCurveTo(252,124,280,110,304,113);
 n.B(326,102,332,84,349,66);n.B(361,54,375,50,385,55);n.B(396,61,398,76,410,88);n.B(420,95,427,102,425,109);n.B(423,117,412,119,403,116);n.B(391,111,386,103,378,101);n.B(367,112,357,135,353,151);n.B(347,173,333,180,320,181);
 p.bezierCurveTo(300,198,267,203,245,193);p.bezierCurveTo(225,184,205,180,193,184);p.bezierCurveTo(170,187,146,180,135,163);p.bezierCurveTo(126,150,128,136,138,127);p.closePath()},fill,palette.ink,1.55)
 // Quiet cel shading. Curves describe anatomy instead of photographic fur.
 path(ctx,p=>{p.moveTo(140,153);p.bezierCurveTo(157,173,173,179,195,174);p.bezierCurveTo(211,167,224,169,246,177);p.bezierCurveTo(271,186,296,182,318,167);p.bezierCurveTo(311,182,296,189,272,189);p.bezierCurveTo(248,191,229,180,205,181);p.bezierCurveTo(184,180,153,191,140,163);p.closePath()},'#cda983',null);
 line(ctx,[[168,129],[183,134,191,149,182,165]],'#c29e7b',1.5);
 line(ctx,[[309,130],[298,140,299,160,312,172]],'#c29e7b',1.5);
 line(ctx,[[206,141],[235,150,266,145,283,137]],'#fff0d0',1.2);
 // Muzzle and eye articulated with the same head transform.
 path(ctx,p=>{const n=nPath(p,b);n.M(394,103);n.B(405,101,417,101,424,106);n.B(423,115,413,119,405,115);n.Q(397,112,394,103);n.L(394,103)},'#d4b391',null);
 path(ctx,p=>{const n=nPath(p,b);n.M(378,74);n.Q(384,70,390,75);n.Q(385,81,379,78);n.Q(377,77,378,74);p.closePath()},'#4d3a2f',palette.ink,.8);
 const eye=headMap(384,75,b);path(ctx,p=>{p.arc(eye[0]+1,eye[1]-1,1.25,0,TAU)},'#fff3d7');
 path(ctx,p=>{const n=nPath(p,b);n.M(415,106);n.Q(420,103,420,108);n.Q(417,110,415,106);p.closePath()},'#795946');
 const jaw=headMap(406,115,b),mouth=headMap(419,113,b);line(ctx,[jaw,mouth],'#9b785b',.9)
}
function drawEars(ctx,b,t){const back=1.6*Math.sin(TAU*(t-.15));for(const far of [true,false]){path(ctx,p=>{const n=nPath(p,b);let x=far?373:385,y=far?57:60;n.M(x-3,y);n.Q(x-9+back,y-15,x-2+back,y-24);n.Q(x+5,y-18,x+5,y-4);n.Q(x+3,y,x-3,y);p.closePath()},far?'#d5ba96':palette.coat,palette.ink,1.4);if(!far)path(ctx,p=>{const n=nPath(p,b);n.M(384,54);n.Q(382+back,43,384+back,40);n.Q(388,47,388,55);p.closePath()},'#b68e6a')}}
function drawMane(ctx,b,t){const w=Math.sin(TAU*(t-.22)),w2=Math.sin(TAU*(t-.43)),fill=gradient(ctx,345,60,295,142,[[0,palette.maneLight],[.65,palette.mane],[1,palette.maneDark]]);
 path(ctx,p=>{const n=nPath(p,b);n.M(380,57);n.B(365,45,354,56,345,61);n.B(331,66,322,61+3*w,307,59+5*w);n.B(312,73+4*w,326,76,332,77);n.B(317,82,303,78+4*w,287,83+6*w2);n.B(300,95+5*w2,313,94,320,93);n.B(309,103,292,106+5*w2,280,105+5*w2);n.B(289,120+6*w2,302,119,309,116);n.B(299,126,297,136,285,139+7*w2);n.B(309,141+4*w2,328,127,342,102);n.B(357,82,366,66,380,62);n.B(385,64,389,68,393,68);n.B(390,59,384,57,380,57);p.closePath()},fill,palette.ink,1.25);
 path(ctx,p=>{const n=nPath(p,b);n.M(374,57);n.B(348,58,345,80,314,84+3*w);n.M(347,79);n.B(334,92,319,114,296,119+4*w2);n.M(335,100);n.B(325,114,316,132,301,134+4*w2)},null,'#be976b',1.15);
 path(ctx,p=>{const n=nPath(p,b);n.M(368,56);n.B(348,57,329,74,320,70+3*w);n.M(337,91);n.B(321,105,313,110,300,109+4*w2)},null,'#fbebcb',1.3)
}
export function poseData(t,motion="trot"){const b=bodyTransform(mod(t),motion);return {body:b,legs:['farHind','farFore','nearHind','nearFore'].map(n=>limbData(mod(t),n,b,motion))}}
export function drawHorse(ctx,t,{width=500,height=370,background=null,groundLine=false,motion="trot"}={}){
 ctx.save();ctx.clearRect(0,0,width,height);if(background){ctx.fillStyle=background;ctx.fillRect(0,0,width,height)}
 const s=Math.min(width/500,height/370);ctx.translate((width-500*s)/2,(height-370*s)/2);ctx.scale(s,s);
 if(groundLine){line(ctx,[[23,ground],[477,ground]],'#c8d4c4',1);/* no baked shadow in art */}
 const {body:b,legs}=poseData(t,motion);ctx.translate(...origin);ctx.translate(0,b.y);ctx.rotate(b.angle);ctx.translate(-origin[0],-origin[1]);
 drawTail(ctx,t);for(const l of legs.filter(l=>l.far))drawLimb(ctx,l);for(const l of legs.filter(l=>!l.far))drawLimb(ctx,l);drawEars(ctx,b,t);drawHorseBody(ctx,b);drawMane(ctx,b,t);ctx.restore()
}
