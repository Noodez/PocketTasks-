'use strict';
const STORE='pocket-stable-v1', DAY=86400000;
const animals=[['Pip','🐱','Kitten',1],['Mochi','🐰','Bunny',2],['Sprout','🐸','Frog',3],['Biscuit','🐶','Puppy',4],['Pebble','🦊','Fox',6],['Nova','🐼','Panda',8],['Ember','🐲','Dragon',11],['Luna','🦄','Unicorn',15],['Clover','🦦','Otter',18],['Puddle','🐢','Turtle',21],['Tide','🐙','Kraken',25],['Summit','🐐','Mountain Goat',12],['Frost','🐺','Wolf',12],['Flipper','🦭','Seal',1],['Sky','🦅','Eagle',2]];
animals.push(['Phoenix','🐦‍🔥','Phoenix',25],['Kitsu','🦊','Kitsune',20],['Splash','🐬','Dolphin',20],['Gryph','🦅','Griffin',20]);
const legacySpeciesCount=animals.length;
animals.push(...[["Moonhowl", "🐺", "Moonhowl", 1], ["Rippleback", "🦦", "Rippleback", 1], ["Bamboopip", "🐭", "Bamboopip", 1], ["Stripefin", "🐯", "Stripefin", 1], ["Flutterfang", "🦋", "Flutterfang", 1], ["Tidehound", "🐬", "Tidehound", 1], ["Frillwhisker", "🐱", "Frillwhisker", 1], ["Embertoe", "🐲", "Embertoe", 1], ["Cinderbrush", "🦊", "Cinderbrush", 1], ["Skydancer", "🐴", "Pegasus", 1], ["Starbloom", "🦄", "Alicorn", 1]]);
const collectibleSpecies=[...animals.slice(legacySpeciesCount).map((_,i)=>i+legacySpeciesCount),7];
const stableCapacity=6;
const catalog=[['Bow','🎀',35],['Top Hat','🎩',50],['Flower','🌸',40],['Crown','👑',120],['Sparkles','✨',60],['Ribbon','🎗️',30],['Sunglasses','🕶️',65],['Leaf','🍃',35],['Star','⭐',75],['Tiara','💎',140],['Mushroom','🍄',45],['Party Hat','🥳',55],['Heart','💗',70],['Butterfly','🦋',90],['Scarf','🧣',70],['Halo','😇',125],['Moon','🌙',80],['Bubbles','🫧',50]];
const statNames=['speed','swim','climb','endure','recover'];
// Species-specific natural ranges: Speed, Swim, Climb, Endure, Recover.
// Every species has 2–3 strong suits and at least one clear weakness.
const speciesRanges=[
 [[65,90],[20,45],[80,100],[60,85],[55,80]], // Cat
 [[80,100],[15,35],[55,80],[75,95],[55,80]], // Rabbit
 [[25,50],[85,100],[75,95],[55,80],[50,75]], // Frog
 [[65,90],[55,80],[30,55],[75,95],[65,90]], // Dog
 [[75,100],[20,45],[65,90],[75,95],[60,85]], // Fox
 [[25,50],[40,65],[65,90],[80,100],[20,45]], // Panda
 [[75,95],[70,95],[80,100],[75,95],[35,60]], // Dragon
 [[85,100],[65,90],[60,85],[80,100],[35,60]], // Unicorn
 [[45,70],[85,100],[60,85],[75,95],[70,95]], // Otter
 [[15,35],[80,100],[15,40],[85,100],[50,75]],
 [[65,85],[90,100],[60,85],[80,100],[65,90]],[[60,85],[20,45],[85,100],[75,95],[55,80]],[[85,100],[40,65],[65,85],[80,95],[60,80]],[[20,45],[85,100],[15,35],[65,85],[60,85]],[[65,85],[20,40],[85,100],[55,80],[65,85]]
];

