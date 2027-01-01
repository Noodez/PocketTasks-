import './rig.js?v=023025';
import {activeTraits,normalizeAnatomy,homelandEffect} from './genetics.js?v=023045';
import {SECTION,TERRAINS,terrainAt,visibleObstacles,sampleTimeline,isJump,isCovered,jumpHalf,jumpLift,relayFrame,courseDifficulty,racePlaybackRate} from './racing2.js?v=023045';
const R=window.CreatureRig;
const factory=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let loading,rig,frames=new Map();
export function ready(){
 if(!loading)loading=(async()=>{
 const meta=await fetch(new URL('./parts-meta.json?v=02308',import.meta.url)).then(r=>{if(!r.ok)throw Error('Creature assets unavailable');return r.json()});
 const images=Object.fromEntries(await Promise.all(Object.keys(meta).map(async name=>{const im=new Image();im.src=new URL('./parts/'+name+'.webp?v=02308',import.meta.url);await im.decode();return [name,im]})));
 rig=R.createRig(images,meta,factory);return rig;
 })();
 return loading;
}
const fps=14,cycles={idle:7600,walk:840,run:570,swim:1100,fly:1380};
export function renderFrame(p,mode='idle',phase=0,debug=false,high=false){
 const count=mode==='idle'?38:mode==='walk'?14:mode==='run'?12:14;
 const i=((Math.floor(phase*count)%count)+count)%count;
 const key=[activeTraits(p).join('+'),JSON.stringify(normalizeAnatomy(p)),Math.round(p.hue),Math.round((p.shade??0)*100),Math.round((p.saturation??.52)*100),p.stage,p.marking,mode,i,debug,high].join('|');
 if(frames.has(key))return frames.get(key);
 const density=high?1:.5,c=factory(R.WIDTH*density,R.HEIGHT*density),ctx=c.getContext('2d');ctx.scale(density,density);
 rig.render(ctx,activeTraits(p),{anatomy:normalizeAnatomy(p),stage:p.stage,hue:p.hue,shade:p.shade,saturation:p.saturation,marking:p.marking,mode,phase:i/count*2*Math.PI,debug});
 if(frames.size>=230)frames.delete(frames.keys().next().value);frames.set(key,c);return c;
}
const palettes={
 meadow:{sky:'#d6e9dc',sky2:'#f8efcc',hills:'#b7ce9e',near:'#9fbf92',ground:'#dbe5ac',dark:'#a8bf83',water:'#92cfd3'},
 woodland:{sky:'#c1ddc4',sky2:'#e5e9cc',hills:'#90bb9c',near:'#729e82',ground:'#c8d7a4',dark:'#90ad78',water:'#9acbc7'},
 highlands:{sky:'#cedfe8',sky2:'#f1eedc',hills:'#b6c7cc',near:'#99b5ad',ground:'#d8d9bb',dark:'#b3bc9c',water:'#a9cdde'},
 sky:{sky:'#c9dfef',sky2:'#faeee2',hills:'#b8cde6',near:'#f6f4ee',ground:'#d7e2d6',dark:'#adc7bc',water:'#abcfe9'},
 lake:{sky:'#d9ebdf',sky2:'#f1edd8',hills:'#b1c9b9',near:'#98b7a6',ground:'#d8e3b2',dark:'#bdd0a2',water:'#9dd0d6'},
 reef:{sky:'#cce8e4',sky2:'#e8f3e8',hills:'#a8c9c2',near:'#88b9b0',ground:'#e9dbc1',dark:'#c9c4a3',water:'#8dd4d7'}
};
const ellipse=(ctx,x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
function backdrop(ctx,w,h,habitat){
 const p=palettes[habitat]||palettes[TERRAINS[habitat]?.style||habitat]||palettes.meadow,gradient=ctx.createLinearGradient(0,0,0,h);gradient.addColorStop(0,p.sky);gradient.addColorStop(1,p.sky2);ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 ellipse(ctx,w*.80,48,27,27,'#fff5dbaa');
 if(habitat==='sky'){for(let i=0;i<9;i++){let x=(i*117+40)%w,y=25+(i%3)*30;ellipse(ctx,x,y,54,13,'#fff9efb8');ellipse(ctx,x+25,y-8,32,16,'#fff9efb8')}}
 ctx.fillStyle=p.hills;ctx.beginPath();ctx.moveTo(0,h*.46);ctx.bezierCurveTo(w*.15,h*.25,w*.22,h*.36,w*.38,h*.40);ctx.bezierCurveTo(w*.57,h*.17,w*.70,h*.48,w,h*.30);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
 ctx.fillStyle=p.near;ctx.beginPath();ctx.moveTo(0,h*.53);ctx.bezierCurveTo(w*.2,h*.37,w*.43,h*.67,w*.61,h*.49);ctx.bezierCurveTo(w*.79,h*.38,w*.92,h*.44,w,h*.48);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
 if(habitat==='woodland'){for(let i=0;i<10;i++){let x=i*w/9,hh=45+(i*17%43);ctx.fillStyle='#73967c';ctx.fillRect(x-3,h*.57-hh,6,hh);ellipse(ctx,x,h*.54-hh,25,hh*.57,'#87a98b');ellipse(ctx,x-13,h*.54-hh*.8,18,hh*.4,'#81a487')}}
 ctx.fillStyle=p.ground;ctx.beginPath();ctx.moveTo(0,h*.64);ctx.quadraticCurveTo(w*.45,h*.46,w,h*.61);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
 if(habitat==='lake'||habitat==='reef'){ctx.fillStyle=p.water;ctx.beginPath();ctx.moveTo(w*.32,h*.61);ctx.bezierCurveTo(w*.43,h*.46,w*.74,h*.60,w,h*.45);ctx.lineTo(w,h);ctx.lineTo(w*.57,h);ctx.bezierCurveTo(w*.62,h*.81,w*.15,h*.83,w*.32,h*.61);ctx.fill();for(let i=0;i<21;i++){let x=w*.53+(i*71)%(w*.43),y=h*.64+(i*17)%(h*.33);ellipse(ctx,x,y,8+(i%3)*3,1.1,'#e1f5e9a0')}}
 for(let i=0;i<43;i++){let x=(i*137+35)%w,y=h*.67+(i*23)%(h*.30);if((habitat==='lake'||habitat==='reef')&&x>w*.44)continue;ellipse(ctx,x,y,2+(i%3),.85,p.dark);if(i%7===0){ctx.fillStyle='#ffead1';ctx.fillRect(x-1,y-3,3,3);ctx.strokeStyle=p.dark;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-2,y-6);ctx.stroke()}}
}
function drawSprite(ctx,p,x,y,scale,dir,mode,phase,debug=false,ground=y){
 if(mode!=='fly'&&mode!=='swim')ellipse(ctx,x,ground+1,scale*114,scale*11,'#38513b24');
 ctx.save();ctx.translate(x,y);ctx.scale(scale*dir,scale);ctx.drawImage(renderFrame(p,mode,phase,debug,scale>.65),-R.WIDTH/2,-R.FLOOR,R.WIDTH,R.HEIGHT);ctx.restore();
 if(mode==='swim'){
 const line=y-scale*79,rx=scale*200;
 ctx.save();ctx.beginPath();ctx.ellipse(x,line+scale*30,rx,scale*49,0,0,Math.PI*2);ctx.clip();
 const wave=ctx.createLinearGradient(0,line,0,y);wave.addColorStop(0,'#b3e2e48c');wave.addColorStop(1,'#88bccaad');ctx.fillStyle=wave;ctx.fillRect(x-rx,line,rx*2,y-line+4);ctx.restore();
 ctx.strokeStyle='#edfcf6b8';ctx.lineWidth=scale*2.2;ctx.beginPath();ctx.moveTo(x-rx,line+Math.sin(phase*Math.PI*2)*2);ctx.quadraticCurveTo(x-rx/2,line-4,x-rx/3,line);ctx.moveTo(x+rx*.5,line);ctx.quadraticCurveTo(x+rx*.8,line-3,x+rx,line+2);ctx.stroke();
 }
}
const raceTop=4,raceLane=172,raceBottom=4;
export const raceCanvasHeight=(count,laneHeight=raceLane)=>raceTop+laneHeight*Math.max(1,count)+raceBottom;
// Older/evolved creatures and taller barriers need real headroom, not clipping.
export function raceLaneHeight(entries,plan){
 const stages=entries.map(e=>e.p.stage),stageRoom=stages.includes('ascended')?12:stages.includes('evolved')?6:0;
 return raceLane+stageRoom+Math.min(20,Math.ceil(Math.max(0,courseDifficulty(plan)-20)*.25));
}
// Geometry is expressed in the same full-size world units for every lane.
// Each lane has its own uniform zoom, so half-height rivals never get squashed.
export const RACE_LAYOUTS=Object.freeze(['focus','full','fit']);
export const normalizeRaceLayout=mode=>RACE_LAYOUTS.includes(mode)?mode:'full';
export function raceLaneLayout(session,mode='full'){
 const laneHeight=raceLaneHeight(session.entries,session.plan),teams=session.teams;
 const count=Math.max(1,session.training?session.entries.length:teams?.length??session.entries.length);
 const focus=teams?Math.max(0,teams.findIndex(t=>t.id==='you')):0;
 let y=raceTop;
 const lanes=Array.from({length:count},(_,i)=>{
   const weight=mode==='focus'&&i!==focus ? .5 : 1;
   const height=laneHeight*weight,layout={y,height,weight,baseHeight:laneHeight};
   y+=height;return layout;
 });
 return {lanes,focus,height:y+raceBottom,units:lanes.reduce((sum,l)=>sum+l.weight,0)+(raceTop+raceBottom)/raceLane};
}
const raceScales=new WeakMap(),spriteTops=new WeakMap();
function spriteTop(frame){
 if(spriteTops.has(frame))return spriteTops.get(frame);
 const {data}=frame.getContext('2d').getImageData(0,0,frame.width,frame.height);
 let top=0;outer:for(;top<frame.height;top++)for(let x=0;x<frame.width;x++)if(data[(top*frame.width+x)*4+3]>40)break outer;
 const extent=R.FLOOR-top*R.HEIGHT/frame.height;spriteTops.set(frame,extent);return extent;
}
function raceSpriteScale(p,lane,plan){
 const key=p.stage+'|'+lane+'|'+courseDifficulty(plan),cached=raceScales.get(p);
 if(cached?.key===key)return cached.scale;
 const preferred=p.stage==='ascended'?.40:p.stage==='evolved'?.45:.50;
 const height=Math.round(34+Math.min(20,courseDifficulty(plan)*.20)+9),lift=height+14;
 const top=Math.max(...[.30,.5,.70].map(phase=>spriteTop(renderFrame(p,'jump',phase))));
 // A single scale for the whole race: no size changes in midair. Allow extra
 // room for changes in pose between the measured near-apex frames.
 const scale=Math.min(preferred,(lane-24-lift)/Math.max(1,top+10));
 raceScales.set(p,{key,scale});return scale;
}
const coursePalette={
 meadow:['#e2ebc2','#c8db9d','#a1bd83','#f7ebc9','#c4ac79'],
 woodland:['#d0e2b8','#b7cb9e','#80a27a','#d7bfa0','#ae926c'],
 highlands:['#d9ded0','#bdcbbb','#8ca89e','#e1d7c0','#aaac9a'],
 sky:['#e0f0f5','#bbd9e6','#9dc7dc','#f8fbf9','#b7cddb'],
 lake:['#b0dedd','#91cdd0','#65abb7','#dff7ed','#70b7c0'],
 reef:['#a9e0dd','#80ccd0','#63b4bd','#e3f8ee','#61b6bb'],
 dunes:['#f5ecce','#e8ca94','#c4a66a','#f1dcb0','#b58b58'],
 tundra:['#e7f0ee','#c9dce0','#a1bac0','#f5f7f4','#9daeb7'],
 crags:['#dfdcd2','#b7bbb4','#92948a','#d8c8af','#827e73'],
 mountains:['#d9e6eb','#b9c9d1','#829cae','#e8ddd0','#8e9ca0'],
 ravine:['#e9d4be','#d0ad95','#a98271','#edd3bb','#936c60'],
 logwood:['#c6d9b8','#a5bd98','#789578','#d9c1a2','#8f7759'],
 river:['#c2e2ce','#91c8c2','#5d9da2','#d2eee4','#4f9697'],
 updraft:['#f2edda','#cbdfe5','#9dbbcb','#faf9eb','#aac5ce'],
 cloudland:['#e9e3f1','#d3d9eb','#afb9d1','#fbf8ff','#a2b2d0']
};
function courseBackdrop(ctx,w,h,opts,entries){
 const c=coursePalette[opts.habitat]||coursePalette[TERRAINS[opts.habitat]?.style]||coursePalette.meadow;
 ctx.fillStyle=c[1];ctx.fillRect(0,0,w,h);
}
// Use one world-to-screen scale in both axes. An enlarged lane reveals a
// narrower stretch of track instead of squeezing the same distance horizontally.
export function raceCamera(w,distance,courseDistance){
 const margin=Math.min(108,w*.15),width=Math.max(1,w-2*margin),pxPerUnit=(720-216)/SECTION,span=width/pxPerUnit;
 const cam=Math.max(0,Math.min(Math.max(0,courseDistance-span),distance-span*.63));
 const wx=d=>margin+(d-cam)*pxPerUnit;
 return {span,margin,width,cam,wx,pxPerUnit,left:cam-margin/pxPerUnit,right:cam+(w-margin)/pxPerUnit};
}
function raceLaneView(ctx,w,plan,entry,sample,waiting,started,motion,elapsed,relay,lane=raceLane,viewScale=1){
 const y=0,baseline=lane-9,distance=sample.distance;
 const {width,wx,pxPerUnit,left,right}=raceCamera(w,distance,plan.distance);
 ctx.save();ctx.beginPath();ctx.rect(0,y,w,lane);ctx.clip();
 const first=Math.max(0,Math.floor(left/SECTION)),last=Math.min(plan.sections-1,Math.floor(right/SECTION));
 for(let j=first;j<=last;j++){
   const id=terrainAt(plan,j),h=TERRAINS[id],c=coursePalette[id]||coursePalette[h.style]||coursePalette.meadow,x1=wx(j*SECTION),x2=wx(Math.min(plan.distance,(j+1)*SECTION)),a=j===0?0:x1,b=j===plan.sections-1?w:x2,water=h.domain==='Sea';
   const gradient=ctx.createLinearGradient(0,y,0,y+lane);gradient.addColorStop(0,c[0]);gradient.addColorStop(1,c[1]);ctx.fillStyle=gradient;ctx.fillRect(a,y,b-a+1,lane);
   ctx.fillStyle=water?c[2]:c[3];ctx.fillRect(a,y+lane-33,b-a+1,33);
   ctx.fillStyle=c[2];ctx.fillRect(a,y+lane-4,b-a+1,4);
   for(let z=0;z<12;z++){const x=x1+z*(x2-x1)/12,yy=y+lane-45-(z*13)%28;if(x<0||x>w)continue;
     if(water){ctx.strokeStyle='#faffedaa';ctx.beginPath();ctx.moveTo(x,yy);ctx.quadraticCurveTo(x+10,yy-4,x+20,yy);ctx.stroke();}
     else if(h.domain==='Sky'){ellipse(ctx,x,yy-11,8+(z%3)*3,4,'#ffffff83');}
     else if(h.family==='climber'){ctx.fillStyle=c[4];ctx.beginPath();ctx.moveTo(x-8,yy+4);ctx.lineTo(x-1,yy-8-z%3*3);ctx.lineTo(x+9,yy+4);ctx.closePath();ctx.fill();}
     else if(id==='tundra'||id==='dunes'){ellipse(ctx,x,yy,7,1.5,c[4]);}
     else{ctx.strokeStyle=c[2];ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+3,yy-5);ctx.stroke();}
   }
   if(h.groundedByWind){
     // Gusts live in the terrain, not on the camera or the animal. Clip at
     // terrain boundaries, and keep them behind creatures and obstacle art.
     ctx.save();ctx.beginPath();ctx.rect(a,y,b-a+1,lane);ctx.clip();
     const travel=motion&&started&&!waiting?elapsed*.10:0,extent=Math.max(1,b-a+80);
     ctx.strokeStyle='#f8fbef';ctx.globalAlpha=.65;ctx.lineWidth=2;ctx.lineCap='round';
     for(let z=0;z<8;z++){
       const x=a+((z*97+travel)%extent)-40,yy=y+35+(z*29)%Math.max(20,lane-70),len=26+(z%3)*13;
       ctx.beginPath();ctx.moveTo(x,yy);ctx.quadraticCurveTo(x+len*.55,yy-9,x+len,yy-4);ctx.stroke();
     }
     ctx.restore();
   }
   if(j>0){ctx.strokeStyle='#ffffff77';ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x1,y+lane);ctx.stroke();ctx.setLineDash([]);}
 }
 const start=wx(0),finish=wx(plan.distance);
 if(plan.relay)for(const leg of plan.legs.slice(1)){
   const boundary=wx(leg.from);if(boundary<0||boundary>w)continue;
   ctx.fillStyle='#fefcf780';ctx.fillRect(boundary-6,y+23,12,lane-29);
   ctx.strokeStyle='#385d53';ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(boundary,y+24);ctx.lineTo(boundary,baseline);ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle='#355342';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('HANDOFF '+leg.index,boundary,y+35);ctx.textAlign='left';
 }
 if(start>=0&&start<w){ctx.strokeStyle='#fffcf7';ctx.setLineDash([4,6]);ctx.beginPath();ctx.moveTo(start,y+24);ctx.lineTo(start,baseline);ctx.stroke();ctx.setLineDash([]);}
 if(finish>0&&finish<w)for(let j=25;j<lane;j+=8){ctx.fillStyle=(j%16===1?'#fff':'#547364');ctx.fillRect(finish-3,y+j,6,8);}
 for(const o of visibleObstacles(plan,left-100,right+100,32)){
   const x=wx(o.position);ctx.lineWidth=3;ctx.strokeStyle='#967850';ctx.fillStyle='#b78d61';
   if(o.type==='air'){ctx.fillStyle='#91a3b0';ctx.strokeStyle='#7b929f';ctx.beginPath();ctx.moveTo(x-10,y+34);ctx.lineTo(x+15,y+34);ctx.lineTo(x+7,y+50);ctx.lineTo(x-15,y+50);ctx.closePath();ctx.fill();ctx.stroke();}
   else if(o.type==='current'){ctx.strokeStyle='#fafff6';ctx.beginPath();ctx.moveTo(x-10,baseline-14);ctx.quadraticCurveTo(x+5,baseline-24,x+16,baseline-14);ctx.stroke();}
   else if(o.type==='climb'){ctx.beginPath();ctx.moveTo(x-13,baseline);ctx.lineTo(x-5,baseline-27);ctx.lineTo(x+11,baseline-22);ctx.lineTo(x+15,baseline);ctx.fill();}
   else if(isJump(o)){
     const height=o.height||40,half=o.type==='combination'?13:11,reach=jumpHalf(o);
     const hurdle=(cx,h)=>{ctx.fillStyle='#966c42';ctx.fillRect(cx-half,baseline-h,5,h);ctx.fillRect(cx+half-5,baseline-h,5,h);ctx.fillStyle='#c99c6a';ctx.fillRect(cx-half-2,baseline-h,half*2+4,7);ctx.fillStyle='#f5dbac';ctx.fillRect(cx-half-2,baseline-h,half*2+4,2);};
     if(o.type==='covered-ditch'){
       const edge=Math.min(o.width*pxPerUnit,reach*pxPerUnit*.65);
       ctx.fillStyle='#594638';ctx.beginPath();ctx.moveTo(x-edge,baseline-4);ctx.lineTo(x+edge,baseline-4);ctx.lineTo(x+edge-7,baseline+7);ctx.lineTo(x-edge+7,baseline+7);ctx.closePath();ctx.fill();
       ctx.fillStyle='#345e63';ctx.fillRect(x-edge+9,baseline+1,Math.max(2,2*edge-18),6);
       ctx.fillStyle='#c29b65';ctx.fillRect(x-edge-5,baseline-7,7,10);ctx.fillRect(x+edge-2,baseline-7,7,10);
     }else if(o.type==='combination'){hurdle(wx(o.position-reach/2),height-8);hurdle(wx(o.position+reach/2),height);}
     else hurdle(x,height);
     if(isCovered(o)){
       const roof=y+4,edge=reach*pxPerUnit;
       ctx.fillStyle='#725a41';ctx.fillRect(x-edge-5,roof,2*edge+10,7);ctx.fillStyle='#997a51';ctx.fillRect(x-edge-5,roof,2*edge+10,3);
       ctx.strokeStyle='#816948';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-edge,roof+7);ctx.lineTo(x-edge,baseline);ctx.moveTo(x+edge,roof+7);ctx.lineTo(x+edge,baseline);ctx.stroke();
     }
   }
   if(o.cluster>1){ctx.fillStyle='#355342';ctx.font='10px system-ui';ctx.fillText('×'+o.cluster,x+4,y+64);}
 }
 const x=wx(distance)+(sample.kind==='stumble'&&!waiting?-Math.sin(Math.PI*sample.phase)*12:0),scale=raceSpriteScale(entry.p,lane,plan);
 let mode=waiting||!started||relay?.handoff?'idle':(sample.kind==='distracted'||sample.kind==='stumble')&&sample.mode==='run'?'walk':sample.mode==='climb'?'walk':sample.mode;
 let lift=mode==='fly'?65:0;
 if(isJump(sample.kind)&&mode!=='fly'&&!waiting&&started&&!relay?.handoff){
   lift=jumpLift(sample.obstacle,sample.phase);mode='jump';
 }
 if(!waiting&&started&&sample.kind==='transition'&&mode==='fly')lift*=sample.phase;
 if(!waiting&&started&&['transition','landing'].includes(sample.kind)&&sample.obstacle?.fromMode==='fly'&&mode!=='fly'){lift=65*(1-sample.phase);if(sample.phase<.8)mode='fly';}
 if(mode==='swim')lift=-8;
 const glow=homelandEffect(entry.p,sample.terrain,TERRAINS[sample.terrain]?.family).glow;
 if(glow){ctx.save();ctx.shadowColor='rgba(255,245,177,'+(.35*glow)+')';ctx.shadowBlur=12*glow;ctx.fillStyle='rgba(255,244,170,'+(.08*glow)+')';ctx.beginPath();ctx.ellipse(x,baseline-42-lift,63,35,0,0,2*Math.PI);ctx.fill();ctx.restore();}
 const phase=mode==='jump'?(sample.phase*(sample.kind==='combination'?2:1))%1:motion&&!waiting&&started?elapsed/(cycles[mode]||cycles.walk)*(sample.intensity==='slow'&&(mode==='fly'||mode==='swim')?.55:1):0;
 if(relay?.next){
   const nx=wx(relay.next.legFrom);
   // A waiting teammate is parked to the side of the exchange zone, not running.
   if(nx>-60&&nx<w+60&&nx-x<width*.70){
     ctx.save();ctx.globalAlpha=.76;
     const offset=58;
     drawSprite(ctx,relay.next.p,nx+offset,baseline,raceSpriteScale(relay.next.p,lane,plan)*.82,1,'idle',0);
     ctx.fillStyle='#355342';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText(relay.next.p.name,nx+offset,baseline-90);ctx.textAlign='left';ctx.restore();
   }
 }
 if(motion&&!waiting&&started)motionVFX(ctx,x,baseline-lift,scale,mode,phase);
 drawSprite(ctx,entry.p,x,baseline-lift,scale,1,mode,phase,false,baseline);
 ctx.fillStyle='hsl('+Math.round(entry.p.hue||0)+' '+Math.round((entry.p.saturation??.52)*100)+'% '+Math.round(48+(entry.p.shade||0)*90)+'%)';ctx.fillRect(0,y,7,lane);ctx.strokeStyle='#fffdf2';ctx.beginPath();ctx.moveTo(0,baseline+6);ctx.lineTo(w,baseline+6);ctx.stroke();
 const smallLane=lane*viewScale<62,textScale=Math.min(smallLane?3:2,1/Math.min(1,Math.max(.01,viewScale)));
 ctx.fillStyle='#305344';ctx.font='bold '+(17*textScale)+'px system-ui';ctx.textAlign='left';ctx.fillText((relay?(entry.team==='you'?'You':entry.team==='rival'?'Rival 1':'Rival 2')+' · ':'')+entry.p.name.slice(0,23),12,y+18*textScale);
 const statusLeft=!smallLane&&x>w*.68,statusX=statusLeft?12:w-14,statusY=statusLeft?y+36*textScale:y+18*textScale;
 ctx.textAlign=statusLeft?'left':'right';ctx.font=(13*textScale)+'px system-ui';ctx.fillText(waiting?((relay?relay.teamFinishMs:entry.finishMs)/1000).toFixed(1)+'s':!started?'Ready':relay?.handoff?'Handoff → '+relay.next.p.name:sample.kind==='transition'&&sample.obstacle?.fromMode==='fly'&&TERRAINS[sample.terrain]?.groundedByWind?'Landing · wind':sample.kind==='landing'?'Landing · tired':sample.kind==='recovering'?'Walking · recovering':sample.kind==='recovery-drill'?'Recovery walk':sample.kind==='slow-swim'?'Slow swim · tired':sample.kind==='distracted'?(sample.mode==='fly'?'Slow flight · distracted':sample.mode==='swim'?'Slow swim · distracted':'Walk · distracted'):sample.kind==='stumble'?'Stumbled · retrying':sample.kind==='tired'?'Tiring':isJump(sample.kind)?(sample.kind==='combination'?'Combo jumps':sample.kind==='covered-ditch'?'Ditch jump':sample.kind==='covered-hurdle'?'Covered jump':'Jump'):sample.kind!=='move'&&sample.kind!=='transition'?sample.kind:mode,statusX,statusY);ctx.font=(11*textScale)+'px system-ui';if(!smallLane)ctx.fillText((relay?'Leg '+(entry.leg+1)+' / '+plan.legs.length+' · ':'')+(TERRAINS[sample.terrain]?.label||'')+(TERRAINS[sample.terrain]?.groundedByWind?' · no flight':''),statusX,statusY+14*textScale);
 const stamina=Math.max(0,Math.min(1,sample.stamina??1)),barX=statusLeft?statusX:statusX-68,barY=statusY+(smallLane?5:20)*textScale;ctx.fillStyle='#e6ebe0c0';ctx.fillRect(barX,barY,68,5);ctx.fillStyle=sample.recovering||stamina<=.25?'#b27a58':'#55846a';ctx.fillRect(barX,barY,68*stamina,5);ctx.textAlign='left';
 ctx.restore();
}
// A creature loses concentration briefly, moving at forty percent of running
// pace; the integrated distance still matches its modelled finish time.
export function courseProgress(fraction,quality,lane=0){
 const u=Math.max(0,Math.min(1,fraction)),length=1-quality,start=.23+(lane%3)*.055;
 const slowed=Math.max(0,Math.min(length,u-start));
 return {position:(u-.6*slowed)/(1-.6*length),distracted:u>=start&&u<start+length&&length>0};
}
function motionVFX(ctx,x,y,scale,mode,phase){
 if(mode==='idle'||mode==='walk')return;
 for(let j=0;j<4;j++){
   const u=((phase*1.8+j/4)%1+1)%1,px=x-scale*(82+u*100),py=y-scale*(mode==='fly'?100:mode==='swim'?78:5+u*14);
   ctx.globalAlpha=(1-u)*.56;
   if(mode==='run')ellipse(ctx,px,py,scale*(5+u*13),scale*(3+u*6),'#a89970');
   else{ctx.fillStyle='#f4fff9';ctx.fillRect(px,py,scale*(9+u*28),Math.max(1.5,scale*3));if(mode==='swim')ellipse(ctx,px,py-10,scale*3,scale*3,'#effffe')}
 }
 ctx.globalAlpha=1;
}
// Fit the canvas to the live stage without distorting the creatures.
export function raceViewport(width,naturalHeight,clientWidth,clientHeight){
 const height=clientWidth>0&&clientHeight>0?Math.max(1,Math.round(width*clientHeight/clientWidth)):naturalHeight;
 const scale=height/naturalHeight;
 return {height,scale,width:width/scale};
}
export function mountScene(canvas,pets,opts={}){
 let stopped=false,handle=0,resizeWatcher;
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,background=factory(w,h);backdrop(background.getContext('2d'),w,h,opts.habitat||'meadow');
 const little=opts.kind==='habitat',race=opts.kind==='race',preview=!little&&!race,geometry=race?(opts.laneLayout||raceLaneLayout(opts.session)):null;
 if(race)courseBackdrop(background.getContext('2d'),w,h,opts,opts.raceEntries||[]);
 const movers=pets.map((p,i)=>({p,x:little?(i+1)*w/(pets.length+1):w/2,y:little?h*.73+(i%3)*h*.088:opts.mode==='swim'?h*.76:h*(opts.previewBaseline??.85),dir:i%2?-1:1,elapsed:(i*.31),mode:'idle',until:700+i*630,phase:i*.19,base:(little?(pets.length>3?.35:.46):.9)*(opts.spriteScale??1),pace:0,progress:0}));
 let last=0,elapsed=opts.finished?(opts.duration||0)+3000:(opts.session?.elapsed||0),t0=0,lastStatus=-1;
 const update=(dt,m)=>{
 if(!little)return;
 m.until-=dt;
 if(m.until<0){if(m.mode==='idle'){m.mode=Math.random()<.12?'run':'walk';m.until=1800+Math.random()*3100;}else{m.mode='idle';m.until=1600+Math.random()*2800;if(Math.random()<.46)m.dir*=-1;}}
 if(m.mode!=='idle'){
   const v=m.mode==='run'?130:34;
   const age={baby:.49,adult:.70,evolved:.87,ascended:1}[m.p.stage]||1;
   m.x+=dt/1000*v*m.dir*m.base/.46*age*(m.p.traits.includes('runner')?1.15:1);
   const edge=95;if(m.x<edge||m.x>w-edge){m.x=Math.max(edge,Math.min(w-edge,m.x));m.dir*=-1;m.mode='idle';m.until=600;}
 }
 };
 function tick(now){
 if(stopped)return;if(!opts.finished)handle=requestAnimationFrame(tick);if(!t0){t0=now;last=now}const dt=Math.min(now-last,100);last=now;
 if(document.hidden&&!opts.finished)return;
 const motion=opts.motion!==false&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!opts.finished&&(motion||race)){if(!opts.session?.paused)elapsed+=dt*racePlaybackRate(opts.session);if(opts.session)opts.session.elapsed=elapsed;}
 // The stage, not the intrinsic canvas, determines the viewport in every
 // layout (including immersive/fullscreen, where older height:auto rules
 // could otherwise crop the lower lanes).
 const stage=race&&canvas.parentElement?.classList?.contains('race-stage')?canvas.parentElement:null;
 const displayWidth=stage?.clientWidth||canvas.clientWidth,displayHeight=stage?.clientHeight||canvas.clientHeight;
 const pixelWidth=race&&displayWidth>0?Math.max(720,Math.min(1920,Math.round(displayWidth*Math.min(2,globalThis.devicePixelRatio||1)))):w;
 const layout=race?raceViewport(pixelWidth,geometry.height,displayWidth,displayHeight):null;
 if(layout&&canvas.width!==pixelWidth)canvas.width=pixelWidth;
 if(layout&&canvas.height!==layout.height)canvas.height=layout.height;
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(race){ctx.save();ctx.scale(layout.scale,layout.scale);ctx.drawImage(background,0,0,layout.width,geometry.height);}
 else if(preview){const aquatic=opts.mode==='swim';ctx.fillStyle=aquatic?'#ddebeb':'#edf4e9';ctx.fillRect(0,0,w,h);if(aquatic){const g=ctx.createLinearGradient(0,h*.62,0,h);g.addColorStop(0,'#a5d9da');g.addColorStop(1,'#8ebbc9');ctx.fillStyle=g;ctx.fillRect(0,h*.62,w,h*.38);}}
 else ctx.drawImage(background,0,0);
 if(race){
 const entries=opts.raceEntries||[],laneCount=geometry.lanes.length;
 const screenScale=layout.scale*(displayWidth>0?displayWidth/pixelWidth:1);
 const drawLane=(i,entry,sample,waiting,started,relay)=>{
   const lane=geometry.lanes[i];
   ctx.save();ctx.translate(0,lane.y);ctx.scale(lane.weight,lane.weight);
   raceLaneView(ctx,layout.width/lane.weight,plan,entry,sample,waiting,started,motion,elapsed,relay,lane.baseHeight,screenScale*lane.weight);
   ctx.restore();
 };
 const countdown=opts.finished?0:Math.max(0,Math.ceil((3000-elapsed)/1000));
 const raceMs=opts.finished?opts.duration:Math.max(0,elapsed-3000),plan=opts.session?.plan;
 let completed=0;const positions=[];
 if(opts.session?.teams)for(const [i,team] of opts.session.teams.entries()){
   const frame=relayFrame(team,raceMs);frame.teamFinishMs=team.finishMs;
   if(frame.finished)completed++;
   positions.push(frame.sample.distance/plan.distance);
   drawLane(i,frame.entry,frame.sample,frame.finished,countdown===0,frame);
 }else for(const [i,m] of movers.entries()){
   const e=entries[i],time=e?.finishMs||opts.duration||9000,waiting=raceMs>=time,started=countdown===0;
   if(waiting)completed++;
   const sample=sampleTimeline(e,Math.min(time,raceMs));if(waiting)sample.distance=plan.distance;
   positions.push(sample.distance/plan.distance);
   drawLane(i,e,sample,waiting,started,null);
 }
 if(countdown>0||(!opts.finished&&raceMs<450&&raceMs>0)){
   const label=countdown||'GO!',cx=layout.width/2,cy=geometry.lanes[geometry.focus].y+geometry.lanes[geometry.focus].height/2;
   ellipse(ctx,cx,cy,35,35,'#335747eb');ctx.fillStyle='#fffbe9';ctx.font='bold 28px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(label),cx,cy);ctx.textAlign='left';ctx.textBaseline='alphabetic';
 }
 ctx.restore();
 const status=countdown?-countdown:Math.floor(raceMs/80);
 if(status!==lastStatus||opts.finished){lastStatus=status;opts.progress?.(completed,laneCount,raceMs,countdown,positions)}
 if(!opts.finished&&completed===laneCount){opts.done?.();opts.done=null;}
 }else for(const m of [...movers].sort((a,b)=>a.y-b.y)){
 if(motion)update(dt,m);
 let mode=preview?opts.mode||'idle':m.mode;
 let y=m.y;
 if(little&&activeTraits(m.p).includes('swimmer')&&(opts.habitat==='lake'||opts.habitat==='reef')&&m.x>w*.58&&mode!=='idle'){mode='swim';y+=12}
 if(little&&activeTraits(m.p).includes('flier')&&opts.habitat==='sky'&&mode!=='idle'){mode='fly';y-=h*.22}
 if(!motion)mode='idle';
 const phase=motion?(elapsed/cycles[mode])+m.phase:0;
 if(little){const id=opts.habitat||'meadow',glow=homelandEffect(m.p,id,TERRAINS[id]?.family).glow;if(glow){ctx.save();ctx.shadowColor='rgba(255,245,170,.45)';ctx.shadowBlur=12*glow;ctx.fillStyle='rgba(255,244,170,'+(.07*glow)+')';ctx.beginPath();ctx.ellipse(m.x,y-35,m.base*100,m.base*75,0,0,2*Math.PI);ctx.fill();ctx.restore()}}
 drawSprite(ctx,m.p,m.x,y,m.base,m.dir,mode,phase,opts.debug);
 }
 }
 ready().then(()=>{if(!stopped){canvas.setAttribute('data-ready','true');if(race&&opts.finished&&typeof ResizeObserver==='function'){resizeWatcher=new ResizeObserver(()=>{if(!stopped){cancelAnimationFrame(handle);handle=requestAnimationFrame(tick)}});resizeWatcher.observe(canvas);}handle=requestAnimationFrame(tick)}}).catch(e=>{canvas.setAttribute('data-error',e.message);ctx.font='18px sans-serif';ctx.fillStyle='#52615a';ctx.fillText('Creature art could not load. Please refresh.',15,35)});
 return ()=>{stopped=true;resizeWatcher?.disconnect();cancelAnimationFrame(handle)};
}
export async function drawThumbnail(canvas,p){
 await ready();if(!canvas.isConnected)return;
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);
 const zoom=Number(canvas.dataset.thumbScale)||1,src=renderFrame(p,'idle',0,false,zoom>1);
 if(zoom===1)c.drawImage(src,0,0,w,h);
 else{
   // Center the visible adult sprite rather than enlarging the transparent margins.
   const {data}=src.getContext('2d').getImageData(0,0,src.width,src.height);
   let left=src.width,right=0,top=src.height,bottom=0;
   for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++)if(data[(y*src.width+x)*4+3]>32){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
   const dw=w*zoom,dh=h*zoom,cx=right>left?(left+right)/2/src.width:.5,cy=bottom>top?(top+bottom)/2/src.height:.5;
   c.drawImage(src,w/2-cx*dw,h/2-cy*dh,dw,dh);
 }
 canvas.dataset.ready='true';
}



