const COURSE_TYPES=['speed','swim','climb'];
const courseModes={
  casual:[50,50], league:[40,50], marathon:[30,50], championship:[25,50], training:[25,50]
};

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
      const icons=key==='swim'?['🫧','🐟','🪷']:key==='climb'?['🪨','🌲','🍂']:['🌼','🌳','🍄'];
      const scenery=Array.from({length:3},()=>({x:10+random()*80,y:16+random()*70,icon:icons[Math.floor(random()*icons.length)]}));
      const hazard=mode==='training'&&key!=='speed'?{at:.42+random()*.28,lane:20+random()*60}:null;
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
  const segments=sections.map(({name,length,scenery=[]})=>`<div class="derby-surface" style="flex:${length/total} 1 0;background:${biomePalette[name]||'#bce7b4'}" title="${attr(name)} · ${length} m">
    <span>${esc(name)}</span>${scenery.map(({x,y,icon})=>`<i style="left:${x}%;top:${y}%">${icon}</i>`).join('')}</div>`).join('');
  return `<section ${id?`id="${id}"`:''} class="derby-track" aria-label="${attr(label)}">
    <div class="derby-track-endpoints"><span>Start</span><span>${end}</span></div>
    <div class="derby-course">
      <div class="derby-surfaces" aria-hidden="true">${segments}</div>
      <div class="derby-lanes" style="grid-template-rows:repeat(${lanes.length},minmax(0,1fr))">
        ${lanes.map((lane,i)=>`<div class="derby-lane" aria-label="Lane ${i+1}">
          <span class="derby-number" aria-hidden="true">${i+1}</span>
          <div class="derby-path"><div class="race-actor" id="${lane.id}" style="left:${lane.progress*100}%;top:${lane.height??50}%">
            ${petArt(lane.species,lane.pose||'stand',true)}
          </div>${lane.obstacle||''}</div></div>`).join('')}
      </div>
      <div class="derby-finish" aria-hidden="true"></div>
      ${countdown===null?'':`<div class="race-countdown" id="race-countdown">${countdown}</div>`}
    </div></section>`;
}

function positionCoursePet(id,{species,progress,height=50,pose,terrain,biome}){
  const actor=document.getElementById(id);
  if(!actor)return;
  actor.style.left=progress*100+'%';
  actor.style.top=height+'%';
  setPetPose(actor,species,pose);
  glowPet(actor,species,terrain,biome);
}