speciesRanges.push([[80,95],[55,80],[90,100],[80,95],[55,80]],[[80,95],[45,65],[60,80],[75,90],[65,85]],[[45,70],[85,100],[25,50],[75,90],[65,85]],[[65,85],[35,55],[85,100],[75,90],[65,85]]);
const rivalNameSources=[['Gr|ace','Ja|mes','Cl|aire','Bl|ake','Br|ooke','Ch|ase','Fa|ith','Gr|ant','Pa|ige','Cl|ark','Qu|inn','Sc|ott','Sh|ane','Dr|ake','Re|ese'],['Kay|lin','Jay|den','Sar|ah','Ma|son','Chy|na','Cal|vin','Han|nah','Mar|cus','Ra|chel','Ash|ton','Jas|mine','Lo|gan','Char|lotte','Con|nor','Par|ker'],['Mari|anne','Ben|jamin','Nat|alie','Nich|olas','Abi|gail','An|thony','Saman|tha','Dom|inic','Re|becca','Oli|ver','Jes|sica','Juli|an','Caro|line','Zach|ary','Gabri|elle']];
const rivalNamePools=rivalNameSources.map(list=>[0,1].map(i=>[...new Set(list.map(n=>n.split('|')[i]))]));
const pickRandom=a=>a[Math.floor(Math.random()*a.length)];
speciesRanges.push([[70,92],[30,55],[75,95],[65,87],[48,74]], // Moonhowl
 [[38,62],[85,100],[55,78],[74,97],[45,70]], // Rippleback
 [[56,80],[30,54],[75,96],[50,74],[73,92]], // Bamboopip
 [[68,90],[74,96],[40,65],[69,92],[50,75]], // Stripefin
 [[44,68],[22,46],[87,100],[48,76],[70,93]], // Flutterfang
 [[62,86],[86,100],[35,60],[70,92],[58,82]], // Tidehound
 [[58,82],[76,96],[69,90],[45,70],[64,85]], // Frillwhisker
 [[56,82],[35,59],[85,100],[75,95],[43,68]], // Embertoe
 [[75,96],[24,50],[64,87],[58,81],[78,96]], // Cinderbrush
 [[84,100],[26,50],[70,91],[60,84],[49,74]], // Pegasus
 [[77,98],[48,73],[70,91],[75,95],[37,63]] // Alicorn
);
const rarityTiers=[{name:'Common',color:'#ffffff',race:46,starter:20},{name:'Uncommon',color:'#43a65c',race:25,starter:25},{name:'Rare',color:'#3b82f6',race:15,starter:25},{name:'Epic',color:'#a855f7',race:7,starter:15},{name:'Legendary',color:'#d9a520',race:3,starter:10},{name:'Pearlescent',color:'#d6a7ea',race:4,starter:5}];
const speciesTier=[0,1,1,0,2,3,4,4,3,2,4,2,3,0,1,4,5,5,5,2,1,0,2,3,2,1,3,4,4,5];
function validPetRarity(value){return Number.isInteger(value)&&value>=0&&value<rarityTiers.length}
function petRarity(species,pets=s.pets){
  return validPetRarity(pets?.[species]?.rarity)?pets[species].rarity:speciesTier[species]??0;
}
function rollPetRarity(){
  let ticket=Math.random()*rarityTiers.reduce((sum,tier)=>sum+tier.race,0);
  return rarityTiers.findIndex(tier=>(ticket-=tier.race)<0);
}
function rarityOrder(i){return petRarity(i)}
function rarityBadge(i){let r=rarityTiers[petRarity(i)];return '<span class="chip" style="background:'+r.color+';color:#171717;border:1px solid #777">'+r.name+'</span>'}
function weightedSpecies(pool,mode='race',previous=[]){let weights=pool.map(i=>rarityTiers[speciesTier[i]][mode]/speciesTier.filter(t=>t===speciesTier[i]).length*Math.pow(.12,previous.filter(x=>x===i).length));let roll=Math.random()*weights.reduce((a,b)=>a+b,0);for(let j=0;j<pool.length;j++){roll-=weights[j];if(roll<0)return pool[j]}return pool.at(-1)}
const pupDescriptions={
  Moonhowl:'Practices tiny howls at the moon, then sleeps through breakfast.',
  Rippleback:'Pockets shiny river pebbles under its shell for later.',
  Bamboopip:'Builds a bamboo-leaf nest with a secret snack corner.',
  Stripefin:'Slides down snowy hills and pretends every landing was on purpose.',
  Flutterfang:'Spins little silk hammocks and flutters when it gets excited.',
  Tidehound:'Fetches floating sticks and brings them back with a splash.',
  Frillwhisker:'Its feathery gills wiggle whenever you say its name.',
  Embertoe:'Claims the warmest rock and stretches its tiny wings in the sun.',
  Cinderbrush:'Collects fallen feathers and puffs up when you admire them.',
  Unicorn:'Gently nudges sleepy friends awake with its velvety nose.',
  Pegasus:'Practices tiny takeoffs and gets distracted by every cloud.',
  Alicorn:'Tucks its wings around its friends like a soft little blanket.'
};
const starterChoiceCount=4;
function preferNewOffers(candidates,previous){
  const fresh=candidates.filter(species=>!previous.includes(species));
  return fresh.length?fresh:candidates;
}
function starterRoll(existing=[],pets=s.pets,previous=[]){
  const isRare=species=>petRarity(species,pets)>=2;
  const guaranteed=Math.min(2,collectibleSpecies.filter(isRare).length);
  let choices=[...new Set(existing)].filter(i=>collectibleSpecies.includes(i)).slice(0,starterChoiceCount);
  if(choices.filter(i=>!isRare(i)).length>starterChoiceCount-guaranteed)choices=[];
  while(choices.length<starterChoiceCount){
    const rareNeeded=guaranteed-choices.filter(isRare).length;
    const candidates=collectibleSpecies.filter(i=>!choices.includes(i)&&
      (starterChoiceCount-choices.length>rareNeeded||isRare(i)));
    choices.push(weightedSpecies(preferNewOffers(candidates,previous),'starter'));
  }
  return choices;
}
function returningStarterRoll(existing,owned,previous=[]){
  const choices=[...new Set(existing)].filter(i=>collectibleSpecies.includes(i)).slice(0,starterChoiceCount);
  while(choices.length<starterChoiceCount){
    const available=collectibleSpecies.filter(i=>!choices.includes(i));
    const newPets=available.filter(i=>!owned.includes(i));
    choices.push(weightedSpecies(preferNewOffers(newPets.length?newPets:available,previous),'starter'));
  }
  return choices;
}
const nameWords=[
[['Jay','Mar','Cal','Ken','El','Sam','Ros','Ben','Ash','Lia','Nico','Em','Theo','Ari','Dani','Jo','Max','Kai'],['den','ibel','vin','dra','ena','uel','alie','jamin','ley','na','las','ilia','dor','elle','son','anna','ine','lyn']],
[['Mochi','Peach','Tiny','Honey','Berry','Boba','Puff','Lemon','Sugar','Mint','Cocoa','Sunny','Cherry','Bunny','Mallow','Cookie'],['Bean','Paws','Bun','Moth','Cloud','Pop','Petal','Sprout','Puff','Bear','Bee','Drop','Kit','Bloom','Star','Cake']],
[['Void','Frost','Pixel','Shadow','Neon','Cyber','Nova','Storm','Iron','Ghost','Turbo','Rogue','Blaze','Echo','Lunar','Glitch'],['Runner','Byte','Fox','Blade','Core','Wolf','Knight','Dash','Quest','Zero','Shift','Spark','Rift','Pulse','Wing','Strike']],
[['milo','bella','noodl','frog','alex','jules','sam','ivy','luna','kai','olive','bee','fin','toby','poppy','sage'],['lover','plays','here','online','daily','time','world','stuff','vibes','life','fan','zone']],
[['Ae','Sol','Nyth','El','Vael','Syl','Thal','Iri','Lun','Eir','Kael','Or','Zel','Myr','Ari','Fae'],['lora','wyn','eris','vani','ith','ara','orin','iel','essa','ion','aris','eth','ora','une','ael','is']],
[['Wet','Soup','Toasty','Angry','Sleepy','Wobbly','Crunchy','Tiny','Lost','Spicy','Confused','Sneaky','Soggy','Fancy','Grumpy','Bouncy'],['Sock','Goblin','Bread','Bean','Potato','Spoon','Pickle','Toast','Noodle','Goose','Muffin','Chair','Bug','Turnip','Waffle','Rock']]];
function randomRivalName(used=new Set(),styles=new Set()){let groups=[0,1,2,3,4,5].filter(i=>!styles.has(i));let g=pickRandom(groups.length?groups:[0,1,2,3,4,5]);styles.add(g);for(let n=0;n<200;n++){let a=pickRandom(nameWords[g][0]),b=pickRandom(nameWords[g][1]),num=10+Math.floor(Math.random()*90),patterns=g===0?[a+b,a+b+num,a+b+'s',a+b+'_'+num]:g===1?[a+b,b+a,a+b+num,a+'_'+b]:g===2?[a+b,'x'+a+'x',a+num,a+'_'+b]:g===3?[a,'just'+a,a+b+num,'its'+a]:g===4?[a+b,a+b+num,a+b+'a',a+b+'yn']:[a+b,b+a,a+b+num,a+'_'+b];let name=pickRandom(patterns);if(!used.has(name.toLowerCase())&&!/ass|fuck|shit|bitch|cunt|dick|cock|piss|slut|whore|fag|nigg|rape|twat|crap/i.test(name)){used.add(name.toLowerCase());return name}}let fallback='Trainer'+id();used.add(fallback.toLowerCase());return fallback}
function localDate(date=new Date()){let y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');return `${y}-${m}-${d}`}
function dayCount(iso){return Math.round(new Date(iso+'T12:00:00').getTime()/DAY)}
function isoPlus(iso,days){let d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+days);return localDate(d)}
function id(){return Math.random().toString(36).slice(2)+Date.now().toString(36)}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function attr(v){return esc(v)}
function toast(msg){let node=document.getElementById('toast');node.innerHTML=`<div class="toast">${esc(msg)}</div>`;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>node.innerHTML='',2600)}
function levelStart(lv){let total=0;for(let i=1;i<lv;i++)total+=Math.round(70*Math.pow(1.22,i-1));return total}function levelEnd(lv){return levelStart(lv+1)}function level(xp){let lv=1;while(lv<10000&&xp>=levelEnd(lv))lv++;return lv}function pct(n,d){return Math.max(0,Math.min(100,Math.round((n/Math.max(1,d))*100)))}
function seeded(seed){let x=seed|0;return ()=>{x|=0;x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function recoveredEnergy(p,now=Date.now()){
  const elapsed=Math.max(0,now-(p.lastEnergy||now));
  return Math.min(maxEnergy(p),(p.energy??maxEnergy(p))+elapsed/60000*2*(1+gearBonus(p,'recovery')));
}
function refreshPetEnergy(p,now=Date.now()){
  p.energy=recoveredEnergy(p,now);
  p.lastEnergy=now;
}
function maintenance(){for(let p of s.pets)refreshPetEnergy(p);syncUnlocks();let today=localDate();if(!s.loginDates.includes(today)){s.loginDates.push(today);s.loginDates.sort()}if(s.lastSeen!==today){let diff=Math.max(0,dayCount(today)-dayCount(s.lastSeen||today));for(let p of s.pets)p.hp=Math.max(15,p.hp-Math.min(45,diff*4));s.lastSeen=today}if(s.quests.dailyPeriod!==today){s.quests.daily=makeQuests(false,today,3);s.quests.dailyPeriod=today}let w=weekPeriod();if(s.quests.bonusPeriod!==w){s.quests.bonus=makeQuests(true,w,2);s.quests.bonusPeriod=w}save()}
function cssVars(){let r=document.documentElement.style;Object.entries({bg:s.settings.bg,card:s.settings.card,ink:s.settings.ink,accent:s.settings.accent}).forEach(([k,v])=>r.setProperty('--'+k,v));document.body.classList.toggle('compact',!!s.settings.compact)}
function reward(xp,coins){let p=s.pets[s.active];let before=level(p.xp),beforeGlobal=level(s.globalXP);p.xp+=Math.round(xp*(1+gearBonus(p,'petXP')));s.globalXP+=xp;p.hp=Math.min(100,p.hp+9);s.coins+=coins;if(level(p.xp)>before)toast(`🎉 ${p.name} reached level ${level(p.xp)}!`);else if(level(s.globalXP)>beforeGlobal)toast('🎉 Trainer level up! A pet may have unlocked!');else toast(`✨ +${xp} XP · 🪙 +${coins} coins`)}
const baseWeights=[8,5,1,15,12,25,30,28,10,6,20,18,22,16,5,22,14,24,20,22,12,4,19,5,16,8,12,10,26,30];
function petWeight(p){return Math.round(baseWeights[p.id]*(1+.08*(level(p.xp)-1))*10)/10}
function maxEnergy(p){return 100+5*(level(p.xp)-1)+gearBonus(p,'energy')}
function feedPrice(){let bucket=Math.floor(Date.now()/900000),area=Math.max(1,s.area||1);return 8+2*(area-1)+(Math.imul(bucket^Math.imul(area,7919),2654435761)>>>0)%5}
function feedQuote(p,kind){let cap=maxEnergy(p),gain=Math.max(0,Math.min(cap-p.energy,kind==='full'?cap:cap*(kind==='meal'?.5:.2)));let pounds=Math.ceil(gain/cap*petWeight(p)*.2*100)/100;return {gain,pounds,cost:Math.ceil(pounds*feedPrice()*(kind==='full'?1.05:1.02))}}

const difficulties=[['Trivial',.5],['Easy',.75],['Normal',1],['Hard',1.5],['Very hard',2]];
const motivations=[['Really putting it off',1.6],['Low motivation',1.3],['Neutral',1],['Ready',.9],['Excited',.8]];
function taskRating(value){
 const number=Number(value??2);
 return Number.isInteger(number)&&number>=0&&number<5?number:2;
}
function taskMultiplier(t){return difficulties[taskRating(t.difficulty)][1]*motivations[taskRating(t.motivation)][1]}
function taskRewardQuote(t,xp=t.type==='once'?45:35,coins=t.type==='once'?16:10){
 const multiplier=taskMultiplier(t);
 return {xp:Math.round(xp*multiplier),coins:Math.round(coins*multiplier)};
}
function taskReward(t,xp,coins){const quote=taskRewardQuote(t,xp,coins);reward(quote.xp,quote.coins)}
const gearData={Bow:[0,'accessory',true,{}],'Top Hat':[1,'accessory',true,{}],Flower:[0,'accessory',true,{}],Crown:[4,'accessory',true,{coins:.1,petXP:.05}],Sparkles:[2,'accessory',true,{}],Ribbon:[0,'accessory',true,{}],Sunglasses:[1,'accessory',true,{}],Leaf:[0,'accessory',true,{}],Star:[2,'accessory',true,{petXP:.05}],Tiara:[4,'accessory',true,{}],Mushroom:[1,'accessory',true,{}],'Party Hat':[1,'accessory',true,{}],Heart:[2,'accessory',true,{}],Butterfly:[3,'accessory',true,{}],Scarf:[2,'accessory',true,{}],Halo:[4,'accessory',true,{petXP:.1,skillXP:.05}],Moon:[3,'accessory',true,{}],Bubbles:[1,'accessory',true,{}],'Running Shoes':[1,'item',true,{speed:10}],'Diving Mask':[2,'item',true,{swim:20}],'Climbing Gloves':[2,'item',true,{climb:20}],'Adventure Pack':[3,'item',true,{energy:20,endure:10}],'Energy Charm':[3,'item',false,{saving:.1}],'Training Manual':[2,'item',false,{skillXP:.15}],'Champion Medal':[4,'item',true,{petXP:.15,skillXP:.1}],'Water Bottle':[1,'item',false,{recovery:.2}],'Pet Rock':[0,'item',false,{}],'Teddy Bear':[0,'item',true,{}]};
catalog.push(['Running Shoes','👟',90],['Diving Mask','🤿',150],['Climbing Gloves','🧤',150],['Adventure Pack','🎒',240],['Energy Charm','🔮',220],['Training Manual','📚',160],['Champion Medal','🏅',400],['Water Bottle','🧴',80],['Pet Rock','🪨',25],['Teddy Bear','🧸',40]);
function gearInfo(name){return gearData[name]||[0,'accessory',true,{}]}
function equippedNames(p){return [p.equipped,...(p.items||[])].filter(Boolean)}
function gearBonus(p,key){return equippedNames(p).reduce((n,name)=>n+(gearInfo(name)[3][key]||0),0)}
function gearDescription(name){let [tier,type,visible,effects]=gearInfo(name);return rarityTiers[tier].name+' · '+type+' · '+(visible?'Visible':'Invisible')+' · '+(Object.entries(effects).map(([k,v])=>k+' +'+(v<1?Math.round(v*100)+'%':v)).join(', ')||'Cosmetic / no effect')}
function equipGear(p,name){if(gearInfo(name)[1]==='accessory'){p.equipped=name;return}p.items=p.items||[];if(!p.items.includes(name)){if(p.items.length>=2)p.items.shift();p.items.push(name)}}
