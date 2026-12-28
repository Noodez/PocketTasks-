import './rig.js?v=02307';
const R=window.CreatureRig;
const factory=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let loading,rig,frames=new Map();
export function ready(){
 if(!loading)loading=(async()=>{
 const meta=await fetch(new URL('./parts-meta.json?v=02307',import.meta.url)).then(r=>{if(!r.ok)throw Error('Creature assets unavailable');return r.json()});
 const images=Object.fromEntries(await Promise.all(Object.keys(meta).map(async name=>{const im=new Image();im.src=new URL('./parts/'+name+'.webp?v=02307',import.meta.url);await im.decode();return [name,im]})));
 rig=R.createRig(images,meta,factory);return rig;
 })();
 return loading;
}
const fps=14,cycles={idle:7600,walk:840,run:570,swim:1100,fly:800};
export function renderFrame(p,mode='idle',phase=0,debug=false,high=false){
 const count=mode==='idle'?38:mode==='walk'?14:mode==='run'?12:14;
 const i=((Math.floor(phase*count)%count)+count)%count;
 const key=[p.traits.join('+'),Math.round(p.hue),Math.round((p.shade??0)*100),Math.round((p.saturation??.52)*100),p.stage,p.marking,mode,i,debug,high].join('|');
 if(frames.has(key))return frames.get(key);
 const density=high?1:.5,c=factory(R.WIDTH*density,R.HEIGHT*density),ctx=c.getContext('2d');ctx.scale(density,density);
 rig.render(ctx,p.traits,{stage:p.stage,hue:p.hue,shade:p.shade,saturation:p.saturation,marking:p.marking,mode,phase:i/count*2*Math.PI,debug});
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
 const p=palettes[habitat]||palettes.meadow,gradient=ctx.createLinearGradient(0,0,0,h);gradient.addColorStop(0,p.sky);gradient.addColorStop(1,p.sky2);ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 ellipse(ctx,w*.80,48,27,27,'#fff5dbaa');
 if(habitat==='sky'){for(let i=0;i<9;i++){let x=(i*117+40)%w,y=25+(i%3)*30;ellipse(ctx,x,y,54,13,'#fff9efb8');ellipse(ctx,x+25,y-8,32,16,'#fff9efb8')}}
 ctx.fillStyle=p.hills;ctx.beginPath();ctx.moveTo(0,h*.46);ctx.bezierCurveTo(w*.15,h*.25,w*.22,h*.36,w*.38,h*.40);ctx.bezierCurveTo(w*.57,h*.17,w*.70,h*.48,w,h*.30);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
 ctx.fillStyle=p.near;ctx.beginPath();ctx.moveTo(0,h*.53);ctx.bezierCurveTo(w*.2,h*.37,w*.43,h*.67,w*.61,h*.49);ctx.bezierCurveTo(w*.79,h*.38,w*.92,h*.44,w,h*.48);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
 if(habitat==='woodland'){for(let i=0;i<10;i++){let x=i*w/9,hh=45+(i*17%43);ctx.fillStyle='#73967c';ctx.fillRect(x-3,h*.57-hh,6,hh);ellipse(ctx,x,h*.54-hh,25,hh*.57,'#87a98b');ellipse(ctx,x-13,h*.54-hh*.8,18,hh*.4,'#81a487')}}
 ctx.fillStyle=p.ground;ctx.beginPath();ctx.moveTo(0,h*.64);ctx.quadraticCurveTo(w*.45,h*.46,w,h*.61);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
 if(habitat==='lake'||habitat==='reef'){ctx.fillStyle=p.water;ctx.beginPath();ctx.moveTo(w*.32,h*.61);ctx.bezierCurveTo(w*.43,h*.46,w*.74,h*.60,w,h*.45);ctx.lineTo(w,h);ctx.lineTo(w*.57,h);ctx.bezierCurveTo(w*.62,h*.81,w*.15,h*.83,w*.32,h*.61);ctx.fill();for(let i=0;i<21;i++){let x=w*.53+(i*71)%(w*.43),y=h*.64+(i*17)%(h*.33);ellipse(ctx,x,y,8+(i%3)*3,1.1,'#e1f5e9a0')}}
 for(let i=0;i<43;i++){let x=(i*137+35)%w,y=h*.67+(i*23)%(h*.30);if((habitat==='lake'||habitat==='reef')&&x>w*.44)continue;ellipse(ctx,x,y,2+(i%3),.85,p.dark);if(i%7===0){ctx.fillStyle='#ffead1';ctx.fillRect(x-1,y-3,3,3);ctx.strokeStyle=p.dark;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-2,y-6);ctx.stroke()}}
}
function drawSprite(ctx,p,x,y,scale,dir,mode,phase,debug=false){
 if(mode!=='fly'&&mode!=='swim')ellipse(ctx,x,y+1,scale*114,scale*11,'#38513b24');
 ctx.save();ctx.translate(x,y);ctx.scale(scale*dir,scale);ctx.drawImage(renderFrame(p,mode,phase,debug,scale>.65),-R.WIDTH/2,-R.FLOOR,R.WIDTH,R.HEIGHT);ctx.restore();
 if(mode==='swim'){
 const line=y-scale*79,rx=scale*200;
 ctx.save();ctx.beginPath();ctx.ellipse(x,line+scale*30,rx,scale*49,0,0,Math.PI*2);ctx.clip();
 const wave=ctx.createLinearGradient(0,line,0,y);wave.addColorStop(0,'#b3e2e48c');wave.addColorStop(1,'#88bccaad');ctx.fillStyle=wave;ctx.fillRect(x-rx,line,rx*2,y-line+4);ctx.restore();
 ctx.strokeStyle='#edfcf6b8';ctx.lineWidth=scale*2.2;ctx.beginPath();ctx.moveTo(x-rx,line+Math.sin(phase*Math.PI*2)*2);ctx.quadraticCurveTo(x-rx/2,line-4,x-rx/3,line);ctx.moveTo(x+rx*.5,line);ctx.quadraticCurveTo(x+rx*.8,line-3,x+rx,line+2);ctx.stroke();
 }
}
const raceTop=116,raceLane=146,raceBottom=18;
export const raceCanvasHeight=count=>raceTop+raceLane*Math.max(1,count)+raceBottom;
const coursePalette={
 meadow:['#e2ebc2','#c8db9d','#a1bd83','#f7ebc9','#c4ac79'],
 woodland:['#d0e2b8','#b7cb9e','#80a27a','#d7bfa0','#ae926c'],
 highlands:['#d9ded0','#bdcbbb','#8ca89e','#e1d7c0','#aaac9a'],
 sky:['#e0f0f5','#bbd9e6','#9dc7dc','#f8fbf9','#b7cddb'],
 lake:['#b0dedd','#91cdd0','#65abb7','#dff7ed','#70b7c0'],
 reef:['#a9e0dd','#80ccd0','#63b4bd','#e3f8ee','#61b6bb']
};
function courseBackdrop(ctx,w,h,opts,entries){
 const loc=opts.habitat||'meadow',water=opts.raceMode==='swim',air=opts.raceMode==='fly',c=coursePalette[loc]||coursePalette.meadow;
 const startX=125,finishX=w-125,top=raceTop,lane=raceLane;
 backdrop(ctx,w,top+35,loc);
 // An illustrated horizon and pennant poles frame the course.
 ctx.strokeStyle='#64796d';ctx.lineWidth=2;
 for(const x of [startX,finishX]){
   ctx.beginPath();ctx.moveTo(x,top-12);ctx.lineTo(x,18);ctx.stroke();
   ctx.fillStyle=x===startX?'#44765d':'#ba8d4c';
   ctx.beginPath();ctx.moveTo(x,18);ctx.lineTo(x+47,28);ctx.lineTo(x,40);ctx.closePath();ctx.fill();
 }
 ctx.strokeStyle='#8b9f8c';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(startX,41);ctx.quadraticCurveTo(w/2,66,finishX,41);ctx.stroke();
 for(let i=1;i<10;i++){const x=startX+(finishX-startX)*i/10,y=41+12*4*i/10*(1-i/10);ctx.fillStyle=['#d2996b','#729b82','#f1d296'][i%3];ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.lineTo(x,y+14);ctx.fill()}
 ctx.font='bold 19px system-ui';ctx.fillStyle='#365347';ctx.textAlign='center';ctx.fillText('START',startX,top-15);ctx.fillText('FINISH',finishX,top-15);ctx.textAlign='left';
 for(let i=0;i<entries.length;i++){
   const y=top+i*lane,rival=entries[i].team==='rival';
   const grad=ctx.createLinearGradient(0,y,0,y+lane);grad.addColorStop(0,c[0]);grad.addColorStop(.70,c[1]);grad.addColorStop(1,c[2]);ctx.fillStyle=grad;ctx.fillRect(0,y,w,lane);
   if(!air&&!water){ctx.fillStyle=c[3];ctx.beginPath();ctx.moveTo(0,y+lane-35);ctx.quadraticCurveTo(w*.36,y+lane-41,w*.68,y+lane-37);ctx.lineTo(w,y+lane-40);ctx.lineTo(w,y+lane-6);ctx.lineTo(0,y+lane-6);ctx.fill();}
   for(let j=0;j<23;j++){
     const x=(29+j*83+i*37)%w,yy=y+42+(j*19+i*13)%86;
     if(water){ctx.strokeStyle='#f4fff8a0';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,yy);ctx.quadraticCurveTo(x+10,yy-3,x+22,yy);ctx.stroke();if(j%7===0)ellipse(ctx,x+14,yy-12,2.8,2.8,'#eafbf5b0')}
     else if(air){if(j%4===0){ellipse(ctx,x,yy,20,5,'#ffffff66');ellipse(ctx,x+10,yy-4,12,7,'#ffffff77')}}
     else if(j%4===0){ctx.strokeStyle=c[2];ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x-3,yy-6);ctx.moveTo(x,yy);ctx.lineTo(x+4,yy-8);ctx.stroke();if(j%8===0)ellipse(ctx,x+5,yy-8,2.5,2.5,'#fff4c7')}
     else ellipse(ctx,x,yy,2.6,1,c[4]+'66');
   }
   ctx.fillStyle=rival?'#c18c59':'#4a856b';ctx.fillRect(0,y,7,lane);
   ctx.strokeStyle='#fff8eccc';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y+lane-1);ctx.lineTo(w,y+lane-1);ctx.stroke();
 }
 ctx.strokeStyle='#fffdf2bb';ctx.lineWidth=3;ctx.setLineDash([7,7]);ctx.beginPath();ctx.moveTo(startX,top);ctx.lineTo(startX,h-raceBottom);ctx.stroke();ctx.setLineDash([]);
 for(let y=top;y<h-raceBottom;y+=10){let k=Math.floor((y-top)/10)%2;ctx.fillStyle=k?'#fffdf2':'#5e7768';ctx.fillRect(finishX-5,y,5,Math.min(10,h-raceBottom-y));ctx.fillStyle=k?'#5e7768':'#fffdf2';ctx.fillRect(finishX,y,5,Math.min(10,h-raceBottom-y))}
 ctx.fillStyle=c[2];ctx.fillRect(0,h-raceBottom,w,raceBottom);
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
export function mountScene(canvas,pets,opts={}){
 let stopped=false,handle=0;
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,background=factory(w,h);backdrop(background.getContext('2d'),w,h,opts.habitat||'meadow');
 const little=opts.kind==='habitat',race=opts.kind==='race',preview=!little&&!race;
 if(race)courseBackdrop(background.getContext('2d'),w,h,opts,opts.raceEntries||[]);
 const movers=pets.map((p,i)=>({p,x:little?(i+1)*w/(pets.length+1):w/2,y:little?h*.73+(i%3)*h*.088:opts.mode==='swim'?h*.76:h*.85,dir:i%2?-1:1,elapsed:(i*.31),mode:'idle',until:700+i*630,phase:i*.19,base:little?(pets.length>3?.35:.46):.9,pace:0,progress:0}));
 let last=0,elapsed=opts.finished?opts.duration||0:0,t0=0,lastStatus=-1;
 const update=(dt,m)=>{
 if(!little)return;
 m.until-=dt;
 if(m.until<0){if(m.mode==='idle'){m.mode=Math.random()<.12?'run':'walk';m.until=1800+Math.random()*3100;}else{m.mode='idle';m.until=1600+Math.random()*2800;if(Math.random()<.46)m.dir*=-1;}}
 if(m.mode!=='idle'){
   const v=m.mode==='run'?130:34;
   const age={baby:.49,juvenile:.70,adolescent:.87,adult:1}[m.p.stage]||1;
   m.x+=dt/1000*v*m.dir*m.base/.46*age*(m.p.traits.includes('runner')?1.15:1);
   const edge=95;if(m.x<edge||m.x>w-edge){m.x=Math.max(edge,Math.min(w-edge,m.x));m.dir*=-1;m.mode='idle';m.until=600;}
 }
 };
 function tick(now){
 if(stopped)return;if(!opts.finished)handle=requestAnimationFrame(tick);if(!t0){t0=now;last=now}const dt=Math.min(now-last,100);last=now;
 if(document.hidden&&!opts.finished)return;
 const motion=opts.motion!==false&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!opts.finished&&(motion||race))elapsed+=dt;
 ctx.clearRect(0,0,w,h);
 if(preview){const aquatic=opts.mode==='swim';ctx.fillStyle=aquatic?'#ddebeb':'#edf4e9';ctx.fillRect(0,0,w,h);if(aquatic){const g=ctx.createLinearGradient(0,h*.62,0,h);g.addColorStop(0,'#a5d9da');g.addColorStop(1,'#8ebbc9');ctx.fillStyle=g;ctx.fillRect(0,h*.62,w,h*.38);}}
 else ctx.drawImage(background,0,0);
 if(race){
 const entries=opts.raceEntries||[],laneCount=movers.length,top=raceTop,lane=raceLane,startX=125,finishX=w-125;
 const countdown=opts.finished?0:Math.max(0,Math.ceil((3000-elapsed)/1000));
 const raceMs=opts.finished?opts.duration:Math.max(0,elapsed-3000);
 let completed=0;
 for(const [i,m] of movers.entries()){
   const e=entries[i],time=e?.finishMs||opts.duration||9000,u=Math.min(1,raceMs/time);
   const {position,distracted}=courseProgress(u,e?.concentration??1,i);
   const waiting=u>=1,started=countdown===0;
   if(waiting)completed++;
   const land=opts.raceMode==='run';
   const pose=land?(!started||waiting?'idle':distracted?'walk':'run'):opts.raceMode;
   const scale=.43,y=top+(i+1)*lane-10,x=startX+(finishX-startX)*position;
   const phase=motion&&!opts.finished?elapsed/cycles[pose]*(distracted&&!land?.4:1)+m.phase:0;
   if(motion&&started&&!waiting)motionVFX(ctx,x,y,scale,pose,phase);
   drawSprite(ctx,m.p,x,y,scale,1,pose,waiting?0:phase);
   // Readable lane header above the sprite, and a compact status at right.
   ctx.fillStyle=e.team==='rival'?'#715136':'#305b47';ctx.font='bold 20px system-ui';ctx.textAlign='left';
   ctx.fillText(m.p.name.slice(0,24),18,top+i*lane+28);
   ctx.font='bold 17px system-ui';ctx.textAlign='right';
   ctx.fillText(waiting?(opts.training&&!opts.finished?'Waiting · ':'')+(time/1000).toFixed(1)+'s':started&&distracted?'Distracted':started?'Racing':'Ready',w-17,top+i*lane+28);ctx.textAlign='left';
 }
 if(countdown>0||(!opts.finished&&raceMs<500)){
   const label=countdown||'GO!',cx=w/2;
   ellipse(ctx,cx,top+laneCount*lane/2,45,45,'#335747eb');
   ctx.fillStyle='#fffbe9';ctx.font='bold 39px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(label),cx,top+laneCount*lane/2);ctx.textAlign='left';ctx.textBaseline='alphabetic';
 }
 const status=countdown?-countdown:Math.floor(raceMs/100);
 if(status!==lastStatus||opts.finished){lastStatus=status;opts.progress?.(completed,laneCount,raceMs,countdown)}
 if(!opts.finished&&completed===laneCount){opts.done?.();opts.done=null;}
 }else for(const m of [...movers].sort((a,b)=>a.y-b.y)){
 if(motion)update(dt,m);
 let mode=preview?opts.mode||'idle':m.mode;
 let y=m.y;
 if(little&&m.p.traits.includes('swimmer')&&(opts.habitat==='lake'||opts.habitat==='reef')&&m.x>w*.58&&mode!=='idle'){mode='swim';y+=12}
 if(little&&m.p.traits.includes('flier')&&opts.habitat==='sky'&&mode!=='idle'){mode='fly';y-=h*.22}
 if(!motion)mode='idle';
 const phase=motion?(elapsed/cycles[mode])+m.phase:0;
 drawSprite(ctx,m.p,m.x,y,m.base,m.dir,mode,phase,opts.debug);
 }
 }
 ready().then(()=>{if(!stopped){canvas.setAttribute('data-ready','true');handle=requestAnimationFrame(tick)}}).catch(e=>{canvas.setAttribute('data-error',e.message);ctx.font='18px sans-serif';ctx.fillStyle='#52615a';ctx.fillText('Creature art could not load. Please refresh.',15,35)});
 return ()=>{stopped=true;cancelAnimationFrame(handle)};
}
export async function drawThumbnail(canvas,p){await ready();if(!canvas.isConnected)return;const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);const src=renderFrame(p,'idle');c.drawImage(src,0,0,w,h);canvas.dataset.ready='true'}
