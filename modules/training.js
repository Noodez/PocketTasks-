const biomes={speed:["Desert","Meadow","Jungle","Snowfield","Forbidden Land"],swim:["Glacier","Marsh","Reef","River","Abyssal Sea"],climb:["Ruins","Cliffs","Canyon","Forest","Ancient Mountain"]};
const biomePalette={'Forbidden Land':'#c3a4ed','Abyssal Sea':'#467ca5','Ancient Mountain':'#c4b18a',Jungle:'#77c69a',Meadow:'#bdeca0',Desert:'#f1d69c',Snowfield:'#cde9f5',River:'#8dc8ef',Reef:'#68d7d5',Marsh:'#9bb9a4',Glacier:'#b5dff4',Forest:'#8fb88a',Cliffs:'#b8a3a0',Canyon:'#e8af85',Ruins:'#c6b8d3'};
const specialties=[["climb","Ruins"],["speed","Meadow"],["swim","Marsh"],["speed","Desert"],["speed","Jungle"],["climb","Forest"],["all","Unknown Origin"],["speed","Forbidden Land"],["swim","River"],["swim","Reef"],["swim","Abyssal Sea"],["climb","Canyon"],["speed","Snowfield"],["swim","Glacier"],["climb","Cliffs"],["climb","Ancient Mountain"],["speed","All Land"],["swim","All Water"],["climb","All Mountain"]];
function specialty(i,terrain,biome){let [t,b]=specialties[i]||[];if(i===6)return 1+.15*(biomes[terrain]?.at(-1)===biome?2:1);if(speciesTier[i]===5)return t===terrain?1+.18*(biomes[terrain]?.at(-1)===biome?2:1):1;let boost=[.05,.08,.12,.16,.20][speciesTier[i]];return t===terrain?1+boost*(b===biome?2:1):1}
function glowPet(node,i,t,b){if(!node)return;let bonus=specialty(i,t,b)-1;node.style.filter=bonus>0?'drop-shadow(0 0 '+Math.round(4+bonus*35)+'px '+rarityTiers[speciesTier[i]].color+')':'none'}
function awardSkillXP(p,k,amount){p.skillXP=p.skillXP||{};p.skillLevels=p.skillLevels||{};p.skillLevels[k]=p.skillLevels[k]||1;if(p.skillLevels[k]>=skillCap())return 0;p.skillXP[k]=(p.skillXP[k]||0)+Math.max(0,Math.round(amount*(1+gearBonus(p,'skillXP'))));let gained=0;while(p.skillLevels[k]<skillCap()&&p.skillXP[k]>=skillNeed(p.skillLevels[k])){p.skillXP[k]-=skillNeed(p.skillLevels[k]);p.skillLevels[k]++;gained++}return gained}
let trainingGame=null,trainingTimer=null;
function trainingNeed(points){return 10+5*points}
let autoTrainingTimer=null;
function trainingTerrain(k){return ['speed','swim','climb'].includes(k)?k:null}
function enterTrainingSection(game,section,distance=0){
 Object.assign(game,{currentSection:section,biome:section.name,terrain:section.type,sectionLength:section.length,
   distance:Math.min(distance,section.length),hazardPassed:false,lastObstacle:''});
}
function checkTrainingHazard(game,pet){
 const hazard=game.currentSection.hazard;
 if(!hazard||game.hazardPassed||game.distance<game.sectionLength*hazard.at)return;
 game.hazardPassed=true;
 const avoided=game.terrain==='swim'?Math.abs(game.lane-hazard.lane)>18:game.elapsedMs<game.jumpUntil;
 if(avoided){game.successes++;game.lastObstacle='Obstacle cleared';}
 else{pet.energy=Math.max(0,pet.energy-2);game.lastObstacle='Hit obstacle · −2 energy';}
}
function trainStat(k){
 if(![...statNames,'stamina'].includes(k)||raceState?.running||trainingGame?.running)return;
 let p=s.pets[s.active];if(p.energy<2)return toast('Feed your pet before training!');
 trainingGame={skill:k,pet:s.active,running:true,finished:false,segments:0,earned:0,distance:0,obstacles:0,phase:0,lastObstacle:'',startedAt:performance.now(),elapsedMs:0,speedMultiplier:1,lane:50,boostUntil:0,jumpUntil:0,successes:0,course:makeCourseGenerator('training')};
 enterTrainingSection(trainingGame,trainingGame.course.next(trainingTerrain(k)));
 trainingGame.nextSection=trainingGame.course.next(trainingTerrain(k));
 
 showAutoTraining(true);
 clearInterval(autoTrainingTimer);
 autoTrainingTimer=setInterval(()=>{
 const g=trainingGame;if(!g?.running){clearInterval(autoTrainingTimer);return}
 if(g.paused)return;
 const pet=s.pets[g.pet];g.frame=(g.frame||0)+1;if(g.speedMultiplier===1&&g.frame%2===0)return;g.phase++;
 g.elapsedMs+=420;
 const boost=specialty(g.pet,g.terrain,g.biome);
 const timingBoost=g.terrain==='speed'&&g.elapsedMs<g.boostUntil?g.boostPower:1;
 let moved=courseSpeed(statNames.map(k=>effectiveStat(g.pet,k)/10),g.currentSection,false,boost)*10*timingBoost;g.distance+=moved;g.totalDistance=(g.totalDistance||0)+moved;let meters=Math.floor(g.totalDistance)-(g.awardedMeters||0);if(meters>0){g.awardedMeters=Math.floor(g.totalDistance);awardSkillXP(pet,g.terrain,meters);g.earned+=meters;let xp=Math.floor(g.awardedMeters*.5),tx=Math.floor(g.awardedMeters*.05),st=Math.floor(g.awardedMeters*.15);pet.xp+=xp-(g.petAward||0);s.globalXP+=tx-(g.trainerAward||0);awardSkillXP(pet,'endure',st-(g.staminaAward||0));awardSkillXP(pet,'recover',st-(g.staminaAward||0));g.petAward=xp;g.trainerAward=tx;g.staminaAward=st;}
 checkTrainingHazard(g,pet);
 pet.energy=Math.max(0,pet.energy-(.025+.18/(1+effectiveStat(g.pet,'endure')/55))*(1-gearBonus(pet,'saving')));
 if(g.distance>=g.sectionLength){
  g.segments++;
  const overflow=g.distance-g.sectionLength;
  enterTrainingSection(g,g.nextSection,overflow);
  g.nextSection=g.course.next(trainingTerrain(g.skill));
  save();showAutoTraining(false);
 }else showAutoTraining(false);
 if(pet.energy<=0){g.paused=true;save();showAutoTraining(true);}
 },210);
}
function trainingTrackHTML(g){
 const obstacle=g.currentSection.hazard;
 const hazard=obstacle?`<span class="interactive-obstacle" style="left:${obstacle.at*100}%;top:${g.terrain==='swim'?obstacle.lane:50}%" ${g.hazardPassed?'hidden':''}>
   ${g.terrain==='swim'?'🪨':'🪵'}</span>`:'';
 return renderCourseTrack({id:'training-track',label:'Training track, left to right',sections:[g.currentSection],end:'Next section',
   lanes:[{id:'interactive-pet',progress:Math.min(1,g.distance/g.sectionLength),species:g.pet,obstacle:hazard}]});
}
function showAutoTraining(rebuild=false){
 const g=trainingGame,host=document.getElementById('overlay');if(!g||!host)return;
 const p=s.pets[g.pet],progress=Math.min(1,g.distance/g.sectionLength);
 const track=document.getElementById('training-track');
 if(rebuild||!track){
   host.innerHTML=`<div class="training-fullscreen derby-training" role="dialog" aria-modal="true" aria-label="Pet training">
     <div class="row"><h2>🏋️ ${g.skill==='stamina'?'Stamina':skillLabels[g.skill]}</h2><div class="row">
       <button class="btn secondary small" data-action="train2x" id="training-speed">${g.speedMultiplier}× Speed</button>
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
         ${g.paused?`<button class="btn small" data-action="trainfeed">🍎 Snack · ${trainingSnackQuote(p).cost} 🪙</button>`:''}
         <div id="training-controls"></div>
       </section>
       ${trainingTrackHTML(g)}
     </div></div>`;
 }else if(g.trackSection!==g.currentSection){
   track.outerHTML=trainingTrackHTML(g);
 }
 g.trackSection=g.currentSection;
 updateTrainingControls(g);
 positionTrainingPet(g);
 const seconds=Math.floor(g.elapsedMs/1000),clock=document.getElementById('training-clock');
 if(clock)clock.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 const energy=document.getElementById('training-energy');if(energy)energy.textContent=`${Math.ceil(p.energy)}/${maxEnergy(p)}`;
 const speed=document.getElementById('training-speed');if(speed)speed.textContent=g.speedMultiplier+'× Speed';
 const info=document.getElementById('training-info');if(info)info.textContent=`${g.biome} → ${g.nextSection.name} · ${g.segments} sections · +${g.earned} skill XP`;
 const bar=document.getElementById('training-progress');if(bar)bar.style.width=progress*100+'%';
 const obs=document.getElementById('training-obstacles');if(obs)obs.textContent=`${Math.floor(g.totalDistance||0)} m total · ${g.lastObstacle||'Training…'}`;
}
function positionTrainingPet(g){
 const jumping=g.terrain==='climb'&&g.elapsedMs<g.jumpUntil;
 positionCoursePet('interactive-pet',{species:g.pet,progress:Math.min(1,g.distance/g.sectionLength),
   height:g.terrain==='swim'?g.lane:jumping?30:50,pose:animationPose(g.terrain,g.elapsedMs,jumping),terrain:g.terrain,biome:g.biome});
 const hazard=document.querySelector('#training-track .interactive-obstacle');
 if(hazard)hazard.hidden=g.hazardPassed;
}
function timingPosition(g){return 100*Math.abs(((g.elapsedMs%2400)/1200)-1)}
function updateTrainingControls(g){
 const controls=document.getElementById('training-controls');
 if(!controls)return;
 if(controls.dataset.terrain!==g.terrain){
 controls.dataset.terrain=g.terrain;
 controls.innerHTML=g.terrain==='swim'?`<label>Move up or down to dodge<input id="swim-slider" type="range" min="8" max="92" value="${g.lane}" style="width:100%"></label>`:g.terrain==='climb'?`<button class="btn" data-action="trainingjump">⬆ Jump / climb</button><p class="hint">Jump just before the obstacle reaches you.</p>`:`<div class="boost-meter"><span id="boost-marker"></span></div><button class="btn" data-action="trainingboost">⚡ Boost</button><p class="hint">Red: small · Yellow: medium · Green: big boost</p>`;
 const slider=document.getElementById('swim-slider');if(slider)slider.addEventListener('input',()=>{g.lane=Number(slider.value);positionTrainingPet(g)});
 }
 const marker=document.getElementById('boost-marker');if(marker)marker.style.left=timingPosition(g)+'%';
}
function trainingBoost(){let g=trainingGame;if(!g?.running||g.terrain!=='speed'||g.elapsedMs<g.boostUntil)return;let d=Math.abs(timingPosition(g)-50);g.boostPower=d<=10?2:d<=28?1.5:1.15;g.boostUntil=g.elapsedMs+1600;g.successes++;awardSkillXP(s.pets[g.pet],'speed',d<=10?3:d<=28?2:1)}
function trainingJump(){let g=trainingGame;if(g?.running&&g.terrain==='climb'&&g.elapsedMs>=g.jumpUntil+300)g.jumpUntil=g.elapsedMs+850}
function finishAutoTraining(){let g=trainingGame;if(!g)return;clearInterval(autoTrainingTimer);g.running=false;g.finished=true;save();document.getElementById('overlay').innerHTML=`<div class="training-fullscreen"><h2>🏅 Training finished</h2><p>⏱️ ${Math.floor(g.elapsedMs/60000)}m ${Math.floor(g.elapsedMs/1000)%60}s · Cleared ${g.segments} sections · +${g.earned} ${g.skill==='stamina'?'Stamina':skillLabels[g.skill]} XP</p><p>⚡ ${Math.ceil(s.pets[g.pet].energy)} energy left</p><div class="modalactions"><button class="btn secondary" data-action="autoclose">Finish</button><button class="btn" data-action="autoagain" ${s.pets[g.pet].energy<2?'disabled':''}>Continue</button></div></div>`}
function showTraining(){let g=trainingGame,host=document.getElementById('overlay');if(!g||!host)return;let names={speed:'🏃 Speed · Catch the target',swim:'🏊 Swim · Dodge the waves',climb:'🧗 Climb · Grab the handhold',endure:'⚡ Endure · Hold your pace',recover:'💨 Recover · Time your breath'};let instructions={speed:'Tap when the moving marker reaches the green target.',swim:'Dodge alternating waves: aim for the left lane, then right lane.',climb:'Grab handholds in order: left, middle, right.',endure:'Keep a steady pace: aim for the middle of the slower-moving meter.',recover:'Hit the tiny center window on the fast-moving recovery meter.'};host.innerHTML=`<div class="training-fullscreen" role="dialog" aria-modal="true" aria-label="Training minigame"><h2>${names[g.skill]}</h2><p class="hint">${instructions[g.skill]} Eight tries, 22 seconds. Better accuracy earns more training XP.</p><div style="position:relative;height:76px;border-radius:18px;background:var(--bg);border:2px solid var(--line);margin:25px 0;overflow:hidden"><div style="position:absolute;left:${g.skill==='swim'?(g.attempts%2?22:62):g.skill==='climb'?[17,42,67][g.attempts%3]:g.skill==='recover'?46:42}%;width:${g.skill==='recover'?8:16}%;top:0;bottom:0;background:#65c99177;border-left:2px solid #3b9d68;border-right:2px solid #3b9d68"></div><div id="training-marker" style="position:absolute;left:${g.position}%;top:5px;bottom:5px;width:9px;border-radius:8px;background:var(--accent);transform:translateX(-50%);box-shadow:0 0 10px #0003"></div></div><p id="training-counter" style="text-align:center;font-weight:800">${g.attempts}/8 attempts · ${g.score} points</p><div class="modalactions"><button class="btn secondary" data-action="trainingfinish">Finish early</button><button class="btn" data-action="trainingtap">${g.skill==='swim'?'Dodge!':g.skill==='climb'?'Grab!':g.skill==='recover'?'Recover!':g.skill==='endure'?'Hold pace!':'Tap!'}</button></div></div>`}
function trainingTap(){let g=trainingGame;if(!g||g.finished)return;let target=g.skill==='speed'?50:g.skill==='swim'?(g.attempts%2?30:70):g.skill==='climb'?[25,50,75][g.attempts%3]:g.skill==='endure'?50:50;let distance=Math.abs(g.position-target);g.score+=distance<(g.skill==='recover'?5:8)?3:distance<17?2:distance<28?1:0;g.attempts++;g.phase+=1.7;if(g.attempts>=8)finishTraining();else showTraining()}
function finishTraining(){let g=trainingGame;if(!g||g.finished)return;g.finished=true;clearInterval(trainingTimer);let earned=Math.max(1,Math.min(5,Math.ceil(g.score/5))),p=s.pets[g.pet],k=g.skill;p.trainingXP[k]=(p.trainingXP[k]||0)+earned;let gains=0,cap=level(p.xp)*10;while(p.training[k]<cap&&p.trainingXP[k]>=trainingNeed(p.training[k])){p.trainingXP[k]-=trainingNeed(p.training[k]);p.training[k]++;gains++}save();let host=document.getElementById('overlay');host.innerHTML=`<div class="training-fullscreen" role="dialog" aria-modal="true"><h2>🎉 Training complete!</h2><p>You earned <strong>${earned} training XP</strong> for ${esc(k)}.</p><p>${gains?`🌟 +${gains} stat point!`:`${p.trainingXP[k]}/${trainingNeed(p.training[k])} XP toward your next point.`}</p><button class="btn secondary" data-action="trainingclose">Finish</button><button class="btn" data-action="trainingagain">Continue training</button></div>`}
function trainingMenu(){let p=s.pets[s.active];let host=document.getElementById('overlay');host.innerHTML=`<div class="training-fullscreen" role="dialog" aria-modal="true"><div class="row"><h2>🏋️ Choose a skill</h2><button class="btn secondary" data-action="trainingmenuclose">✕ Close</button></div><p class="hint">Training has no entry energy cost. Training is automatic. Energy drains slowly as your pet moves.</p>${petSkillSheet(p)}<div class="training-menu">${['speed','swim','climb','stamina'].map(k=>`<button class="btn secondary" data-action="train" data-stat="${k}" ${p.energy<2||(k==='stamina'?p.skillLevels?.endure>=skillCap()&&p.skillLevels?.recover>=skillCap():p.skillLevels?.[k]>=skillCap())?'disabled':''}>${k==='stamina'?'⚡ Stamina (Endurance + Recovery)':skillLabels[k]} <span class="tiny">· Auto train</span></button>`).join('')}</div></div>`}
function trainingSnackQuote(p){let q=feedQuote(p,'snack');return {...q,cost:Math.ceil(q.cost*1.1)}}
function trainingSnack(){let g=trainingGame;if(!g?.paused)return;let p=s.pets[g.pet],q=trainingSnackQuote(p);if(s.coins<q.cost)return toast('Not enough coins');s.coins-=q.cost;p.energy=Math.min(maxEnergy(p),p.energy+q.gain);p.feedConsumed=Math.round(((p.feedConsumed||0)+q.pounds)*100)/100;g.paused=false;save();showAutoTraining(true)}
