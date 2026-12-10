const COURSE_TYPES=['speed','swim','climb'];
const courseModes={
  casual:[50,50], league:[40,50], marathon:[30,50], championship:[25,50], training:[25,50]
};

const raceSectionCounts={casual:2,league:3,marathon:4,championship:5};
const playbackSpeeds=[1,2,3,5];

function raceSectionBonus(petLevel){return (Math.max(1,petLevel)-1)*5}
function raceDistanceLabel(type,petLevel){
 const [min,max]=courseModes[type];
 const count=raceSectionCounts[type],bonus=raceSectionBonus(petLevel);
 const low=(min+bonus)*count,high=(max+bonus)*count;
 return low===high?String(low):`${low}–${high}`;
}
function coursePlaybackButtons(mode,speed,enabled=true){
 return `<div class="course-playback" role="group" aria-label="${mode==='race'?'Race':'Training'} playback speed">
   <span>Playback</span>
   ${playbackSpeeds.map(value=>`<button type="button" class="btn secondary small" data-action="courseplayback" data-mode="${mode}" data-speed="${value}" aria-pressed="${value===speed}" ${enabled?'':'disabled'}>${value}×</button>`).join('')}
 </div>`;
}
function selectCoursePlayback(button){
 const value=Number(button.dataset.speed),race=button.dataset.mode==='race';
 const game=race?raceState:trainingGame;
 if(!game?.running||!playbackSpeeds.includes(value))return;
 if(race)game.playback=value;
 else game.speedMultiplier=value;
 button.closest('.course-playback').querySelectorAll('[data-speed]').forEach(option=>{
   option.setAttribute('aria-pressed',String(Number(option.dataset.speed)===value));
 });
}

function makeCourseGenerator(mode,seed=Math.floor(Math.random()*0x100000000)){
  const salt=[...mode].reduce((hash,char)=>Math.imul(hash^char.charCodeAt(0),16777619),2166136261);
  const random=seeded((seed^salt)>>>0);
  const [minimum,maximum]=courseModes[mode];
  let previous='',index=0;
  return {
    seed,
    next(type){
      const key=type||COURSE_TYPES[Math.floor(random()*COURSE_TYPES.length)];
      const names=biomes[key];
      const candidates=names.filter(name=>name!==previous);
      let roll=random()*candidates.reduce((sum,name)=>sum+rarityTiers[names.indexOf(name)].race,0);
      const name=candidates.find(item=>(roll-=rarityTiers[names.indexOf(item)].race)<0)||candidates.at(-1);
      previous=name;
      let length=minimum+Math.floor(random()*(maximum-minimum+1));
      if(mode==='training'&&index>=2)length=Math.min(85,Math.round(5+index*2.3+random()*(4+(index-1)*.35)));
      index++;
      const icons=courseScenery[key];
      const scenery=Array.from({length:3},()=>({x:10+random()*80,y:16+random()*70,icon:icons[Math.floor(random()*icons.length)]}));
      const kinds=obstacleKinds[key];
      const [obstacleName,sprite,jump,dodge]=kinds[Math.floor(random()*kinds.length)];
      const hazard={name:obstacleName,sprite,jump,dodge,at:.42+random()*.28};
      return {type:key,name,length,scenery,hazard};
    }
  };
}

function courseSpeed(stats,section,sprinting,bonus=1){
  const index=COURSE_TYPES.indexOf(section.type);
  return (.038+stats[index]*.0023)*(sprinting?1.5:1)*bonus;
}

