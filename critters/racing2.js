import {activeTraits,HOME_FAMILIES,homelandEffect} from './genetics.js?v=023021';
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
export const trainingObstacleCount=(round,seed)=>Math.min(Number.MAX_SAFE_INTEGER,(hash(seed,0)<.5?1:2)*2**Math.floor((Math.max(1,round)-1)/15));
export function coursePlan(habitat,{training=false,round=1,raceLevel=1,rng=Math.random}={}){
 const seed=Math.floor(rng()*2**31);
 // One additional standard-width section each eight levels. Bound extremely
 // high legacy levels to a practical course size; normal 1–100 levels scale fully.
 const extra=Math.min(20,Math.max(0,Math.floor((raceLevel-1)/8)));
 const distance=training?trainingDistance(round):SECTION*(3+Math.floor(rng()*3)+extra);
 return {seed,habitat,training,round,raceLevel,distance,sections:Math.ceil(distance/SECTION),obstacles:training?trainingObstacleCount(round,seed):2+Math.floor(rng()*4)+Math.floor(extra/2)};
}
export function terrainAt(plan,index){
 if(index<=0)return plan.habitat;
 const list=plan.training?HOME_FAMILIES[TERRAINS[plan.habitat].family]:keys;
 const strides=plan.training?[1,2]:[4,7,8,11,13];
 const stride=strides[Math.floor(hash(plan.seed,11)*strides.length)];
 return list[(list.indexOf(plan.habitat)+index*stride)%list.length];
}
export function obstacleAt(plan,i){
 // Shared deterministic evenly spaced obstacles, mildly varied positions.
 const step=plan.distance/(plan.obstacles+1),position=step*(1+i+(.5-hash(plan.seed+41,i))*.46);
 const terrain=terrainAt(plan,Math.floor(position/SECTION)),h=TERRAINS[terrain],roll=hash(plan.seed+57,i);
 const type=roll<.24?'air':h.domain==='Sea'?'current':h.family==='climber'?'climb':'hurdle';
 return {position,type,terrain};
}
function obstacleRange(plan,start,end){
 const step=plan.distance/(plan.obstacles+1);
 return [Math.max(0,Math.floor(start/step)-2),Math.min(plan.obstacles,Math.ceil(end/step)+1)];
}
export function visibleObstacles(plan,start,end,max=80){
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
const timePenalty=(o,mode,s,tags)=>{
 if(o.type==='air')return mode==='fly'?Math.max(.30,1.6-(s.fly||0)*.009):0;
 if(mode==='fly')return 0;
 if(o.type==='current')return Math.max(.22,1.15-s.swim*.008)*(tags.includes('swimmer')?.70:1.25);
 if(o.type==='climb')return Math.max(.20,1.2-s.climb*.008)*(mode==='climb'?.75:1.20);
 return Math.max(.16,1.35-s.jump*.010)*(tags.includes('jumper')?.72:1.20);
};
const transitions=(a,b,s)=>a===b?0:(a==='swim'||b==='swim')?.65+(100-Math.min(100,s.acceleration))*.004:(a==='fly'||b==='fly')?.65:.22;
export function chooseMode(p,s,terrain,dist,obstacles=[],previous='run',skill,challenge){
 const h=TERRAINS[terrain],tags=activeTraits(p),valid=h.domain==='Sea'?['swim']:h.family==='climber'?['run','climb']:['run'];
 if(tags.includes('flier'))valid.push('fly');
 if(skill==='swim'&&h.domain==='Sea'){} // swimming is still optional for winged hybrids
 const eff=homelandEffect(p,terrain,h.family);
 const options=valid.map(mode=>{
 const factors=challengeFactors(p,s,challenge?.plan,challenge?.level,mode,h,skill);
 const pace=2*modeSpeed(p,s,mode,h,skill)*eff.pace*factors.pace;
 const penalty=obstacles.reduce((x,o)=>x+timePenalty(o,mode,s,tags)*(o.cluster||1)*factors.obstacles,0);
 return {mode,pace,penalty,difficultyPace:factors.pace,obstacleFactor:factors.obstacles,cost:dist/pace+transitions(previous,mode,s)*factors.obstacles+penalty};
 });
 return options.sort((a,b)=>a.cost-b.cost)[0];
}
export function buildTimeline(p,s,plan,quality=1,lane=0,skill,creatureLevel=1){
 // Segmented, deterministic timeline. Exact in ordinary play, grouped at
 // extreme late-round counts so arrays do not grow with 2^round.
 const parts=[],tags=activeTraits(p);let elapsed=0,previous='run',weightedPace=0;
 const grouping=Math.max(1,Math.ceil(plan.sections/4096));
 const slowdownAt=.20+(lane%3)*.06,slowEnd=slowdownAt+(1-quality);
 const add=(from,to,dt,mode,terrain,kind='move')=>{if(dt<=0&&to<=from)return;const end=elapsed+Math.max(0,dt);parts.push({from,to,start:elapsed,end,mode,terrain,kind});elapsed=end;};
 for(let i=0;i<plan.sections;i+=grouping){
 const from=i*SECTION,to=Math.min(plan.distance,(i+grouping)*SECTION),dist=to-from,k=terrainAt(plan,i);
 const obs=visibleObstacles(plan,from,to,96),choice=chooseMode(p,s,k,dist,obs,previous,skill,{plan,level:creatureLevel});
 const mode=choice.mode,change=transitions(previous,mode,s)*choice.obstacleFactor;
 weightedPace+=dist*choice.difficultyPace;
 if(change>0)add(from,from,change,mode,k,'transition');
 const beginSlow=plan.distance*slowdownAt,endSlow=plan.distance*slowEnd;
 const move=(a,b)=>{
 if(b<=a)return;
 const splits=[a,...[beginSlow,endSlow].filter(x=>x>a&&x<b),b];
 for(let n=0;n<splits.length-1;n++){let u=splits[n],v=splits[n+1],slow=(u+v)/2>=beginSlow&&(u+v)/2<endSlow;
 add(u,v,(v-u)/choice.pace/(slow?.40:1),mode,k,slow?'distracted':'move');}
 };
 let cursor=from;
 for(const o of obs){move(cursor,o.position);const delay=timePenalty(o,mode,s,tags)*(o.cluster||1)*choice.obstacleFactor;
 if(delay>0)add(o.position,o.position,delay,mode,k,o.type);cursor=o.position;}
 move(cursor,to);previous=mode;
 }
 return {parts,duration:Math.max(1,elapsed*1000),difficultyPace:clamp(weightedPace/Math.max(1,plan.distance),.30,1),difficulty:courseDifficulty(plan)};
}
export function sampleTimeline(entry,ms){
 const p=entry.timeline?.parts;
 if(!p?.length)return {distance:0,mode:'run',kind:'move',terrain:'meadow',phase:0};
 const sec=ms/1000;let lo=0,hi=p.length-1;while(lo<hi){const m=(lo+hi)>>1;if(p[m].end<sec)lo=m+1;else hi=m}
 const t=p[lo],u=clamp((sec-t.start)/Math.max(.00001,t.end-t.start),0,1);
 return {distance:t.from+(t.to-t.from)*u,mode:t.mode,terrain:t.terrain,kind:t.kind,phase:u};
}
