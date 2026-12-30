// Racing 2.0: functional anatomy is separate from inheritable specialties.
export const SPECIALTIES=['runner','jumper','climber','flier','swimmer'];
export const GENE_CAP=120, PREVIOUS_GENE_CAP=120, HOME_MUTATION=.00001;
export const HOME_FAMILIES={
 runner:['meadow','dunes','tundra'],climber:['woodland','crags','mountains'],jumper:['highlands','ravine','logwood'],swimmer:['lake','reef','river'],flier:['sky','updraft','cloudland']
};
export const HOME_IDS=Object.values(HOME_FAMILIES).flat();
export const ANATOMY_CATALOG={
 arms:{standard:'Standard forelegs',runner:'Running forelegs',climber:'Climbing forelegs',swimmer:'Swimming forelegs'},
 legs:{standard:'Standard hindlegs',runner:'Running hocks',jumper:'Spring hindlegs',springhoof:'Spring hooves',climber:'Climbing hindlegs',swimmer:'Paddle hindlegs'},
 paws:{standard:'Standard paws',claws:'Clawed paws',webbed:'Webbed paws',mixed:'Webbed claws',hooves:'Hooves'},
 tail:{standard:'Standard tail',horsehair:'Horsehair tail',balance:'Balance tail',paddle:'Paddle tail',mixed:'Balance paddle tail'},
 back:{none:'No back feature',wing:'Flight wings',downforce:'Downforce wings',fins:'Streamlined fins',greatwing:'Great hybrid wings',ornamental:'Ornamental wings (no flight)'},
 details:{mane:'Mane',armfins:'Forearm fins',tuft:'Chest tuft',eartips:'Ear tufts',plumetail:'Fluffy plume tail',bobtail:'Short bobtail',longtail:'Long sweeping tail (+1 Grip)',softpaws:'Fluffy paws (+1 Recovery)'}
};
export const TAIL_DETAILS=['plumetail','bobtail','longtail'];
export const BREED_ONLY=new Set(['legs:springhoof','paws:mixed','tail:mixed','back:greatwing']);
const pick=(xs,rng)=>xs[Math.min(xs.length-1,Math.floor(rng()*xs.length))];
const unique=(a)=>[...new Set(a)];
export function defaultAnatomy(traits=[]){
 const t=new Set(traits),r=t.has('runner'),j=t.has('jumper'),c=t.has('climber'),s=t.has('swimmer'),f=t.has('flier');
 return {arms:c?'climber':r?'runner':s?'swimmer':'standard',
 legs:r&&j?'springhoof':j?'jumper':r?'runner':s?'swimmer':c?'climber':'standard',
 paws:c&&s?'mixed':c?'claws':s?'webbed':r?'hooves':'standard',
 tail:c&&s?'mixed':c?'balance':s?'paddle':r?'horsehair':'standard',
 back:f?'wing':'none',details:[...(r?['mane']:[]),...(s?['armfins']:[])]};
}
export function normalizeAnatomy(p){
 const defaults=defaultAnatomy(p?.traits),a=p?.anatomy||{};
 const normalized=Object.fromEntries(Object.entries(ANATOMY_CATALOG).map(([k,v])=>[k,k==='details'?(Array.isArray(a[k])?unique(a[k].filter(x=>Object.hasOwn(v,x))):defaults[k]):Object.hasOwn(v,a[k])?a[k]:defaults[k]]));
 const selected=normalized.details.find(x=>TAIL_DETAILS.includes(x));normalized.details=normalized.details.filter(x=>!TAIL_DETAILS.includes(x)||(x===selected&&normalized.tail!=='paddle'&&normalized.tail!=='mixed'));return normalized;
}
export function activeTraits(p){
 const a=normalizeAnatomy(p),has=new Set(p.traits||[]);
 const eligible={runner:['runner','springhoof'].includes(a.legs),jumper:['jumper','springhoof'].includes(a.legs),climber:['claws','mixed'].includes(a.paws),swimmer:['webbed','mixed'].includes(a.paws)||['paddle','mixed'].includes(a.tail),flier:['wing','greatwing'].includes(a.back)};
 return SPECIALTIES.filter(t=>has.has(t)&&eligible[t]);
}
export function founderAnatomy(t,rng=Math.random){
 const a=defaultAnatomy([t]);
 if(t==='runner'&&rng()<.12)a.back='downforce';
 if(t==='swimmer'&&rng()<.12)a.back='fins';
 if(rng()<.18)a.details.push('tuft');
 if(rng()<.12)a.details.push('eartips');
 const decorative=rng();
 if(a.tail!=='paddle'&&a.tail!=='mixed'){if(decorative<.11)a.details.push('plumetail');else if(decorative<.19)a.details.push('bobtail');else if(decorative<.27)a.details.push('longtail');}
 if(rng()<.15)a.details.push('softpaws');
 if(a.back==='none'&&rng()<.07)a.back='ornamental';
 return a;
}
export function childAnatomy(a,b,traits,rng=Math.random){
 const aa=normalizeAnatomy(a),bb=normalizeAnatomy(b),x=defaultAnatomy(traits),t=new Set(traits);
 // Preserve compatible details, and let occasional blended features emerge.
 x.details=unique([...aa.details,...bb.details]).filter(k=>rng()<(aa.details.includes(k)&&bb.details.includes(k)?.90:.52));
 if(t.has('runner')&&rng()<.55&&!x.details.includes('mane'))x.details.push('mane');
 if(t.has('swimmer')&&rng()<.5&&!x.details.includes('armfins'))x.details.push('armfins');
 if(t.has('runner')&&t.has('jumper')){
   if(![aa.legs,bb.legs].includes('springhoof')&&rng()>=.08)x.legs=rng()<.5?'runner':'jumper';
 }
 if(t.has('climber')&&t.has('swimmer')){
   if(![aa.paws,bb.paws].includes('mixed')&&rng()>=.12)x.paws=rng()<.5?'claws':'webbed';
   if(![aa.tail,bb.tail].includes('mixed')&&rng()>=.12)x.tail=rng()<.5?'paddle':'balance';
 }
 if(t.has('flier')){
   if([aa.back,bb.back].includes('greatwing')&&rng()<.55)x.back='greatwing';
   else if([aa.back,bb.back].some(k=>['downforce','fins'].includes(k))&&rng()<.015)x.back='greatwing';
 } else {const inherit=[aa.back,bb.back].filter(k=>['downforce','fins','ornamental'].includes(k));if(inherit.length&&rng()<.50)x.back=pick(inherit,rng);}
 // A pup cannot inherit conflicting tail silhouettes. Retain only a
 // compatible variant that was expressed by one of its parents.
 const tailOptions=x.details.filter(k=>TAIL_DETAILS.includes(k));
 const tailDetail=x.tail==='paddle'||x.tail==='mixed'?null:tailOptions.length>1?pick(tailOptions,rng):tailOptions[0];
 x.details=x.details.filter(k=>!TAIL_DETAILS.includes(k)||k===tailDetail);
 return x;
}
export function homesFor(p){
 const valid=unique((Array.isArray(p?.homelands)?p.homelands:[]).filter(x=>HOME_IDS.includes(x)));
 return valid.length?valid:[HOME_FAMILIES[p?.traits?.[0]]?.[0]||'meadow'];
}
export function childHomes(a,b,rng=Math.random){
 const aa=homesFor(a),bb=homesFor(b),n=Math.min(HOME_IDS.length,Math.min(aa.length,bb.length)+(rng()<HOME_MUTATION?1:0));
 const pool=unique([...aa,...bb]),result=[];
 while(result.length<n){const source=pool.length?pool:HOME_IDS.filter(h=>!result.includes(h));const h=pick(source,rng);result.push(h);const i=pool.indexOf(h);if(i>=0)pool.splice(i,1);}
 return result;
}
export const nativeFamilies=p=>activeTraits(p);
export function homelandEffect(p,terrain,family){
 const home=homesFor(p).includes(terrain),native=nativeFamilies(p).includes(family);
 return {home,native,glow:home?1.25:native?1:0,pace:home?1.045:native?1.02:1};
}
export function normalizeGene(value,storedCap=PREVIOUS_GENE_CAP,cap=GENE_CAP,priorCap=PREVIOUS_GENE_CAP){
 if(!Number.isFinite(value))return 50;
 if(value>=cap||(storedCap===priorCap&&value===priorCap))return cap;
 return Math.max(20,Math.min(cap,value));
}
export const perfectGene=(p,k)=>Number.isFinite(p?.potential?.[k])&&p.potential[k]>=GENE_CAP;
// A pure perfect creature establishes its line; a hybrid must descend
// through verified perfect crosses. Keep proof even when ancestors leave storage.
export function perfectedLine(p,stats){
 const active=activeTraits(p);
 if(!active.length||active.length!==p.traits?.length||!stats.every(k=>perfectGene(p,k)))return [];
 if(active.length===1)return active;
 const proof=Array.isArray(p.perfectLine)?p.perfectLine:[];
 return active.every(t=>proof.includes(t))?active:[];
}
export function inheritPerfectLine(child,a,b,stats){
 const active=activeTraits(child);
 if(!active.length||active.length!==child.traits.length||!stats.every(k=>perfectGene(child,k)))return [];
 if(active.length===1)return active;
 const left=perfectedLine(a,stats),right=perfectedLine(b,stats);
 if(!left.length||!right.length)return [];
 const union=new Set([...left,...right]);
 return active.every(t=>union.has(t))?active:[];
}
export const perfectUltimate=(p,stats)=>perfectedLine(p,stats).length===5;
// Family crosses are permitted in this fictional breeding system. A known
// close relative has a smaller normal inheritance spread, not a stat bonus.
export function familyCross(a,b){
 if(!a||!b||a.id===b.id)return '';
 const ap=a.parents||[],bp=b.parents||[];
 if(ap.includes(b.id)||bp.includes(a.id))return 'Parent & offspring';
 const shared=new Set(ap.filter(id=>bp.includes(id))).size;
 return shared>=2?'Full siblings':shared===1?'Half siblings':'';
}
export function inheritedGene(a,b,k,rng=Math.random){
 const relation=familyCross(a,b),spread=relation==='Half siblings'?1.5:relation?1:2;
 const av=normalizeGene(a.potential?.[k]??(k==='recovery'?a.potential?.endurance:undefined),a.geneCap),bv=normalizeGene(b.potential?.[k]??(k==='recovery'?b.potential?.endurance:undefined),b.geneCap),mixed=(a.traits||[]).join('+')!==(b.traits||[]).join('+');
 const value=Math.max(20,Math.min(GENE_CAP,Math.round(Math.min(av,bv)-spread+(Math.abs(av-bv)+2*spread)*rng())));
 if(value===GENE_CAP&&mixed&&rng()>(av===GENE_CAP&&bv===GENE_CAP?.60:.02))return GENE_CAP-1;
 return value;
}

