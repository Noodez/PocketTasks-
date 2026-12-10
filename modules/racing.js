const raceSpecies=[['Cat','🐱'],['Rabbit','🐰'],['Frog','🐸'],['Dog','🐶'],['Fox','🦊'],['Panda','🐼'],['Dragon','🐲'],['Unicorn','🦄'],['Otter','🦦'],['Turtle','🐢'],['Deer','🦌'],['Bear','🐻'],['Raccoon','🦝'],['Mouse','🐭'],['Squirrel','🐿️']];
let selectedRaceRank=1;
const raceRanks=[{name:'🥉 Rookie',cost:15,mult:1,prize:1},{name:'🥈 Challenger',cost:25,mult:1.35,prize:1.7},{name:'🥇 Elite',cost:35,mult:1.8,prize:2.6}];
function petRaceWins(p,rank,marathon=false){return p.raceWins?.[(marathon?'marathon':'race')+'-'+rank]||0}
function areaMaxLevel(){return s.area*10}
function marathonMedals(){return [0,1,2].filter(i=>s.medals[s.area+'-'+i]).length}
function casualWins(i){return s.casualWins?.[s.area+'-'+i]||0}
function leagueMedals(rank){return s.leagueMedals?.[s.area+'-'+rank]||0}
function qualificationBar(n,total){return `<div class="track" style="height:8px;margin:6px 0"><div class="fill xp" style="width:${Math.min(100,n/total*100)}%"></div></div>`}
function raceQualification(p,type,i){let types=['casual','league','marathon'],idx=types.indexOf(type)*3+i;if(idx===0)return {n:5,label:'Starting rank'};let prev=idx-1,t=types[Math.floor(prev/3)],rank=prev%3;return {n:p.raceWins?.[(t==='league'?'race':t)+'-'+rank]||0,label:t+' '+['Rookie','Challenger','Elite'][rank]}}
function raceEntryCost(p,type,rank){
  const base=type==='championship'?65:raceRanks[rank].cost+({casual:-5,marathon:15}[type]||0);
  return Math.ceil(base*(1-gearBonus(p,'saving')));
}
function neededRaceEnergy(p,cost){return Math.max(0,Math.ceil(cost-recoveredEnergy(p)))}
function raceEnergyStatus(p,cost){
  const needed=neededRaceEnergy(p,cost);
  return needed?`Feed pup · need ${needed} more ⚡`:'Ready to race';
}
function showRaceFeed(){
  const market=document.getElementById('race-feed-market');
  market?.scrollIntoView({block:'center'});
  market?.querySelector('button:enabled')?.focus({preventScroll:true});
}
function updateRaceEnergy(){
  if(page!=='race'||raceState?.running||trainingGame?.running)return;
  const p=s.pets[s.active],energy=document.getElementById('race-entry-energy');
  if(energy){
    const label=`⚡ ${Math.floor(recoveredEnergy(p))}/${maxEnergy(p)}`;
    if(energy.textContent!==label)energy.textContent=label;
  }
  document.querySelectorAll('[data-entry-energy]').forEach(node=>{
    const label=raceEnergyStatus(p,Number(node.dataset.entryEnergy));
    if(node.textContent!==label)node.textContent=label;
  });
}
function raceCategory(type){
  const p=s.pets[s.active],casual=type==='casual',marathon=type==='marathon';
  return `<div class="panel"><h3>${casual?'🐾 Casual races':marathon?'🏅 Marathons':'🏆 League races'}</h3><div class="race-compact-grid">${raceRanks.map((r,i)=>{
    const cost=raceEntryCost(p,type,i),wins=p.raceWins?.[(type==='league'?'race':type)+'-'+i]||0;
    const q=raceQualification(p,type,i),locked=q.n<5;
    return `<div class="race-compact-cell"><button class="btn secondary race-compact-button" data-action="${casual?'casualrace':marathon?'marathon':'racego'}" data-rank="${i}" ${locked?'disabled':''}>
      ${r.name}<small>${raceDistanceLabel(type,level(p.xp))} m · ${cost} ⚡</small><small>🏆 ${wins}</small>
      ${locked?`<small>🔒 ${q.label}</small>`:`<small data-entry-energy="${cost}">${raceEnergyStatus(p,cost)}</small>`}
      ${qualificationBar(locked?q.n:wins,5)}<small>${Math.min(5,locked?q.n:wins)}/5</small>
    </button></div>`;
  }).join('')}</div></div>`;
}
function marathonPanel(){
  const max=areaMaxLevel(),lv=level(s.globalXP),medals=marathonMedals(),p=s.pets[s.active];
  const cost=raceEntryCost(p,'championship',0);
  const reason=(p.raceWins?.['marathon-2']||0)<5?'Complete Casual and League qualifications':medals<3?'Earn all three marathon medals':lv<max?'Reach Trainer Level '+max:'';
  return `<div class="panel"><h3>🏆 Area ${s.area} Championship</h3><p class="hint" ${reason?'':`data-entry-energy="${cost}"`}>${reason?'🔒 '+reason:raceEnergyStatus(p,cost)}</p><div class="row"><span>Trainer Lv ${lv}/${max}</span><span>${medals}/3 medals</span></div>${qualificationBar(lv,max)}${qualificationBar(medals,3)}<button class="btn" data-action="championship" ${reason?'disabled':''}>Championship · ${raceDistanceLabel('championship',level(p.xp))} m · ${cost} ⚡</button></div>`;
}
function renderRace(){let p=s.pets[s.active],lv=level(p.xp);return `<div class="section-heading"><h2>🏁 Racing & training</h2>${bookShortcuts(true,false)}<span class="chip" style="font-size:18px;padding:10px">🏆 ${Object.values(p.raceWins||{}).reduce((a,b)=>a+b,0)} wins</span></div><div id="race-feed-market">${foodPanel()}</div><div class="panel"><div class="row"><strong>${animals[s.active][1]} ${esc(p.name)} · Lv ${lv}</strong><span id="race-entry-energy">⚡ ${Math.floor(p.energy)}/${maxEnergy(p)}</span></div><div class="row skill-actions"><button class="btn" data-action="trainingmenu">🏋️ Training</button><button class="btn secondary small" data-action="skillview" aria-pressed="${localStorage.getItem('ps_skill_details_open')==='1'}">📊 ${localStorage.getItem('ps_skill_details_open')==='1'?'Compact':'Details'}</button></div>${localStorage.getItem('ps_skill_details_open')==='1'?`<div class="skill-expanded">${statNames.map(k=>skillBar(p,k)).join('')}</div>`:petSkillSheet(p)}<p class="hint">Skill XP stops at the trainer level cap.</p></div>${raceCategory("casual")}${raceCategory("league")}${raceCategory("marathon")}${marathonPanel()}`}
const rivalNames=['MossyMoth','StarPaws','LunaLeaf','DoodleBug','TinyComet','CloudRunner','FernFox','PuddleJump','HoneyBean','Sprout','Noodle','PebblePal','MapleMoon','SunnyTail','Bramble'];
function makeRivalStyle(i,used,styles,gear,species){let available=catalog.filter(x=>!gear.has(x[0])&&gearInfo(x[0])[2]);let item=pickRandom(available.length?available:catalog);gear.add(item[0]);let fit=learnedFit(species,item[0]);return {id:'rival-'+Date.now()+'-'+i+'-'+Math.floor(Math.random()*100000),trainer:randomRivalName(used,styles),accessory:item?.[1]||'🎀',accessoryName:item?.[0]||'Ribbon',x:30+Math.random()*40,y:Math.random()*25,scale:75+Math.random()*55,...(fit?{x:fit.x,y:fit.y,scale:fit.scale,rotation:fit.rotation}:{rotation:0})}}
function rivalCard(r,i){let vote=s.rivalRatings?.[r.style.id]||'';return `<div class="rival-profile"><span class="rival-avatar">${r.emoji}<span class="rival-gear" style="left:${r.style.x}%;top:${r.style.y}%;font-size:${r.style.scale*.12}px;transform:translate(-50%,-50%) rotate(${r.style.rotation||0}deg)">${gearArt(r.style.accessoryName)}</span></span><div class="rival-name"><strong>${esc(r.style.trainer)}</strong><small>${esc(r.name)} · ${esc(r.style.accessoryName)} ${rarityBadge(r.species)}</small></div><button class="rival-info" data-action="rivalinfo" data-rival="${i}" aria-label="Info about ${attr(r.style.trainer)}">ⓘ</button><button class="vote ${vote==='love'?'chosen':''}" data-action="rivalvote" data-vote="love" data-rival="${i}" aria-label="Love this outfit">❤️</button><button class="vote ${vote==='hate'?'chosen':''}" data-action="rivalvote" data-vote="hate" data-rival="${i}" aria-label="Hate this outfit">👎</button></div>`}
function raceTrackHTML(g){
 let start=0;
 const locations=g.sections.map((section,i)=>{
   const position=start+g.segments[i]*section.hazard.at;
   start+=g.segments[i];
   return position;
 });
 return renderCourseTrack({label:'Four lanes, racing left to right',sections:g.sections,countdown:g.countdown||'',end:`Finish · ${g.distance} m 🏁`,
   lanes:g.racers.map((r,i)=>({id:'racer-'+i,progress:r.progress,species:i===0?g.petId:r.species,rarity:r.rarity,
     obstacle:g.sections.map((section,j)=>obstacleArt(section.hazard,locations[j],`race-hazard-${i}-${j}`,r.passedHazards.has(j))).join('')}))});
}
function raceLaneCards(g){
  return `<section class="derby-roster" aria-label="Lane information">${g.racers.map((r,i)=>{
    const player=i===0;
    const species=player?g.petId:r.species;
    const trainer=player?(s.profile.username||s.profile.name||'You'):r.style.trainer;
    const playerPet=player?s.pets[g.petId]:null;
    const vote=s.rivalRatings?.[r.style?.id]||'';
    const portrait=player?petAvatar(playerPet,{size:34}):`<span class="derby-rival-portrait">${petArt(species,'idle',false,r.rarity)}
      <span class="derby-card-accessory" style="left:${Number(r.style.x)}%;top:${Number(r.style.y)}%;font-size:${Number(r.style.scale)*.14}px;transform:translate(-50%,-50%) rotate(${Number(r.style.rotation)||0}deg)">${gearArt(r.style.accessoryName)}</span>
    </span>`;
    const gear=player?equippedNames(playerPet).filter(n=>gearShown(playerPet,n)).join(', '):r.style.accessoryName;
    const controls=player?'':`<div class="lane-votes derby-votes">
      <button data-action="rivalinfo" data-rival="${i-1}" aria-label="About ${attr(trainer)}">ⓘ</button>
      <button class="${vote==='love'?'chosen':''}" data-action="rivalvote" data-rival="${i-1}" data-vote="love" aria-label="Love outfit">❤️</button>
      <button class="${vote==='hate'?'chosen':''}" data-action="rivalvote" data-rival="${i-1}" data-vote="hate" aria-label="Dislike outfit">👎</button>
    </div>`;
    return `<div class="derby-roster-row">
      <div class="derby-trainer">
        <span class="derby-number" aria-label="Lane ${i+1}">${i+1}</span>
        <div class="derby-card-copy"><strong title="${attr(trainer)}">${esc(trainer)}</strong>
          <small>${player?'You · ':''}<span id="derby-progress-${i}">${Math.floor(r.progress*100)}%</span></small></div>
      </div>
      <div class="derby-pet" style="border-color:${rarityTiers[r.rarity].color}">
        ${portrait}<div class="derby-card-copy"><strong title="${attr(r.name)}">${esc(r.name)}</strong>
        <small title="${attr(gear)}">${esc(gear||rarityTiers[r.rarity].name)}</small></div>${controls}
      </div></div>`;
  }).join('')}</section>`;
}

