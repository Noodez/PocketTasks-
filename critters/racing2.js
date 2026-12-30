import {activeTraits,HOME_FAMILIES,homelandEffect} from './genetics.js?v=023023';
export const SECTION=320;
const mk=(label,domain,stat,family,types,style)=>({label,domain,stat,family,types,style});
export const TERRAINS={
 meadow:mk('Meadow','Land','speed','runner',['runner','jumper','climber'],'meadow'),
 dunes:mk('Sand flats','Land','speed','runner',['runner','jumper'],'dunes'),
 tundra:mk('Snow plain','Land','speed','runner',['runner','climber'],'tundra'),
 woodland:mk('Woodland','Land','climb','climber',['climber','jumper','runner'],'woodland'),
 crags:mk('Rocky hills','Land','climb','climber',['climber','jumper'],'highlands'),
 mountains:mk('Mountain pass','Land','climb','climber',['climber','flier'],'highlands'),
 highlands:mk('Highland hurdles','Land','jump','jumper',['jumper','climber','flier'],'highlands'),
 ravine:mk('Ravine crossing','Land','jump','jumper',['jumper','flier'],'highlands'),
 logwood:mk('Fallen-log trail','Land','jump','jumper',['jumper','climber'],'woodland'),
 lake:mk('Lakeshore','Sea','swim','swimmer',['swimmer','runner'],'lake'),
 reef:mk('Coral coast','Sea','swim','swimmer',['swimmer','flier'],'reef'),
 river:mk('River passage','Sea','swim','swimmer',['swimmer','flier'],'lake'),
 sky:mk('Sky islands','Sky','fly','flier',['flier','jumper'],'sky'),
 updraft:mk('Updraft valley','Sky','fly','flier',['flier','climber'],'sky'),
 cloudland:mk('Cloudlands','Sky','fly','flier',['flier','runner'],'sky')
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),keys=Object.keys(TERRAINS);
const hash=(seed,i)=>{let x=(seed+Math.imul(i+1,0x9e3779b9))|0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return ((x^(x>>>15))>>>0)/4294967296};
export function roundRate(n){return Math.max(.01,.05-.01*Math.floor((Math.max(1,n)-1)/15))}
export function trainingDistance(n){
 n=Math.max(1,Math.floor(n));let factor=1;for(let r=2;r<=Math.min(n,61);r++)factor*=1+roundRate(r);
 if(n>61)factor*=1.01**(n-61);
 return Math.min(Number.MAX_SAFE_INTEGER,2*SECTION*factor);
}
export const trainingXP=n=>10+Math.floor((Math.max(1,n)-1)/15);
// Course-level XP per meaningful activity: 5 at Lv 1, 1000 at Lv 50.
export const actionXP=lv=>Math.max(5,Math.round(5+995*(Math.max(0,Math.min(100,lv)-1)/49)**2));
export const trainingObstacleCount=(round,seed)=>Math.min(Number.MAX_SAFE_INTEGER,(hash(seed,0)<.5?1:2)*2**Math.floor((Math.max(1,round)-1)/15));
export function coursePlan(habitat,{training=false,round=1,raceLevel=1,skill,rng=Math.random}={}){
 const seed=Math.floor(rng()*2**31);
 // One additional standard-width section each eight levels. Bound extremely
 // high legacy levels to a practical course size; normal 1–100 levels scale fully.
 const extra=Math.min(20,Math.max(0,Math.floor((raceLevel-1)/8)));
 let distance=training?trainingDistance(round):SECTION*(3+Math.floor(rng()*3)+extra);
 const jumping=training&&TERRAINS[habitat].family==='jumper';
 const count=training?trainingObstacleCount(round,seed):2+Math.floor(rng()*4)+Math.floor(extra/2);
 // Room for run-ups, landings and two distinct jumps in a combination.
 const jumpCount=jumping?Math.max(8,Math.min(count*4,Math.floor(distance/80)),Math.floor(distance/160)):0;
 if(jumping)distance=SECTION*Math.ceil(Math.max(distance,jumpCount*160)/SECTION);
 return {seed,habitat,training,round,raceLevel,skill,distance,sections:Math.ceil(distance/SECTION),obstacles:jumping?jumpCount:count};
}
export function terrainAt(plan,index){
 if(plan.relay)return plan.legs.find(l=>index>=l.firstSection&&index<l.firstSection+l.plan.sections)?.habitat||plan.legs.at(-1).habitat;
 if(plan.fixedTerrain)return plan.habitat;
 if(index<=0)return plan.habitat;
 const list=plan.training?HOME_FAMILIES[TERRAINS[plan.habitat].family]:keys;
 const strides=plan.training?[1,2]:[4,7,8,11,13];
 const stride=strides[Math.floor(hash(plan.seed,11)*strides.length)];
 return list[(list.indexOf(plan.habitat)+index*stride)%list.length];
}
export function obstacleAt(plan,i){
 // Shared deterministic evenly spaced obstacles, mildly varied positions.
 if(plan.relay){
   const leg=plan.legs.find(l=>i>=l.firstObstacle&&i<l.firstObstacle+l.plan.obstacles);
   const o=obstacleAt(leg.plan,i-leg.firstObstacle);return {...o,position:o.position+leg.from};
 }
 const jumpCourse=plan.training&&TERRAINS[plan.habitat].family==='jumper';
 // Give each obstacle its own slot, entirely within one terrain section.
 // Even late training rounds cannot cut a jump off at a section boundary.
 let position,slotHalf;
 if(jumpCourse){position=80+i*160;slotHalf=78;}
 else{
   const section=Math.min(plan.sections-1,Math.floor(i*plan.sections/plan.obstacles));
   const first=Math.ceil(section*plan.obstacles/plan.sections),last=Math.ceil((section+1)*plan.obstacles/plan.sections);
   const start=section*SECTION,end=Math.min(start+SECTION,plan.distance),slot=(end-start)/Math.max(1,last-first);
   position=start+(i-first+.5+(hash(plan.seed+41,i)-.5)*.065)*slot;
   slotHalf=slot*.46;
 }
 const terrain=terrainAt(plan,Math.floor(position/SECTION)),h=TERRAINS[terrain],roll=hash(plan.seed+57,i);
 const types=['hurdle','combination','covered-hurdle','covered-ditch'];
 const type=jumpCourse||plan.kind==='obstacles'?types[(jumpCourse?Math.floor(i/2):i)%4]:h.domain==='Sea'?'current':h.domain==='Sky'?'air':roll<.12?'air':h.family==='climber'?'climb':types[Math.floor(hash(plan.seed+73,i)*types.length)];
 const height=Math.round(34+Math.min(20,courseDifficulty(plan)*.20)+roll*9);
 return {position,type,terrain,height:type==='covered-ditch'?0:height,width:type==='covered-ditch'?26:type==='combination'?36:12,
   slotHalf,jumpHalf:Math.min(type==='combination'?73:48,slotHalf)};
}
// The displayed hurdle, takeoff, and landing use the same course coordinates.
export const jumpHalf=o=>o.jumpHalf||48;
export function jumpLift(o,phase){
 const peaks=o.type==='combination'?2:1,u=clamp(phase,0,1);
 const arc=Math.abs(Math.sin(Math.PI*u*peaks))**.70;
 return (o.type==='covered-ditch'?35:(o.height||40)+14)*arc;
}
// The lineup preview and generated race share this deterministic terrain order.
export const RELAY_TEAMS=['you','rival','rival2'];
export const COURSE_TYPES={mixed:'Mixed terrain',land:'All land',obstacles:'Obstacle challenge',endurance:'Endurance'};
export function relayTerrains(habitat,count,seed=0,kind='mixed'){
 if(kind==='land'||kind==='obstacles'){
   const land=keys.filter(k=>TERRAINS[k].domain==='Land');
   const first=kind==='obstacles'?(TERRAINS[habitat]?.family==='jumper'?habitat:'highlands'):land.includes(habitat)?habitat:'meadow';
   const pool=(kind==='obstacles'?land.filter(k=>TERRAINS[k].family==='jumper'):land).filter(k=>k!==first);
   return [first,...Array.from({length:count-1},(_,i)=>pool.splice(Math.floor(hash(seed,82+i)*pool.length),1)[0])];
 }
 const terrains=[habitat],domains=['Land','Sea','Sky'];
 const rest=domains.filter(d=>d!==TERRAINS[habitat].domain);
 if(hash(seed,81)<.5)rest.reverse();
 for(const d of rest.slice(0,count-1)){
   const choices=keys.filter(k=>TERRAINS[k].domain===d);
   terrains.push(choices[Math.floor(hash(seed,82+terrains.length)*choices.length)]);
 }
 return terrains;
}
export function relayPlan(habitat,count,seed,raceLevel,kind='mixed'){
 const terrains=relayTerrains(habitat,count,seed,kind),legs=[];let distance=0,sections=0,obstacles=0;
 for(const [i,terrain] of terrains.entries()){
   const base=(count===1?3:2)+Math.min(9,Math.floor((raceLevel-1)/16)),n=kind==='endurance'?Math.ceil(base*1.8):kind==='obstacles'?Math.max(2,base):base;
   const plan={seed:Math.floor(hash(seed,91+i)*2**31),habitat:terrain,fixedTerrain:true,training:false,raceLevel,kind,
     sections:n,distance:n*SECTION,obstacles:kind==='obstacles'?n*2:kind==='endurance'?Math.max(1,Math.floor(n/3)):Math.max(2,Math.ceil(n/2)+1)};
   legs.push({index:i,habitat:terrain,from:distance,to:distance+plan.distance,firstSection:sections,firstObstacle:obstacles,plan});
   distance+=plan.distance;sections+=n;obstacles+=plan.obstacles;
 }
 return {relay:true,seed,habitat:terrains[0],training:false,raceLevel,kind,legs,distance,sections,obstacles};
}
export function relayFrame(team,ms){
 const entries=team.entries,finished=ms>=team.finishMs;
 const entry=entries.find(e=>ms<e.endMs)||entries.at(-1);
 const index=entry.leg,previous=entries[index-1],handoff=!!previous&&ms<entry.startMs;
 const active=handoff?previous:entry;
 const elapsed=handoff?active.finishMs:Math.max(0,Math.min(active.finishMs,ms-active.startMs));
 const sample=sampleTimeline(active,elapsed);
 sample.distance=active.legFrom+(finished||handoff?active.legDistance:sample.distance);
 return {entry:active,sample,finished,handoff,next:entries[active.leg+1],previous:entries[active.leg-1]};
}
function obstacleRange(plan,start,end){
 if(plan.training&&TERRAINS[plan.habitat].family==='jumper')return [Math.max(0,Math.floor(start/160)-2),Math.min(plan.obstacles,Math.ceil(end/160)+2)];
 const first=Math.max(0,Math.floor(start/SECTION)),last=Math.min(plan.sections,Math.floor(end/SECTION)+1);
 return [Math.max(0,Math.ceil(first*plan.obstacles/plan.sections)-1),Math.min(plan.obstacles,Math.ceil(last*plan.obstacles/plan.sections)+1)];
}
export function visibleObstacles(plan,start,end,max=80){
 if(plan.relay)return plan.legs.flatMap(l=>l.to<start||l.from>end?[]:visibleObstacles(l.plan,start-l.from,end-l.from,max).map(o=>({...o,position:o.position+l.from})));
 const [a,b]=obstacleRange(plan,start,end),stride=Math.max(1,Math.ceil((b-a)/max)),r=[];
 for(let i=a;i<b;i+=stride){let o=obstacleAt(plan,i);if(o.position>=start&&o.position<=end)r.push({...o,cluster:stride});}
 return r;
}
export function modeSpeed(p,s,mode,h,skill){
 const tags=activeTraits(p),has=x=>tags.includes(x);
 const avg=(main)=>Math.max(15, (s[main]||25)*.72+s.endurance*.18+s.acceleration*.10);
 let speed=mode==='fly'?avg('fly')*(has('flier')?1:0):mode==='swim'?avg('swim')*(has('swimmer')?1:.48):mode==='climb'?avg('climb')*(has('climber')?1:.55):avg('speed');
 if(mode==='run'&&h.domain==='Sky')speed*=.69;
 if(mode==='run'&&h.family==='climber')speed*=.66;
 if(mode==='run'&&h.family==='jumper')speed*=.74;
 if(skill&&skill!==h.stat&&mode==='run')speed=.65*speed+.35*avg(skill);
 return Math.max(14,speed);
}
// Level demand increases with the field and with each 15-round training tier.
// Equal-level, suitably equipped creatures are unaffected. Poor mode-specific
// power adds a smaller penalty on top of the level mismatch.
export function courseDifficulty(plan){
 const base=Math.max(1,Number(plan?.raceLevel)||1);
 const pressure=plan?.training?Math.min(18,3*Math.floor((Math.max(1,plan.round||1)-1)/15)):0;
 return base+pressure;
}
export function challengeFactors(p,s,plan,creatureLevel,mode,h,skill){
 if(!plan)return {pace:1,obstacles:1};
 const demand=courseDifficulty(plan),own=Math.max(1,Number(creatureLevel)||1);
 const relative=clamp(Math.sqrt((own+8)/(demand+8)),.35,1);
 const statDemand=40+.55*Math.min(100,demand-1);
 const power=modeSpeed(p,s,mode,h,skill);
 const deficit=clamp(1-power/statDemand,0,1),pressure=clamp((demand-1)/25,0,1);
 const pace=clamp(relative*(1-.40*deficit*pressure),.30,1);
 return {pace,obstacles:1+(1-pace)*.65};
}
export const isJump=o=>['hurdle','covered-hurdle','covered-ditch','combination'].includes(typeof o==='string'?o:o.type);
export const isCovered=o=>['covered-hurdle','covered-ditch'].includes(typeof o==='string'?o:o.type);
const timePenalty=(o,mode,s,tags)=>{
 if(o.type==='air')return mode==='fly'?Math.max(.30,1.6-(s.fly||0)*.009):0;
 if(mode==='fly')return 0;
 if(o.type==='current')return Math.max(.22,1.15-s.swim*.008)*(tags.includes('swimmer')?.70:1.25);
 if(o.type==='climb')return Math.max(.20,1.2-s.climb*.008)*(mode==='climb'?.75:1.20);
 return Math.max(.20,1.35-s.jump*.010)*(tags.includes('jumper')?.72:1.20)*(1+(o.height||0)/65+(o.width||0)/90)*(o.type==='combination'?2:1);
};
const transitions=(a,b,s)=>a===b?0:(a==='swim'||b==='swim')?.65+(100-Math.min(100,s.acceleration))*.004:(a==='fly'||b==='fly')?.65:.22;
const energyCost=mode=>({run:.85,fly:1.65,swim:1.0,climb:1.25})[mode]||.85;
const staminaCapacity=s=>3.0+Math.max(0,s.endurance||50)/23;
export const staminaPace=remaining=>clamp(.62+.50*remaining,.62,1);
export function jumpFailureChance(p,s,o,quality=1,stamina=1,difficulty=1){
 const confident=p.personality?.confidence??50,tag=activeTraits(p).includes('jumper')?13:0;
 const demand=35+(o.height||35)*.80+(o.type==='combination'?13:0)+(o.type==='covered-ditch'?5:0)+Math.min(22,difficulty*.21);
 const power=(s.jump||0)+tag+(s.acceleration||0)*.12+(confident-50)*.30;
 return clamp(.06+(demand-power)*.006+(1-quality)*.16+(1-stamina)*.22,.012,.65);
}
export function chooseMode(p,s,terrain,dist,obstacles=[],previous='run',skill,challenge){
 const h=TERRAINS[terrain],tags=activeTraits(p),valid=h.domain==='Sea'?['swim']:h.family==='climber'?['run','climb']:['run'];
 if(tags.includes('flier')&&!obstacles.some(isCovered))valid.push('fly');
 if(skill==='swim'&&h.domain==='Sea'){} // swimming is still optional for winged hybrids
 const eff=homelandEffect(p,terrain,h.family);
 const options=valid.map(mode=>{
 const factors=challengeFactors(p,s,challenge?.plan,challenge?.level,mode,h,skill);
 const pace=2*modeSpeed(p,s,mode,h,skill)*eff.pace*factors.pace;
 const penalty=obstacles.reduce((x,o)=>x+timePenalty(o,mode,s,tags)*(o.cluster||1)*factors.obstacles,0);
 const stamina=challenge?.stamina??1,next=Math.max(0,stamina-dist/SECTION*energyCost(mode)/staminaCapacity(s));
 const projected=staminaPace((stamina+next)/2),reserve=mode==='fly'&&challenge?.plan?dist/pace*.09*(1-next):0;
 return {mode,pace,penalty,difficultyPace:factors.pace,obstacleFactor:factors.obstacles,cost:dist/pace/projected+transitions(previous,mode,s)*factors.obstacles+penalty+reserve};
 });
 return options.sort((a,b)=>a.cost-b.cost)[0];
}
export function buildTimeline(p,s,plan,quality=1,lane=0,skill,creatureLevel=1){
 // Segmented, deterministic timeline. Exact in ordinary play, grouped at
 // extreme late-round counts so arrays do not grow with 2^round.
 const parts=[],tags=activeTraits(p);let elapsed=0,previous='run',weightedPace=0,energy=1,failedJumps=0,clearedJumps=0;
 const grouping=Math.max(1,Math.ceil(plan.sections/4096));
 const slowdownAt=.20+(lane%3)*.06,slowEnd=slowdownAt+(1-quality);
 const add=(from,to,dt,mode,terrain,kind='move',obstacle)=>{if(dt<=0&&to<=from)return;const end=elapsed+Math.max(0,dt);const drain=(to-from)/SECTION*energyCost(mode)/staminaCapacity(s)+(isJump(kind)?.028:kind==='stumble'?.020:0),next=clamp(energy-drain,0,1);parts.push({from,to,start:elapsed,end,mode,terrain,kind,staminaFrom:energy,staminaTo:next,...(obstacle?{obstacle}:{})});energy=next;elapsed=end;};
 for(let i=0;i<plan.sections;i+=grouping){
 const from=i*SECTION,to=Math.min(plan.distance,(i+grouping)*SECTION),dist=to-from,k=terrainAt(plan,i);
 const obs=visibleObstacles(plan,from,to,96).filter(o=>o.position>=from&&(o.position<to||to===plan.distance)),beginSlow=plan.distance*slowdownAt,endSlow=plan.distance*slowEnd;
 // Decide movement mode independently on open stretches and under roofed
 // obstacles. A flying creature can land, jump, and take off again.
 const regions=[];let regionStart=from,open=[];
 const push=(a,b,obstacles)=>{if(b>a||obstacles.length)regions.push({a,b,obstacles});};
 for(const o of obs){
   if(!isCovered(o)){open.push(o);continue;}
   const half=Math.min(jumpHalf(o)+32,o.slotHalf||jumpHalf(o)+32);
   const a=Math.max(regionStart,o.position-half),b=Math.min(to,o.position+half);
   push(regionStart,a,open);push(a,b,[o]);open=[];regionStart=b;
 }
 push(regionStart,to,open);
 for(const region of regions){
 const choice=chooseMode(p,s,k,region.b-region.a,region.obstacles,previous,skill,{plan,level:creatureLevel,stamina:energy});
 const mode=choice.mode,change=transitions(previous,mode,s)*choice.obstacleFactor;
 weightedPace+=(region.b-region.a)*choice.difficultyPace;
 if(change>0)add(region.a,region.a,change,mode,k,'transition',{fromMode:previous});
 // Acceleration training uses marked stop-and-start sections.
 if(skill==='acceleration'&&mode==='run'&&region.a===from&&i>0)add(from,from,Math.max(.25,1.4-s.acceleration*.008),mode,k,'restart');
 const move=(a,b)=>{
 if(b<=a)return;
 const splits=[a,...[beginSlow,endSlow].filter(x=>x>a&&x<b),b];
 for(let n=0;n<splits.length-1;n++){let u=splits[n],v=splits[n+1],slow=(u+v)/2>=beginSlow&&(u+v)/2<endSlow;
 const endEnergy=Math.max(0,energy-(v-u)/SECTION*energyCost(mode)/staminaCapacity(s));
 add(u,v,(v-u)/choice.pace/staminaPace((energy+endEnergy)/2)/(slow?.40:1),mode,k,slow?'distracted':energy<.28?'tired':'move');}
 };
 let cursor=region.a;
 for(const o of region.obstacles){
   if(isJump(o)&&mode!=='fly'){
     const half=jumpHalf(o);
     const a=Math.max(cursor,Math.min(region.b,o.position-half)),b=Math.max(a,Math.min(region.b,o.position+half));
     move(cursor,a);
     const delay=timePenalty(o,mode,s,tags)*(o.cluster||1)*choice.obstacleFactor;
     const attempts=o.type==='combination'?2:1,fail=jumpFailureChance(p,s,o,quality,energy,courseDifficulty(plan));
     // Seeded checks are stable on pause/fullscreen and cannot stall forever.
     if(hash(plan.seed+Math.floor(o.position*53),lane+301)<fail){
       failedJumps++;const recovery=clamp(1.8-(s.acceleration||0)*.009-(s.focus||0)*.003,.45,1.8);
       add(a,a,recovery+delay*.35,mode,k,'stumble',o);
     }
     clearedJumps+=attempts*(o.cluster||1);
     add(a,b,(b-a)/choice.pace/staminaPace(energy)+delay,mode,k,o.type,{...o,takeoff:a,landing:b});cursor=b;
   }else{
     const position=Math.max(cursor,Math.min(region.b,o.position));
     move(cursor,position);const delay=timePenalty(o,mode,s,tags)*(o.cluster||1)*choice.obstacleFactor;
     if(delay>0)add(position,position,delay,mode,k,o.type,o);cursor=position;
   }
 }
 move(cursor,region.b);previous=mode;
 }
 }
 return {parts,duration:Math.max(1,elapsed*1000),difficultyPace:clamp(weightedPace/Math.max(1,plan.distance),.30,1),difficulty:courseDifficulty(plan),failedJumps,clearedJumps,stamina:energy};
}
export function sampleTimeline(entry,ms){
 const p=entry.timeline?.parts;
 if(!p?.length)return {distance:0,mode:'run',kind:'move',terrain:'meadow',phase:0};
 const sec=ms/1000;let lo=0,hi=p.length-1;while(lo<hi){const m=(lo+hi)>>1;if(p[m].end<sec)lo=m+1;else hi=m}
 const t=p[lo],u=clamp((sec-t.start)/Math.max(.00001,t.end-t.start),0,1);
 return {distance:t.from+(t.to-t.from)*u,mode:t.mode,terrain:t.terrain,kind:t.kind,phase:u,obstacle:t.obstacle,stamina:(t.staminaFrom??1)+((t.staminaTo??1)-(t.staminaFrom??1))*u};
}