function renderCourseTrack({id='',label,sections,lanes,end='Finish 🏁',countdown=null}){
  const total=sections.reduce((sum,section)=>sum+section.length,0);
  const segments=sections.map(({type,name,length,scenery=[]})=>`<div class="derby-surface" style="flex:${length/total} 1 0;background:${trackShade(type,name)}" title="${attr(name)} · ${length} m">
    <span>${esc(name)}</span>${scenery.map(({x,y,icon})=>`<i style="left:${x}%;top:${y}%">${pixelIcon(icon)}</i>`).join('')}</div>`).join('');
  return `<section ${id?`id="${id}"`:''} class="derby-track" aria-label="${attr(label)}">
    <div class="derby-track-endpoints"><span>Start</span><span>${end}</span></div>
    <div class="derby-course">
      <div class="derby-surfaces" aria-hidden="true">${segments}</div>
      <div class="derby-lanes" style="grid-template-rows:repeat(${lanes.length},minmax(0,1fr))">
        ${lanes.map((lane,i)=>`<div class="derby-lane" aria-label="Lane ${i+1}">
          <span class="derby-number" aria-hidden="true">${i+1}</span>
          <div class="derby-path"><div class="race-actor" id="${lane.id}" style="left:${lane.progress*100}%">
            ${petArt(lane.species,lane.pose||'stand',true,lane.rarity)}<span class="swim-splash" aria-hidden="true"></span>
          </div>${lane.obstacle||''}</div></div>`).join('')}
      </div>
      <div class="derby-finish" aria-hidden="true"></div>
      ${countdown===null?'':`<div class="race-countdown" id="race-countdown">${countdown}</div>`}
    </div></section>`;
}

function positionCoursePet(id,{species,progress,offset=0,pose,terrain,biome,rarity=petRarity(species)}){
  const actor=document.getElementById(id);
  if(!actor)return;
  actor.style.left=progress*100+'%';
  actor.style.setProperty('--course-offset',offset.toFixed(2)+'px');
  setPetPose(actor,species,pose,rarity);
  actor.classList.toggle('is-swimming',terrain==='swim'&&(pose==='swim'||pose==='stride'));
  actor.style.setProperty('--splash-color',rarityTiers[rarity].color);
  actor.style.setProperty('--splash-fill',rarity===5?'linear-gradient(90deg,#efd0f4,#b8e4ff,#c4efd9,#fff0b8)':'var(--splash-color)');
  glowPet(actor,species,terrain,biome);
}

const obstacleKinds={
  speed:[['Fallen log','log',42,73],['Bramble patch','bramble',80,39]],
  swim:[['Small wave','wave',55,76],['Reed tangle','reeds',81,38]],
  climb:[['Loose rock','stone',47,69],['Ice ridge','ice',82,53]]
};
const courseScenery={speed:['flower','tree','mushroom'],swim:['bubbles','fish','coral'],climb:['stone','tree','leaf']};
const terrainColorDefaults={speed:'#bdeca0',swim:'#8dc8ef',climb:'#e8af85'};
const colorSetting={speed:'trackLand',swim:'trackWater',climb:'trackMountain'};

function pixelIcon(name){return `<svg class="pixel-icon" viewBox="0 0 9 9" aria-hidden="true"><use href="artwork/game-sprites.svg#${name}"></use></svg>`}
const accessoryArt={'Bow':'bow','Top Hat':'hat','Flower':'flower','Crown':'crown','Sparkles':'star','Ribbon':'bow',
 'Sunglasses':'glasses','Leaf':'leaf','Star':'star','Tiara':'gem','Mushroom':'mushroom','Party Hat':'hat',
 'Heart':'heart','Butterfly':'butterfly','Scarf':'bow','Halo':'coin','Moon':'moon','Bubbles':'bubbles'};
function gearArt(name){return pixelIcon(accessoryArt[name]||'gem')}
function trackShade(type,name){
  const color=s.settings[colorSetting[type]];
  return /^#[\da-f]{6}$/i.test(color||'')?color:biomePalette[name]||terrainColorDefaults[type]||'#bce7b4';
}

