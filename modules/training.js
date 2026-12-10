const biomes={speed:["Desert","Meadow","Jungle","Snowfield","Forbidden Land"],swim:["Glacier","Marsh","Reef","River","Abyssal Sea"],climb:["Ruins","Cliffs","Canyon","Forest","Ancient Mountain"]};
const biomePalette={'Forbidden Land':'#c3a4ed','Abyssal Sea':'#467ca5','Ancient Mountain':'#c4b18a',Jungle:'#77c69a',Meadow:'#bdeca0',Desert:'#f1d69c',Snowfield:'#cde9f5',River:'#8dc8ef',Reef:'#68d7d5',Marsh:'#9bb9a4',Glacier:'#b5dff4',Forest:'#8fb88a',Cliffs:'#b8a3a0',Canyon:'#e8af85',Ruins:'#c6b8d3'};
const specialties=[["climb","Ruins"],["speed","Meadow"],["swim","Marsh"],["speed","Desert"],["speed","Jungle"],["climb","Forest"],["all","Unknown Origin"],["speed","Forbidden Land"],["swim","River"],["swim","Reef"],["swim","Abyssal Sea"],["climb","Canyon"],["speed","Snowfield"],["swim","Glacier"],["climb","Cliffs"],["climb","Ancient Mountain"],["speed","All Land"],["swim","All Water"],["climb","All Mountain"]];
function specialty(i,terrain,biome){let [t,b]=specialties[i]||[];if(i===6)return 1+.15*(biomes[terrain]?.at(-1)===biome?2:1);if(speciesTier[i]===5)return t===terrain?1+.18*(biomes[terrain]?.at(-1)===biome?2:1):1;let boost=[.05,.08,.12,.16,.20][speciesTier[i]];return t===terrain?1+boost*(b===biome?2:1):1}
function glowPet(node,i,t,b){if(!node)return;let bonus=specialty(i,t,b)-1;node.style.filter=bonus>0?'drop-shadow(0 0 '+Math.round(4+bonus*35)+'px '+rarityTiers[speciesTier[i]].color+')':'none'}
function awardSkillXP(p,k,amount){p.skillXP=p.skillXP||{};p.skillLevels=p.skillLevels||{};p.skillLevels[k]=p.skillLevels[k]||1;if(p.skillLevels[k]>=skillCap())return 0;p.skillXP[k]=(p.skillXP[k]||0)+Math.max(0,Math.round(amount*(1+gearBonus(p,'skillXP'))));let gained=0;while(p.skillLevels[k]<skillCap()&&p.skillXP[k]>=skillNeed(p.skillLevels[k])){p.skillXP[k]-=skillNeed(p.skillLevels[k]);p.skillLevels[k]++;gained++}return gained}
let trainingGame=null,trainingTimer=null;
function trainingNeed(points){return 10+5*points}
let autoTrainingFrame=null;
function trainingTerrain(k){return ['speed','swim','climb'].includes(k)?k:null}
function enterTrainingSection(game,section,distance=0){
 Object.assign(game,{currentSection:section,biome:section.name,terrain:section.type,sectionLength:section.length,
   distance:Math.min(distance,section.length),hazardPassed:false,lastObstacle:''});
}
function trainStat(k){
 if(![...statNames,'stamina'].includes(k)||raceState?.running||trainingGame?.running)return;
 let p=s.pets[s.active];if(p.energy<2)return toast('Feed your pet before training!');
 trainingGame={skill:k,pet:s.active,running:true,finished:false,segments:0,earned:0,distance:0,lastObstacle:'',startedAt:performance.now(),elapsedMs:0,speedMultiplier:1,course:makeCourseGenerator('training')};
 trainingGame.driver=makeCourseDriver(trainingGame.course.seed^0x38c01);
 enterTrainingSection(trainingGame,trainingGame.course.next(trainingTerrain(k)));
 trainingGame.nextSection=trainingGame.course.next(trainingTerrain(k));
 
 showAutoTraining(true);
 cancelAnimationFrame(autoTrainingFrame);
 const g=trainingGame;
 let lastFrame=performance.now(),lastHud=lastFrame;
 function step(now){
 if(trainingGame!==g||!g.running)return;
 autoTrainingFrame=requestAnimationFrame(step);
 const dt=Math.min(.05,Math.max(0,(now-lastFrame)/1000))*g.speedMultiplier;
 lastFrame=now;
 if(g.paused||!dt)return;
 const pet=s.pets[g.pet],stats=playerCourseStats(g.pet);
 g.elapsedMs+=dt*1000;
 const pace=autopilotPace(g.driver,stats,g.currentSection,g.elapsedMs,specialty(g.pet,g.terrain,g.biome));
 const moved=pace*dt*24;
 g.distance+=moved;g.totalDistance=(g.totalDistance||0)+moved;let meters=Math.floor(g.totalDistance)-(g.awardedMeters||0);if(meters>0){g.awardedMeters=Math.floor(g.totalDistance);awardSkillXP(pet,g.terrain,meters);g.earned+=meters;let xp=Math.floor(g.awardedMeters*.5),tx=Math.floor(g.awardedMeters*.05),st=Math.floor(g.awardedMeters*.15);pet.xp+=xp-(g.petAward||0);s.globalXP+=tx-(g.trainerAward||0);awardSkillXP(pet,'endure',st-(g.staminaAward||0));awardSkillXP(pet,'recover',st-(g.staminaAward||0));g.petAward=xp;g.trainerAward=tx;g.staminaAward=st;}
 const encounter=checkCourseObstacle(g.driver,stats,g.currentSection,g.distance/g.sectionLength,g.elapsedMs);
 if(encounter){
   g.hazardPassed=true;
   updateCourseObstacle('training-hazard',true);
   if(!encounter.success)pet.energy=Math.max(0,pet.energy-2);
 }
 g.lastObstacle=g.driver.last;
 pet.energy=Math.max(0,pet.energy-(.025+.18/(1+effectiveStat(g.pet,'endure')/55))*(1-gearBonus(pet,'saving'))*dt/.42);
 if(g.distance>=g.sectionLength){
  g.segments++;
  const overflow=g.distance-g.sectionLength;
  enterTrainingSection(g,g.nextSection,overflow);
  g.driver.last='';
  g.nextSection=g.course.next(trainingTerrain(g.skill));
  save();
 }
 if(pet.energy<=0){
   g.paused=true;save();showAutoTraining(true);
 }else if(g.trackSection!==g.currentSection||now-lastHud>=210){
   lastHud=now;showAutoTraining(false);
 }else positionTrainingPet(g);
 }
 autoTrainingFrame=requestAnimationFrame(step);
}
function trainingTrackHTML(g){
 const obstacle=g.currentSection.hazard;
 const hazard=obstacleArt(obstacle,obstacle.at,'training-hazard',g.hazardPassed);
 return renderCourseTrack({id:'training-track',label:'Training track, left to right',sections:[g.currentSection],end:'Next section',
   lanes:[{id:'interactive-pet',progress:Math.min(1,g.distance/g.sectionLength),species:g.pet,obstacle:hazard}]});
}
function trainingStatsHTML(p,species){
 const lv=level(p.xp),earned=p.xp-levelStart(lv),needed=levelEnd(lv)-levelStart(lv);
 const names={speed:'Run',swim:'Swim',climb:'Climb',endure:'Endurance',recover:'Recovery'};
 return `${courseStatCard(playerCourseStats(species))}
   <section class="training-skill-progress" aria-label="Live skill progress">
     <div class="training-xp-heading"><strong>Pet Lv ${lv}</strong><span>${earned}/${needed} pet XP</span></div>
     <div class="skill-sheet">${statNames.map(key=>skillBar(p,key,true,names[key])).join('')}</div>
   </section>`;
}
function showAutoTraining(rebuild=false){
 const g=trainingGame,host=document.getElementById('overlay');if(!g||!host)return;
 const p=s.pets[g.pet],progress=Math.min(1,g.distance/g.sectionLength);
 const track=document.getElementById('training-track');
 if(rebuild||!track){
   syncActivityDock();
   host.innerHTML=`<div class="training-fullscreen derby-training" role="dialog" aria-modal="true" aria-label="Pet training">
     <div class="row"><h2>🏋️ ${g.skill==='stamina'?'Stamina':skillLabels[g.skill]}</h2><div class="row">
       <button class="btn secondary small" data-action="train2x" id="training-speed" aria-label="Training playback speed">${g.speedMultiplier}× Playback</button>
       <button class="btn secondary small" data-action="autofinish">Finish</button>
     </div></div>
     <div class="derby-layout">
       <section class="derby-training-info" aria-label="Training information">
         <div class="derby-roster-row derby-training-row">
           <div class="derby-trainer"><span class="derby-number" aria-label="Lane 1">1</span>
             <div class="derby-card-copy"><strong>${esc(s.profile.username||s.profile.name||'You')}</strong><small>⏱ <span id="training-clock">00:00</span></small></div>
           </div>
           <div class="derby-pet">${petAvatar(p,{size:40})}
             <div class="derby-card-copy"><strong>${esc(p.name)}</strong><small>⚡ <span id="training-energy"></span></small></div>
           </div>
         </div>
         <div class="derby-training-progress"><strong id="training-info"></strong><p id="training-obstacles"></p>
           <div class="track"><div id="training-progress" class="fill xp"></div></div>
         </div>
         <div class="training-feed-row"><button class="btn secondary small training-feed" data-action="trainfeed" id="training-feed">Feed snack</button><span id="training-feed-balance"></span></div>
         <div id="training-stats">${trainingStatsHTML(p,g.pet)}</div>
         <p class="derby-obstacle-detail" id="training-difficulty"></p>
       </section>
       ${trainingTrackHTML(g)}
     </div></div>`;
 }else if(g.trackSection!==g.currentSection){
   track.outerHTML=trainingTrackHTML(g);
 }
 g.trackSection=g.currentSection;
 positionTrainingPet(g);
 const stats=document.getElementById('training-stats');
 const statsHTML=trainingStatsHTML(p,g.pet);
 if(stats&&stats.innerHTML!==statsHTML)stats.innerHTML=statsHTML;
 const detail=document.getElementById('training-difficulty');
 const hazard=g.currentSection.hazard;
 if(detail)detail.textContent=`${hazard.name} · Jump ${hazard.jump} · Dodge ${hazard.dodge}`;
 const feed=document.getElementById('training-feed');
 if(feed){
   const q=trainingSnackQuote(p);
   const label=q.gain?`Feed snack · ${q.cost} 🪙`:'Feed snack · Full';
   if(feed.textContent!==label)feed.textContent=label;
   feed.disabled=!q.gain||s.coins<q.cost;
   const balance=document.getElementById('training-feed-balance');
   const balanceText=q.gain&&s.coins<q.cost?'Not enough coins':`🪙 ${s.coins} available`;
   if(balance&&balance.textContent!==balanceText)balance.textContent=balanceText;
 }
 const seconds=Math.floor(g.elapsedMs/1000),clock=document.getElementById('training-clock');
 if(clock)clock.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 const energy=document.getElementById('training-energy');if(energy)energy.textContent=`${Math.ceil(p.energy)}/${maxEnergy(p)}`;
 const speed=document.getElementById('training-speed');if(speed)speed.textContent=g.speedMultiplier+'× Playback';
 const info=document.getElementById('training-info');if(info)info.textContent=`${g.biome} → ${g.nextSection.name} · ${g.segments} sections · +${g.earned} skill XP`;
 const bar=document.getElementById('training-progress');if(bar)bar.style.width=progress*100+'%';
 const obs=document.getElementById('training-obstacles');if(obs)obs.textContent=`${Math.floor(g.totalDistance||0)} m total · ${g.lastObstacle||'Training…'}`;
}
function positionTrainingPet(g){
 const {offset,jumping}=courseMotion(g.driver,g.elapsedMs);
 positionCoursePet('interactive-pet',{species:g.pet,progress:Math.min(1,g.distance/g.sectionLength),
   offset,pose:animationPose(g.terrain,g.elapsedMs,jumping),terrain:g.terrain,biome:g.biome});
}
function finishAutoTraining(){let g=trainingGame;if(!g)return;cancelAnimationFrame(autoTrainingFrame);g.running=false;g.finished=true;save();syncActivityDock();document.getElementById('overlay').innerHTML=`<div class="training-fullscreen derby-training-summary"><h2>🏅 Training finished</h2><p>⏱️ ${Math.floor(g.elapsedMs/60000)}m ${Math.floor(g.elapsedMs/1000)%60}s · Cleared ${g.segments} sections · +${g.earned} ${g.skill==='stamina'?'Stamina':skillLabels[g.skill]} XP</p><p>⚡ ${Math.ceil(s.pets[g.pet].energy)} energy left</p><div class="modalactions"><button class="btn secondary" data-action="autoclose">Finish</button><button class="btn" data-action="autoagain" ${s.pets[g.pet].energy<2?'disabled':''}>Continue</button></div></div>`}
function showTraining(){let g=trainingGame,host=document.getElementById('overlay');if(!g||!host)return;let names={speed:'🏃 Speed · Catch the target',swim:'🏊 Swim · Dodge the waves',climb:'🧗 Climb · Grab the handhold',endure:'⚡ Endure · Hold your pace',recover:'💨 Recover · Time your breath'};let instructions={speed:'Tap when the moving marker reaches the green target.',swim:'Dodge alternating waves: aim for the left lane, then right lane.',climb:'Grab handholds in order: left, middle, right.',endure:'Keep a steady pace: aim for the middle of the slower-moving meter.',recover:'Hit the tiny center window on the fast-moving recovery meter.'};host.innerHTML=`<div class="training-fullscreen" role="dialog" aria-modal="true" aria-label="Training minigame"><h2>${names[g.skill]}</h2><p class="hint">${instructions[g.skill]} Eight tries, 22 seconds. Better accuracy earns more training XP.</p><div style="position:relative;height:76px;border-radius:18px;background:var(--bg);border:2px solid var(--line);margin:25px 0;overflow:hidden"><div style="position:absolute;left:${g.skill==='swim'?(g.attempts%2?22:62):g.skill==='climb'?[17,42,67][g.attempts%3]:g.skill==='recover'?46:42}%;width:${g.skill==='recover'?8:16}%;top:0;bottom:0;background:#65c99177;border-left:2px solid #3b9d68;border-right:2px solid #3b9d68"></div><div id="training-marker" style="position:absolute;left:${g.position}%;top:5px;bottom:5px;width:9px;border-radius:8px;background:var(--accent);transform:translateX(-50%);box-shadow:0 0 10px #0003"></div></div><p id="training-counter" style="text-align:center;font-weight:800">${g.attempts}/8 attempts · ${g.score} points</p><div class="modalactions"><button class="btn secondary" data-action="trainingfinish">Finish early</button><button class="btn" data-action="trainingtap">${g.skill==='swim'?'Dodge!':g.skill==='climb'?'Grab!':g.skill==='recover'?'Recover!':g.skill==='endure'?'Hold pace!':'Tap!'}</button></div></div>`}
function trainingTap(){let g=trainingGame;if(!g||g.finished)return;let target=g.skill==='speed'?50:g.skill==='swim'?(g.attempts%2?30:70):g.skill==='climb'?[25,50,75][g.attempts%3]:g.skill==='endure'?50:50;let distance=Math.abs(g.position-target);g.score+=distance<(g.skill==='recover'?5:8)?3:distance<17?2:distance<28?1:0;g.attempts++;g.phase+=1.7;if(g.attempts>=8)finishTraining();else showTraining()}
function finishTraining(){let g=trainingGame;if(!g||g.finished)return;g.finished=true;clearInterval(trainingTimer);let earned=Math.max(1,Math.min(5,Math.ceil(g.score/5))),p=s.pets[g.pet],k=g.skill;p.trainingXP[k]=(p.trainingXP[k]||0)+earned;let gains=0,cap=level(p.xp)*10;while(p.training[k]<cap&&p.trainingXP[k]>=trainingNeed(p.training[k])){p.trainingXP[k]-=trainingNeed(p.training[k]);p.training[k]++;gains++}save();let host=document.getElementById('overlay');host.innerHTML=`<div class="training-fullscreen" role="dialog" aria-modal="true"><h2>🎉 Training complete!</h2><p>You earned <strong>${earned} training XP</strong> for ${esc(k)}.</p><p>${gains?`🌟 +${gains} stat point!`:`${p.trainingXP[k]}/${trainingNeed(p.training[k])} XP toward your next point.`}</p><button class="btn secondary" data-action="trainingclose">Finish</button><button class="btn" data-action="trainingagain">Continue training</button></div>`}
function renderTrainingApp(){
 const p=s.pets[s.active];
 const skills=[['speed','Run','speed'],['swim','Swim','wave'],['climb','Climb','climb'],['stamina','Stamina','heart']];
 return `<section class="panel"><h2>Choose a skill</h2>${petSkillSheet(p)}
   <p class="hint">Your pup trains on its own and uses energy as it moves.</p>
   <div class="training-menu">${skills.map(([key,label,icon])=>`<button class="btn secondary" data-action="train" data-stat="${key}"
     ${p.energy<2||(key==='stamina'?p.skillLevels?.endure>=skillCap()&&p.skillLevels?.recover>=skillCap():p.skillLevels?.[key]>=skillCap())?'disabled':''}>
     ${pixelIcon(icon)} ${label}</button>`).join('')}</div></section>`;
}
function trainingMenu(){
 document.getElementById('overlay').innerHTML=`<div class="training-fullscreen" role="dialog" aria-modal="true" aria-label="Training">
   <div class="row"><button class="btn secondary" data-action="trainingmenuclose">Close</button></div>${renderTrainingApp()}</div>`;
}
function trainingSnackQuote(p){let q=feedQuote(p,'snack');return {...q,cost:Math.ceil(q.cost*1.1)}}
function trainingSnack(){
  const g=trainingGame;
  if(!g?.running)return;
  const p=s.pets[g.pet];
  if(!purchaseFeed(p,'snack',trainingSnackQuote(p)))return;
  g.paused=false;
  showAutoTraining(false);
}