export function activityCounts(timeline,crowd=1){
 const counts={},add=(k,n)=>{if(n>0)counts[k]=(counts[k]||0)+n;};
 let lastMode=null,wasDistracted=false;
 for(const part of timeline.parts){
   const n=Math.max(0,part.to-part.from)/SECTION,mode=part.mode;
   if(n>0){
     add(({run:'speed',fly:'fly',swim:'swim',climb:'climb'})[mode]||'speed',n*(part.kind==='distracted'&&mode==='run'?.25:1));
     add('endurance',n);
     if(part.kind!=='distracted')add('focus',n*(crowd>1?1:.5));
     if(mode==='run'&&(lastMode!==mode||wasDistracted&&part.kind!=='distracted'))add('acceleration',1);
     lastMode=mode;wasDistracted=part.kind==='distracted';
   }
   if(part.kind==='restart'||part.kind==='stumble')add('acceleration',1);
   if(isJump(part.kind)&&mode!=='fly')add('jump',(part.obstacle?.cluster||1)*(part.kind==='combination'?2:1));
   if(part.kind==='climb')add('climb',part.obstacle?.cluster||1);
   if(part.kind==='current'&&mode==='swim')add('swim',part.obstacle?.cluster||1);
   if(part.kind==='air'&&mode==='fly')add('fly',part.obstacle?.cluster||1);
 }
 return counts;
}