function courseStats(species,values){
  const [run,swim,climb,endure,recover]=values;
  const jump=Math.round(.64*climb+.2*run+.16*endure);
  const dodge=Math.round(.57*run+.25*recover+.18*swim);
  const likesJump=[7,19,22,23,26,27,29].includes(species);
  const likesDodge=[20,21,24,25,28].includes(species);
  const bias=(likesJump?10:likesDodge?-10:0)+(climb-swim)*.17;
  return {run,swim,climb,endure,recover,jump,dodge,bias,preference:bias>=0?'Jump':'Dodge'};
}
function playerCourseStats(species){return courseStats(species,statNames.map(key=>effectiveStat(species,key)))}
function courseStatCard(stats){
  const items=[['Run','run'],['Swim','swim'],['Climb','climb'],['Jump','jump'],['Dodge','dodge']];
  return `<div class="derby-stats" aria-label="Active pet stats">${items.map(([label,key])=>`<span>${label} <b>${Math.round(stats[key])}</b></span>`).join('')}<span>Prefers <b>${stats.preference.toLowerCase()}</b></span></div>`;
}
function makeCourseDriver(seed){
  const random=seeded(seed>>>0);
  return {random,phase:random()*7000,style:random(),slowUntil:0,last:''};
}
function autopilotPace(driver,stats,section,elapsed,bonus){
  const cycle=6000+Math.max(0,80-stats.recover)*24;
  const burst=(elapsed+driver.phase)%cycle < 800+stats.endure*9+driver.style*520;
  const base=courseSpeed([stats.run,stats.swim,stats.climb].map(x=>x/10),section,burst,bonus);
  return base*(elapsed<driver.slowUntil?.54:1);
}
function checkCourseObstacle(driver,stats,section,progress,elapsed){
  if(driver.section!==section){driver.section=section;driver.encounter=null;}
  const hazard=section.hazard;
  const approach=.13;
  if(!hazard||progress<hazard.at-approach)return null;
  if(!driver.encounter){
    const jump=stats.jump-hazard.jump-(section.type==='swim'?18:0);
    const dodge=stats.dodge-hazard.dodge+(section.type==='swim'?stats.swim*.12:0);
    const move=jump+stats.bias>=dodge?'jump':'dodge';
    driver.encounter={move,margin:move==='jump'?jump:dodge,lift:0,passed:false};
    driver.motion=driver.encounter;
    driver.last=(move==='jump'?'Jumping':'Dodging')+' '+hazard.name.toLowerCase();
  }
  const attempt=driver.encounter;
  if(attempt.passed)return null;
  attempt.lift=Math.min(1,Math.max(0,1-(hazard.at-progress)/approach));
  if(progress<hazard.at)return null;
  attempt.passed=true;
  attempt.passedAt=elapsed;
  const success=driver.random()*100<Math.max(12,Math.min(97,67+attempt.margin));
  if(!success)driver.slowUntil=elapsed+1100;
  driver.last=success?(attempt.move==='jump'?'Jumped ':'Dodged ')+hazard.name.toLowerCase():'Hit '+hazard.name.toLowerCase();
  return {success};
}
function courseMotion(driver,elapsed){
  const motion=driver.motion;
  if(!motion)return {offset:0,jumping:false};
  // The approach rises with distance. The timed return carries across a section boundary.
  const returning=motion.passed?1-(elapsed-motion.passedAt)/(motion.move==='jump'?330:240):motion.lift;
  const t=Math.max(0,Math.min(1,returning));
  const arc=t*t*(3-2*t);
  const jumping=motion.move==='jump';
  return {offset:arc===0?0:arc*(jumping?-19:12),jumping:jumping&&arc>.12};
}
function obstacleArt(hazard,progress,prefix,passed=false){
  if(!hazard)return '';
  const title=`${hazard.name} · Jump difficulty ${hazard.jump} · Dodge difficulty ${hazard.dodge}`;
  return `<span class="course-obstacle" id="${prefix}" title="${attr(title)}" aria-label="${attr(title)}" style="left:${progress*100}%" ${passed?'hidden':''}>${pixelIcon(hazard.sprite)}</span>`;
}
function updateCourseObstacle(prefix,passed){
  const icon=document.getElementById(prefix);
  if(icon)icon.hidden=!!passed;
}
