export const UPDATE='Creature Update', SCHEMA=1, STORE='pocket-stable-creatures-v1', HOUR=3600000;
export const TRAITS=['runner','jumper','climber','flier','swimmer'];
export const TYPES={
 runner:{label:'Runner',hue:0,color:'#ce605b',part:'Long, slender running legs',benefit:'Speed & acceleration',drawback:'Less climbing grip'},
 jumper:{label:'Jumper',hue:115,color:'#77ad64',part:'Powerful hindquarters',benefit:'Jump power',drawback:'Higher energy use'},
 climber:{label:'Climber',hue:28,color:'#d39a57',part:'Gripping claws & flexible tail',benefit:'Climbing control',drawback:'Lower top speed'},
 flier:{label:'Flier',hue:282,color:'#a48bcf',part:'Feathered wings',benefit:'Air travel',drawback:'Wing drag & energy use'},
 swimmer:{label:'Swimmer',hue:214,color:'#6c9ece',part:'Webbed paws & paddle tail',benefit:'Swimming speed',drawback:'Less dry-land grip'}
};
export const MARKINGS=['plain','blaze','socks','freckles','piebald','blanket','dapple','sable','countershaded','mask','saddle','roan','brindle','spotted','points','collar','marbled','tipped','tobiano','overo','mealy','dorsal','mottled','ringtail','eartips','two-tone'];
export const MARKING_LABELS={plain:'Solid',blaze:'Face blaze',socks:'Socks',freckles:'Freckles',piebald:'Piebald',blanket:'Spotted blanket',dapple:'Dapple',sable:'Sable',countershaded:'Pale belly',mask:'Face mask',saddle:'Saddle',roan:'Roan',brindle:'Brindle',spotted:'Spotted',points:'Dark points',collar:'White collar',marbled:'Marbled',tipped:'Pale tips',tobiano:'Tobiano',overo:'Overo',mealy:'Mealy muzzle',dorsal:'Dorsal stripe',mottled:'Mottled',ringtail:'Ringed tail',eartips:'Dark ear tips','two-tone':'Two-tone'};
export const STATS=['speed','acceleration','jump','climb','fly','swim','endurance'];
export const STAT_LABELS={speed:'Speed',acceleration:'Acceleration',jump:'Jump power',climb:'Grip',fly:'Flight',swim:'Swim speed',endurance:'Endurance'};
export const STAGES=['baby','juvenile','adolescent','adult'],DURATIONS={baby:24*HOUR,juvenile:24*HOUR,adolescent:48*HOUR,adult:0},EGG_TIME=12*HOUR,SLOTS=12,PARTY=6;
export const HABITATS={meadow:{label:'Meadow',domain:'Land',stat:'speed',types:['runner','jumper','climber']},woodland:{label:'Woodland',domain:'Land',stat:'climb',types:['climber','jumper','runner']},highlands:{label:'Highlands',domain:'Land',stat:'jump',types:['jumper','climber','flier']},sky:{label:'Sky islands',domain:'Sky',stat:'fly',types:['flier','jumper']},lake:{label:'Lakeshore',domain:'Sea',stat:'swim',types:['swimmer','runner']},reef:{label:'Coral coast',domain:'Sea',stat:'swim',types:['swimmer','flier']}};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),cap=s=>s[0].toUpperCase()+s.slice(1);
const num=(x,d,a,b)=>Number.isFinite(x)?clamp(x,a,b):d;
const id=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+'-'+Date.now().toString(36);
const random=(a,b,rng=Math.random)=>a+(b-a)*rng();
const choice=(a,rng=Math.random)=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
const sorted=t=>TRAITS.filter(x=>t?.includes(x));
const names=['Pip','Moss','Pebble','Fern','Clover','Poppy','Lark','Juniper','Bramble','Wren','Dew','Tansy','Maple','Aster','Fable','Sprout','Echo','Opal','Sunny','Mica','Nova','Briar','Cricket','Cedar','River','Ripple'];
export const specialtyKey=t=>sorted(t).join('+');
export function mixedHue(a,b,t=.5){return ((a+(((b-a+540)%360)-180)*t)%360+360)%360}
export function traitHue(t){return t.map(x=>TYPES[x].hue).reduce((a,b,i)=>i?mixedHue(a,b,1/(i+1)):b,0)}
export function randomCoat(traits,rng=Math.random){
 const base=traitHue(traits),range=traits.length===1?22:28;
 return {hue:(base+random(-range,range,rng)+360)%360,saturation:random(.36,.78,rng),shade:random(-.18,.18,rng),marking:rng()<.20?'plain':choice(MARKINGS.slice(1),rng)};
}
export function defaultCritterData(){return {version:SCHEMA,pets:[],eggs:[],discovered:[],party:[],active:null,adopted:false,habitat:'meadow',raceWins:0,best:{},flags:[]}}
function normalizePet(p,now=Date.now()){
 const traits=sorted(p?.traits);if(!traits.length||!p?.id||typeof p.id!=='string')return null;
 return {...p,name:String(p.name||'Critter').slice(0,30),traits,hue:num(p.hue,traitHue(traits),0,359.999),saturation:num(p.saturation,.52,.30,.83),shade:num(p.shade,0,-.20,.22),stage:STAGES.includes(p.stage)?p.stage:'adult',stageEnd:num(p.stageEnd,now,0,Number.MAX_SAFE_INTEGER),lastFed:num(p.lastFed,0,0,Number.MAX_SAFE_INTEGER),xp:num(p.xp,0,0,1e9),parents:Array.isArray(p.parents)?p.parents.filter(x=>typeof x==='string').slice(0,2):[],marking:MARKINGS.includes(p.marking)?p.marking:'plain',potential:Object.fromEntries(STATS.map(k=>[k,num(p.potential?.[k],50,20,120)])),training:Object.fromEntries(STATS.map(k=>[k,num(p.training?.[k],0,0,30)])),mutationRates:Object.fromEntries(['specialties','hue','saturation','shade','marking',...STATS].map(k=>[k,num(p.mutationRates?.[k],.001,.0001,.05)])),mutations:Array.isArray(p.mutations)?p.mutations:[]};
}
export function normalizeData(raw,now=Date.now()){
 const d=defaultCritterData();if(!raw)return d;
 d.pets=(Array.isArray(raw.pets)?raw.pets:[]).map(p=>normalizePet(p,now)).filter(Boolean);
 d.pets=d.pets.filter((p,i,a)=>a.findIndex(q=>q.id===p.id)===i);
 d.eggs=(Array.isArray(raw.eggs)?raw.eggs:[]).filter(e=>e&&typeof e.id==='string'&&Number.isFinite(e.readyAt)&&e.child).map(e=>({...e,child:normalizePet(e.child,now)})).filter(e=>e.child).slice(0,SLOTS);
 d.discovered=[...new Set([...(Array.isArray(raw.discovered)?raw.discovered:[]).filter(x=>typeof x==='string'),...d.pets.map(p=>specialtyKey(p.traits))])];
 d.party=[...new Set((Array.isArray(raw.party)?raw.party:[]).filter(x=>d.pets.some(p=>p.id===x)))].slice(0,PARTY);
 if(!Array.isArray(raw.party)&&d.pets.length)d.party=d.pets.slice(0,PARTY).map(p=>p.id);
 d.active=d.party.includes(raw.active)?raw.active:d.party[0]||null;d.adopted=!!raw.adopted||d.pets.length>0;
 d.habitat=Object.hasOwn(HABITATS,raw.habitat)?raw.habitat:'meadow';
 d.raceWins=num(raw.raceWins,0,0,1e9);d.best=raw.best&&typeof raw.best==='object'?raw.best:{};
 d.flags=Array.isArray(raw.flags)?raw.flags.slice(0,20):[];
 advance(d,now);return d;
}
export function founder(type,rng=Math.random){if(!TRAITS.includes(type))type=choice(TRAITS,rng);return {id:id(),name:choice(names,rng),traits:[type],...randomCoat([type],rng),stage:'adult',stageEnd:0,lastFed:0,xp:0,parents:[],potential:Object.fromEntries(STATS.map(k=>[k,Math.round(random(39,75,rng))])),training:Object.fromEntries(STATS.map(k=>[k,0])),mutationRates:Object.fromEntries(['specialties','hue','saturation','shade','marking',...STATS].map(k=>[k,random(.0001,.05,rng)])),mutations:[]}}
export function inheritTraits(a,b,rng=Math.random){
 const aa=sorted(a),bb=sorted(b),u=sorted([...aa,...bb]),max=Math.max(aa.length,bb.length);
 let n=rng()<.5?aa.length:bb.length;
 if(max===1&&u.length===2)n=rng()<.5?1:2;
 if(u.length>max&&rng()<.01)n=max+1;
 n=clamp(n,1,u.length);
 const result=[],pool=[...u];
 while(result.length<n){const weights=pool.map(t=>aa.includes(t)&&bb.includes(t)?3:1);let roll=rng()*weights.reduce((x,y)=>x+y,0),i=0;while(i<pool.length-1&&(roll-=weights[i])>=0)i++;result.push(pool.splice(i,1)[0]);}
 return sorted(result);
}
export function childOf(a,b,rng=Math.random,{mutate=true}={}){
 const traits=inheritTraits(a.traits,b.traits,rng),p=founder(traits[0],rng);p.traits=traits;p.parents=[a.id,b.id];p.stage='baby';p.stageEnd=0;p.hue=(mixedHue(a.hue,b.hue,random(.05,.95,rng))+360)%360;p.marking=rng()<.5?a.marking:b.marking;
 const inherited=(key,fallback,min,max,variation)=>clamp(random(Math.min(a[key]??fallback,b[key]??fallback)-variation,Math.max(a[key]??fallback,b[key]??fallback)+variation,rng),min,max);
 p.saturation=inherited('saturation',.52,.30,.83,.035);p.shade=inherited('shade',0,-.20,.22,.025);
 for(const k of STATS)p.potential[k]=Math.round(clamp(random(Math.min(a.potential[k],b.potential[k])-2,Math.max(a.potential[k],b.potential[k])+2,rng),20,120));
 for(const k in p.mutationRates)p.mutationRates[k]=clamp(random(Math.min(a.mutationRates?.[k]??.001,b.mutationRates?.[k]??.001),Math.max(a.mutationRates?.[k]??.001,b.mutationRates?.[k]??.001),rng),.0001,.05);
 if(mutate)for(const [k,rate] of Object.entries(p.mutationRates)){if(rng()>=rate/100)continue;let before,after;
 if(k==='specialties'){before=[...p.traits];const available=TRAITS.filter(t=>!p.traits.includes(t));if(!available.length)continue;p.traits=sorted([...p.traits,choice(available,rng)]);after=p.traits}
 else if(k==='hue'){before=p.hue;after=p.hue=(p.hue+random(-70,70,rng)+360)%360}
 else if(k==='marking'){before=p.marking;after=p.marking=choice(MARKINGS.filter(x=>x!==before),rng)}
 else if(k==='saturation'){before=p.saturation;after=p.saturation=clamp(before+random(-.18,.18,rng),.30,.83)}
 else if(k==='shade'){before=p.shade;after=p.shade=clamp(before+random(-.12,.12,rng),-.20,.22)}
 else{before=p.potential[k];after=p.potential[k]=clamp(before+(rng()<.5?-3:3),20,120);if(before===after)continue;}
 p.mutations.push({gene:k,before,after,rate});
 }
 return p;
}
export function addPet(d,p){
 const used=new Set(d.pets.map(q=>q.name));if(used.has(p.name))p.name=names.find(n=>!used.has(n))||p.name+' '+(d.pets.length+1);
 d.pets.push(p);if(d.party.length<PARTY)d.party.push(p.id);if(!d.active)d.active=p.id;
 const key=specialtyKey(p.traits);if(!d.discovered.includes(key))d.discovered.push(key);return p;
}
export function advance(d,now=Date.now()){
 let changed=false;
 for(const p of d.pets){while(p.stage!=='adult'&&p.stageEnd<=now){p.stage=STAGES[STAGES.indexOf(p.stage)+1];p.stageEnd=p.stage==='adult'?0:p.stageEnd+DURATIONS[p.stage];changed=true}}
 return changed;
}
export function breedEgg(d,a,b,now=Date.now(),rng=Math.random){
 advance(d,now);
 if(!a||!b||a.id===b.id||a.stage!=='adult'||b.stage!=='adult')throw Error('Choose two different adult creatures.');
 if(a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(x=>b.parents.includes(x)))throw Error('Choose unrelated creatures.');
 if(d.eggs.length>=SLOTS)throw Error('All 12 hatchery slots are occupied.');
 const egg={id:id(),readyAt:now+EGG_TIME,child:childOf(a,b,rng)};d.eggs.push(egg);return egg;
}
export function hatch(d,eggId,now=Date.now()){
 const e=d.eggs.find(x=>x.id===eggId);if(!e||e.readyAt>now)throw Error('This egg is still incubating.');
 d.eggs=d.eggs.filter(x=>x.id!==eggId);e.child.stage='baby';e.child.stageEnd=now+DURATIONS.baby;return addPet(d,e.child);
}
export function feed(d,p,now=Date.now()){
 advance(d,now);if(p.lastFed&&now-p.lastFed<2*HOUR)throw Error('This creature is still full.');
 p.lastFed=now;p.xp+=5;if(p.stage!=='adult')p.stageEnd=Math.max(now,p.stageEnd-HOUR);advance(d,now);
}
export function stats(p){
 const s=Object.fromEntries(STATS.map(k=>[k,p.potential[k]+p.training[k]]));
 const t=p.traits,has=x=>t.includes(x);
 if(has('runner')){s.speed+=22;s.acceleration+=12;s.climb-=12}
 if(has('jumper')){s.jump+=23;s.endurance-=9}
 if(has('climber')){s.climb+=25;s.speed-=9}
 if(has('flier')){s.fly+=35;s.speed-=5;s.endurance-=12}else s.fly=0;
 if(has('swimmer')){s.swim+=26;s.climb-=8;s.acceleration-=5}
 const grow={baby:.38,juvenile:.65,adolescent:.86,adult:1}[p.stage]||1;
 return Object.fromEntries(STATS.map(k=>[k,Math.max(0,Math.round(s[k]*grow))]));
}
export const level=p=>1+Math.floor(Math.sqrt(p.xp/30));
export function train(p,k){if(!STATS.includes(k))return; p.training[k]=Math.min(30,p.training[k]+1);p.xp+=10}
export function formatTime(ms){if(ms<=0)return 'Ready';const n=Math.max(1,Math.ceil(ms/1000)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return h?h+'h '+m+'m':m?m+'m '+s+'s':s+'s'}