function updateRaceLane(racer,lane,species,terrain,biome,elapsed){
  const {offset,jumping}=courseMotion(racer.driver,elapsed);
  positionCoursePet('racer-'+lane,{species,progress:racer.progress,offset,
    pose:animationPose(terrain,elapsed,jumping),terrain,biome,rarity:racer.rarity});
  const progress=document.getElementById('derby-progress-'+lane);
  const label=Math.floor(racer.progress*100)+'%';
  if(progress&&progress.textContent!==label)progress.textContent=label;
}
function nextRaceObstacle(game){
 const index=game.sections.findIndex((_,i)=>!game.racers[0].passedHazards.has(i));
 const hazard=game.sections[index]?.hazard;
 return hazard?`${hazard.name} · Jump ${hazard.jump} · Dodge ${hazard.dodge}`:'Course clear';
}
function raceResultFeed(p){
  return `<section class="race-result-feed"><h3>Feed ${esc(p.name)}</h3><p>⚡ ${Math.ceil(p.energy)}/${maxEnergy(p)} energy <span>🪙 ${s.coins} available</span></p>${foodButtons(p,'racefeed')}</section>`;
}
function raceOverlay(){syncActivityDock();let host=document.getElementById('race-overlay');if(!host)return;if(!raceState){host.innerHTML='';return}let g=raceState,r=g.result;host.innerHTML=`<div class="race-fullscreen" role="dialog" aria-modal="true" aria-label="Animal race"><div class="race-full-header"><strong>🏁 Pocket Derby</strong><div class="row"><span id="race-overlay-status">${g.running?esc(g.message):'Race complete'}</span></div></div>
${courseStatCard(g.racers[0].profile)}<p class="derby-obstacle-detail" id="race-difficulty">${nextRaceObstacle(g)}</p><div class="derby-layout">${raceLaneCards(g)}<div class="course-track-stack">${coursePlaybackButtons('race',g.playback,g.running)}${raceTrackHTML(g)}</div></div>${r?`<div class="race-result-shade"><div class="race-result-wrap"><div class="panel race-result-card"><h2>${r.placement===1?'🏆 Winner!':'🏁 Finished #'+r.placement}</h2><div class="grid2"><span>🪙 +${r.prize} coins</span><span>🐾 +${r.xp} pet XP</span><span>⭐ +${r.trainerXP} trainer XP</span></div>${r.advanced?`<p>🌎 Area ${s.area} unlocked!</p>`:''}<p>${r.distance} m course</p><h3>Skill XP</h3><div class="grid2">${Object.entries(r.skillGains).map(([k,v])=>`<span>${skillLabels[k]||k}: +${v}</span>`).join('')}</div>${r.levels.length?`<p>🎉 ${esc(r.levels.join(' · '))}</p>`:''}${raceResultFeed(s.pets[g.petId])}</div><div class="row"><button class="btn secondary" data-action="dismissrace">Finish</button>${r.advanced?'':'<button class="btn" data-action="raceagain">Race again</button>'}</div></div></div>`:''}</div>`;}
function startRace(marathon=false,championship=false,casual=false){if(raceState?.running)return;let p=s.pets[s.active];let rank=casual?{name:'Casual',cost:raceRanks[selectedRaceRank].cost-5,mult:raceRanks[selectedRaceRank].mult*.8,prize:raceRanks[selectedRaceRank].prize*.6}:championship?{name:'Championship',cost:65,mult:2.2,prize:3.5}:raceRanks[selectedRaceRank];const type=championship?'championship':casual?'casual':marathon?'marathon':'league';
 const cost=raceEntryCost(p,type,selectedRaceRank);
 if(trainingGame?.running)return false;
 if(!championship&&raceQualification(p,type,selectedRaceRank).n<5)return false;
 if(championship&&(level(s.globalXP)<areaMaxLevel()||marathonMedals()!==3||(p.raceWins?.['marathon-2']||0)<5))return false;
 refreshPetEnergy(p);
 if(p.energy<cost){
   const needed=Math.ceil(cost-p.energy);
   if(!raceState?.result)showRaceFeed();
   toast(`Your pup needs ${needed} more energy. Feed them to race.`);
   return false;
 }
 let lv=level(p.xp);p.energy-=cost;s.races.entered++;const course=makeCourseGenerator(type);
 const sections=Array.from({length:raceSectionCounts[type]},()=>course.next());
 const baseline=sections.reduce((sum,section)=>sum+section.length,0);
 for(const section of sections)section.length+=raceSectionBonus(lv);
 let terrainKeys=sections.map(x=>x.type),courseBiomes=sections.map(x=>x.name),lengths=sections.map(x=>x.length),total=lengths.reduce((a,b)=>a+b,0),segments=lengths.map(x=>x/total),distanceScale=baseline/total;let seen=[],styles=new Set(),gear=new Set();let rivals=Array.from({length:3},()=>{let i=weightedSpecies(collectibleSpecies,'race',seen);seen.push(i);return [animals[i][2],animals[i][1],i]});let used=new Set([s.profile.name.toLowerCase(),String(s.profile.username||'').toLowerCase()]);let racers=[{name:p.name,rarity:petRarity(s.active),emoji:animals[s.active][1],stats:statNames.map(k=>effectiveStat(s.active,k)/10),progress:0,sprint:0,cooldown:0},...rivals.map((x,i)=>{let rarity=rollPetRarity(),genetics=rollGenetics(x[2],rarity);return {rarity,name:x[0],emoji:x[1],species:x[2],genetics,stats:statNames.map(k=>Math.max(1,Math.min(50,(genetics[k]/10+lv*.25+Math.random()*2)*rank.mult))),progress:0,sprint:0,cooldown:0,style:makeRivalStyle(i,used,styles,gear,x[2])}})];racers.forEach((r,i)=>{
 const species=i===0?s.active:r.species;
 r.profile=i===0?playerCourseStats(species):courseStats(species,r.stats.map(value=>value*10));
 r.driver=makeCourseDriver(course.seed^Math.imul(i+1,0x9e3779b9));
 r.passedHazards=new Set();
});
raceState={playback:1,elapsed:0,distance:total,courseSeed:course.seed,petId:s.active,running:true,casual,championship,marathon,area:s.area,rank:selectedRaceRank,sections,terrainKeys,countdown:3,message:"Starting in 3…",segments,courseBiomes,rivals,racers};save();render();raceOverlay();let prev=performance.now(),end=0,started=performance.now();let thisRace=raceState;function tick(now){if(raceState!==thisRace)return;if(now-started<3000){let count=Math.ceil((3000-(now-started))/1000);if(raceState.countdown!==count){raceState.countdown=count;raceState.message="Starting in "+count+"…";let el=document.getElementById("race-overlay-status");if(el)el.textContent=raceState.message;let cd=document.getElementById('race-countdown');if(cd)cd.textContent=count;}requestAnimationFrame(tick);return}if(raceState.countdown){raceState.countdown=0;raceState.message="GO!";let el=document.getElementById("race-overlay-status");if(el)el.textContent="GO!"}prev=Math.max(prev,started+3000);if(!raceState?.running)return;const elapsed=Math.min(.06,Math.max(0,(now-prev)/1000))*thisRace.playback;
prev=now;
const steps=Math.ceil(elapsed/.04),dt=elapsed/steps;
for(let step=0;step<steps&&!end;step++){
thisRace.elapsed+=dt*1000;
for(let lane=0;lane<racers.length;lane++){
 const r=racers[lane];
 if(r.progress>=1)continue;
 let seg=0,start=0;
 while(seg<segments.length-1&&r.progress>=start+segments[seg])start+=segments[seg++];
 const section=sections[seg], species=lane===0?thisRace.petId:r.species;
 const rate=autopilotPace(r.driver,r.profile,section,thisRace.elapsed,specialty(species,section.type,section.name));
 r.progress=Math.min(1,r.progress+rate*dt*distanceScale);
 r.section=section;
 const result=checkCourseObstacle(r.driver,r.profile,section,(r.progress-start)/segments[seg],thisRace.elapsed);
 if(result){
   r.passedHazards.add(seg);
   updateCourseObstacle(`race-hazard-${lane}-${seg}`,true);
   if(lane===0){
     thisRace.message=r.driver.last;
     const status=document.getElementById('race-overlay-status');
     if(status)status.textContent=r.driver.last;
     const detail=document.getElementById('race-difficulty');
     if(detail)detail.textContent=nextRaceObstacle(thisRace);
   }
 }
 if(r.progress>=1&&!end)end=lane+1;
}
}
for(let lane=0;lane<racers.length;lane++){
 const r=racers[lane],section=r.section||sections[0];
 updateRaceLane(r,lane,lane===0?thisRace.petId:r.species,section.type,section.name,thisRace.elapsed);
}
let cd=document.getElementById('race-countdown');if(cd)cd.textContent='';if(end){let placement=[...racers].sort((a,b)=>b.progress-a.progress).findIndex(x=>x===racers[0])+1;let prize=placement===1?65:placement===2?35:placement===3?20:10;let xp=Math.round((placement===1?100:placement===2?75:placement===3?55:40)*rank.prize);prize=Math.round(prize*rank.prize);
xp=Math.round(total*.5);let shares=lengths;let skillGains={speed:Math.round(shares.reduce((a,x,i)=>a+(terrainKeys[i]==="speed"?x:0),0)),swim:Math.round(shares.reduce((a,x,i)=>a+(terrainKeys[i]==="swim"?x:0),0)),climb:Math.round(shares.reduce((a,x,i)=>a+(terrainKeys[i]==="climb"?x:0),0)),endure:Math.round(total*.15),recover:Math.round(total*.15)};
let pet=s.pets[s.active];let levels=[];for(let [k,v] of Object.entries(skillGains)){let gained=awardSkillXP(pet,k,v);if(gained)levels.push(`${k} +${gained} level`)}
if(marathon){prize=Math.round(prize*2);if(placement===1)s.medals[s.area+'-'+selectedRaceRank]=true} prize=Math.round(prize*(1+gearBonus(pet,'coins')));s.coins+=prize;pet.xp+=Math.round(xp*(1+gearBonus(pet,'petXP')));s.globalXP+=Math.round(total*.05);if(placement===1){if(championship){s.area++;}else if(casual){s.casualWins=s.casualWins||{};let ck=raceState.area+'-'+raceState.rank;s.casualWins[ck]=(s.casualWins[ck]||0)+1;}else if(!marathon){s.leagueMedals=s.leagueMedals||{};let key=raceState.area+'-'+raceState.rank;s.leagueMedals[key]=(s.leagueMedals[key]||0)+1;}s.races.wins++;pet.raceWins=pet.raceWins||{};let key=casual?'casual-'+raceState.rank:championship?'championship':(marathon?'marathon':'race')+'-'+raceState.rank;pet.raceWins[key]=(pet.raceWins[key]||0)+1}raceState.result={distance:total,advanced:championship&&placement===1,placement,prize,xp:Math.round(xp*(1+gearBonus(pet,'petXP'))),trainerXP:Math.round(total*.05),skillGains,levels};raceState.running=false;raceState.countdown=0;raceState.message=`${marathon?'🏅 Marathon · ':''}${placement===1?'🏆 Winner!':`Finished #${placement}`} +${prize} coins, +${xp} XP · Skills: ${Object.entries(skillGains).map(([k,v])=>k+" +"+v).join(", ")}${levels.length?" · LEVEL UP: "+levels.join(", "):""}`;save();raceOverlay();return}requestAnimationFrame(tick)}requestAnimationFrame(tick)}
