import {fullscreenButton} from '../horse/fullscreen.js?v=023014';
import {TRAITS,TYPES,STATS,STAT_LABELS,STAGES,STAGE_LABELS,EVOLUTION_LEVELS,isMature,HABITATS,SLOTS,PARTY,HOUR,cap,founder,wildFounder,COAT_RARITIES,childOf,addPet,breedEgg,hatch,HATCH_SUPPLIES,SUPPLY_LIMIT,supplyCount,buyHatchSupply,useHatchSupply,feed,advance,stats,level as creatureLevel,keeperCap,xpCeiling,xpRoom,canTrain,formatTime,specialtyKey,traitHue,randomCoat,MARKINGS,MARKING_LABELS,RACE_FORMATS,raceEligible,makeRace,completeRace,makeTraining,completeTraining,concentration} from './model.js?v=023011';
import {mountScene,drawThumbnail,raceCanvasHeight} from './scene.js?v=02308';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const display=t=>t.map(x=>TYPES[x].label).join(' + ');
const back=(r='stable',title='Creatures')=>'<p><a href="#'+r+'">‹ '+title+'</a></p>';
const button=(action,label,dataset='',cls='secondary',disabled=false)=>'<button type="button" class="'+cls+'" data-critter-action="'+action+'" '+dataset+(disabled?' disabled':'')+'>'+label+'</button>';
const opts=(values,selected)=>values.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(l)+'</option>').join('');
const select=(id,label,values,selected)=>'<label>'+label+'<select data-critter-field="'+id+'">'+opts(values,selected)+'</select></label>';
const traitsOptions=TRAITS.map(t=>[t,TYPES[t].label]);
const attr=(k,v)=>'data-'+k+'="'+esc(v)+'"';
const chips=p=>'<div class="trait-chips">'+p.traits.map(t=>'<span style="--trait:'+TYPES[t].color+'">'+TYPES[t].label+'</span>').join('')+'</div>';
const card=(route,title,description,icon)=>'<a class="app-card" href="#'+route+'"><span class="critter-app-icon">'+icon+'</span><strong>'+title+'</strong><small>'+description+'</small></a>';
const modes=['idle','walk','run','swim','fly'];
const motionControls=(mode,p)=>'<div class="critter-modes" role="group" aria-label="Movement">'+modes.filter(m=>m!=='fly'||p.traits.includes('flier')).map(m=>button('motion',cap(m),attr('mode',m)+' aria-pressed="'+(mode===m)+'"')).join('')+'</div>';
const eggArt=h=>'<div class="egg-art" style="--egg-hue:'+Math.round(h)+'"><i></i><b></b><em></em></div>';
const timer=(until,ready='Ready')=>'<span data-critter-until="'+until+'" data-ready-label="'+esc(ready)+'">'+(until<=Date.now()?ready:formatTime(until-Date.now()))+'</span>';
const levelStats=p=>'<div class="critter-stats">'+Object.entries(stats(p)).map(([k,v])=>'<div><span>'+STAT_LABELS[k]+'</span><strong>'+v+'</strong><div class="stat-track"><i style="width:'+Math.min(100,v/1.55)+'%"></i></div><small>Gene '+p.potential[k]+' · trained +'+p.training[k]+'</small></div>').join('')+'</div>';
const canvas=(id,cls='critter-preview',w=640,h=440)=>'<canvas id="'+id+'" class="'+cls+'" width="'+w+'" height="'+h+'" aria-label="Animated creature preview"></canvas>';
const thumb=p=>'<canvas class="critter-thumb" width="320" height="220" data-thumb="'+esc(p.id)+'" aria-label="'+esc(p.name)+'"></canvas>';
const rarityBadge=p=>p.coatRarity&&p.coatRarity!=='natural'?'<span class="coat-rarity '+esc(p.coatRarity)+'">✧ '+esc(COAT_RARITIES[p.coatRarity])+'</span>':'';

const panel=(s)=>'<section class="panel">'+s+'</section>';
export const ROUTES=new Set(['stable','herd','horse','breed','catch','fun','course','results','hybrids','collection','breed-guide','critter','hatchery','hatchery-shop','wild','training','race']);
export function createCritterUI({app,getState,save,render,open,tell,scene=mountScene}){
 const randomTestParent=()=>{const p=founder();let n=Math.random()<.65?1:1+Math.floor(Math.random()*5);const pool=[...TRAITS];p.traits=[];while(p.traits.length<n)p.traits.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);p.traits=TRAITS.filter(t=>p.traits.includes(t));Object.assign(p,randomCoat(p.traits));return p};
 let manualTest=false,expandedCoat='',wildLand=null,autoTraining=true,boostEgg='';
 const repeatDelay=5000,raceRoutes=new Set(['race','course','results']);
 let stop=[],thumbs=new Map(),motion='idle',parents=['',''],testParents=[founder('runner'),founder('flier')],testChild=null,flag=false,debug=false,testStage='adult',wild=[],race=null,raceFocus='speed',raceHabitat='meadow',raceSize=1,raceRoster=[],trainId='';
 const demo=TRAITS.map((t,i)=>({...founder(t,()=>.5),id:'demo-'+t,name:['Pip','Clover','Moss','Wren','River'][i],marking:'plain'}));
 const model=()=>getState().critters;
 const capLevel=()=>keeperCap(getState()),level=p=>creatureLevel(p,capLevel());
 const brief=p=>'<strong>'+esc(p.name)+'</strong>'+rarityBadge(p)+chips(p)+'<small>'+STAGE_LABELS[p.stage]+' · Lv '+level(p)+'</small>';
 const pet=id=>model().pets.find(p=>p.id===id);
 const active=()=>pet(model().active)||model().pets[0];
 function track(p){thumbs.set(p.id,p);return thumb(p)}
 function renderHome(d){
 const pets=d.party.map(pet).filter(Boolean),hab=HABITATS[d.habitat];
 return '<div class="critter-heading"><div><h1>Creature sanctuary</h1><p class="detail">Creature Update</p></div><a href="#herd" class="button secondary small">'+d.pets.length+' creatures</a></div>'+
 '<a href="#wild" class="button primary explore-first">Explore & catch creatures</a>'+
 '<section class="sanctuary"><div class="scene-head"><div><strong>'+hab.label+'</strong><small>'+hab.domain+(pets.length?' · '+pets.length+' in your party':' · Wild creature preview')+'</small></div>'+select('habitat','Habitat',Object.entries(HABITATS).map(([k,v])=>[k,v.label]),d.habitat)+'</div>'+canvas('habitat','critter-habitat',800,360)+'<p class="scene-foot">'+(pets.length?'Your creatures explore on their own.':'Explore a habitat and offer treats to catch your first creatures.')+'</p></section>'+
 '<div class="app-grid critter-apps">'+card('herd','My creatures','Party & storage','✦')+card('hatchery','Hatchery',d.eggs.length+' / 12 slots','◉')+card('breed','Breeding','Combine specialties','♡')+card('training','Training & races','Land, sky and sea','↗')+card('hybrids','Hybrids','Test all combinations','✧')+'</div>';
 }
 function herd(d){return back()+'<h1>My creatures</h1><p class="detail">Party '+d.party.length+' / '+PARTY+' · '+d.pets.length+' total</p>'+['Party','Storage'].map((label,i)=>'<h2>'+label+'</h2><div class="creature-grid">'+(d.pets.filter(p=>i?!d.party.includes(p.id):d.party.includes(p.id)).map(p=>'<a class="creature-card" href="#critter/'+esc(p.id)+'">'+track(p)+brief(p)+(d.active===p.id?'<small>Active racer</small>':'')+'</a>').join('')||'<p class="detail">No creatures here yet.</p>')+'</div>').join('')+(!d.pets.length?'<a class="button" href="#wild">Explore & catch creatures</a>':'')}
 function detail(p,d){
 if(!p)return herd(d);
 const full=p.lastFed&&Date.now()-p.lastFed<2*HOUR;
 return back('herd','My creatures')+'<h1>'+esc(p.name)+'</h1>'+panel(canvas('detail')+rarityBadge(p)+chips(p)+'<p class="detail">'+STAGE_LABELS[p.stage]+' · Level '+level(p)+' · '+Math.min(p.xp,xpCeiling(capLevel()))+' XP</p>'+ (xpRoom(p,capLevel())===0?'<p class="cap-note">Keeper level '+capLevel()+' cap reached. '+(p.xp>xpCeiling(capLevel())?'Previously earned XP is reserved until your keeper level rises. ':'')+'Earn keeper XP in your Brain garden to unlock higher levels.</p>':'')+(p.stage==='baby'?'<p>Becomes adult in '+timer(p.stageEnd)+'</p>':p.stage==='ascended'?'<p class="detail">Final evolution unlocked at level '+EVOLUTION_LEVELS.ascended+'</p>':'<p class="detail">Next evolution · Level '+(p.stage==='adult'?EVOLUTION_LEVELS.evolved:EVOLUTION_LEVELS.ascended)+'</p>')+motionControls(motion,p)+levelStats(p))+panel('<h2>Care</h2>'+button('feed','Feed a treat',attr('id',p.id)+' data-feed-at="'+(p.lastFed?p.lastFed+2*HOUR:0)+'"','primary',full||getState().treats<1)+(full?'<p class="detail">Full · '+timer(p.lastFed+2*HOUR)+' until next feeding</p>':'<p class="detail">'+((p.stage==='baby'?'Reduces baby timer by one hour · ':'')+'+'+Math.min(5,xpRoom(p,capLevel()))+' XP')+'</p>')+'<label>Name<input data-critter-field="rename" data-id="'+esc(p.id)+'" maxlength="30" value="'+esc(p.name)+'"></label>'+button('party',d.party.includes(p.id)?'Move to storage':'Move to party',attr('id',p.id))+(d.party.includes(p.id)?button('active','Set active racer',attr('id',p.id),'secondary',d.active===p.id):'')+(d.pets.length>2?button('release','Set free',attr('id',p.id),'secondary danger'):'')+'<details><summary>Genes & family</summary><pre>'+esc(JSON.stringify({traits:p.traits,hue:p.hue,saturation:p.saturation,shade:p.shade,marking:p.marking,potential:p.potential,parents:p.parents,mutationRates:p.mutationRates,mutations:p.mutations},null,2))+'</pre></details>');
 }
 function hatchery(d){
 const now=Date.now(),stock=Object.keys(HATCH_SUPPLIES).reduce((n,k)=>n+supplyCount(d,k),0);
 return back()+'<h1>Hatchery</h1><p class="detail">'+d.eggs.length+' of 12 slots · Eggs incubate for 12 real-life hours.</p>'+
 '<a class="hatch-shop-link" href="#hatchery-shop"><span><strong>Hatchery shop</strong><small>'+stock+' boosts in your bag</small></span><span class="hatch-shop-arrow" aria-hidden="true">›</span></a>'+
 '<div class="egg-grid">'+Array.from({length:SLOTS},(_,i)=>{const e=d.eggs[i],ready=e&&e.readyAt<=now;
 return '<div class="egg-slot'+(e?' occupied':'')+(e&&!ready?' incubating':'')+'">'+(e?eggArt(e.child.hue)+'<strong>Egg '+(i+1)+'</strong><small>'+timer(e.readyAt,'Ready to hatch')+'</small>'+
 button('hatch','Hatch',attr('id',e.id)+' data-hatch-at="'+e.readyAt+'"','secondary small',!ready)+
 (!ready?button('egg-boost','Speed up',attr('id',e.id)+' data-boost-until="'+e.readyAt+'"','small'): ''):
 '<div class="egg-empty">+</div><span class="detail">Empty slot</span>')+'</div>'}).join('')+'</div><a class="button" href="#breed">Breed creatures</a>';
 }
 function hatcheryShop(d){
 const now=Date.now(),s=getState();
 if(!d.eggs.some(e=>e.id===boostEgg))boostEgg=d.eggs.find(e=>e.readyAt>now)?.id||d.eggs[0]?.id||'';
 const selected=d.eggs.find(e=>e.id===boostEgg),ready=selected&&selected.readyAt<=now;
 return back('hatchery','Hatchery')+'<h1>Hatchery shop</h1><p class="detail">Buy single-use boosts with your treats or race coins. Save them for any egg; normal incubation still works for free.</p>'+
 panel((d.eggs.length?select('boost-egg','Choose an egg',d.eggs.map((e,i)=>[e.id,'Egg '+(i+1)+(e.readyAt<=now?' · Ready':'')]),boostEgg):'<p class="detail">No eggs yet. You can still stock up.</p>')+
 (selected?'<div class="boost-target'+(!ready?' incubating':'')+'">'+eggArt(selected.child.hue)+'<div><strong>Egg '+(d.eggs.indexOf(selected)+1)+'</strong><p>'+timer(selected.readyAt,'Ready to hatch')+'</p></div>'+button('hatch','Hatch',attr('id',selected.id)+' data-hatch-at="'+selected.readyAt+'"','secondary small',!ready)+'</div>':'')+
 '<p class="detail boost-wallet">'+s.treats+' treats · '+s.coins+' coins</p>')+
 '<div class="hatch-supply-list">'+Object.entries(HATCH_SUPPLIES).map(([key,item])=>{
 const owned=supplyCount(d,key),canUse=selected&&!ready&&owned>0,dataset=attr('item',key);
 return panel('<div class="hatch-supply-heading"><span aria-hidden="true" class="hatch-supply-icon '+key+'">'+item.symbol+'</span><div><h2>'+item.label+'</h2><p>−'+item.hours+' '+(item.hours===1?'hour':'hours')+' incubation</p></div><small class="supply-count">'+owned+' owned</small></div>'+
 '<p class="detail">'+item.description+'</p><div class="hatch-supply-actions">'+button('buy-boost','Buy · '+item.price+' '+item.currency,dataset,'secondary',s[item.currency]<item.price||owned>=SUPPLY_LIMIT)+
 button('use-boost','Use boost',dataset+' data-boost-until="'+(selected?.readyAt||0)+'"','primary',!canUse)+'</div>');
 }).join('')+'</div><p class="detail">Boosts stack and never reduce time below zero. If less time remains than the boost provides, the egg becomes ready immediately.</p>';
 }
 function breeding(d){
 const adults=d.pets.filter(isMature);for(let i=0;i<2;i++)if(!adults.some(p=>p.id===parents[i]))parents[i]=adults[i]?.id||'';
 const a=pet(parents[0]),b=pet(parents[1]),valid=a&&b&&a.id!==b.id;
 return back()+'<h1>Breeding</h1>'+panel('<p class="detail">Choose two unrelated mature creatures. Their offspring inherits traits, coat genes and stat potential.</p><div class="founder-grid">'+[a,b].map((p,i)=>'<div>'+select('parent'+i,'Parent '+(i+1),[['','Choose a creature'],...adults.map(x=>[x.id,x.name+' · '+display(x.traits)])],parents[i])+(p?track(p)+chips(p):'')+'</div>').join('')+'</div>'+(valid?'<p>Possible specialties: '+display(TRAITS.filter(t=>a.traits.includes(t)||b.traits.includes(t)))+'</p>':'')+button('breed','Create egg · '+d.eggs.length+'/12','','primary',!valid||d.eggs.length>=SLOTS)+'<small class="detail">50/50 parent trait-count inheritance; a rare 1% chance of an additional shared-family specialty when possible. Different pure founders can produce a dual-specialty offspring.</small>');
 }
 function explore(d){
 const lands=Object.keys(HABITATS),n=lands.indexOf(d.habitat),h=HABITATS[d.habitat];
 if(wildLand!==d.habitat||wildLand===null){wildLand=d.habitat;wild=Array.from({length:Math.random()<.5?1:2},()=>wildFounder(h.types[Math.floor(Math.random()*h.types.length)]));}
 return back()+'<h1>Explore</h1>'+panel('<div class="land-header"><strong>'+h.label+'</strong><small>'+h.domain+' · '+(n+1)+' / '+lands.length+' habitats</small></div>'+canvas('wild','critter-habitat',800,360)+'<div class="land-navigation">'+button('wild-prev','‹ Previous land')+button('wild-next','Next land ›')+'</div>'+button('wild-reroll','Visit again','','secondary race-start'))+
 '<div class="creature-grid">'+(wild.length?wild.map(p=>'<div class="creature-card">'+track(p)+brief(p)+button('catch','Offer 1 treat',attr('id',p.id),'secondary small',getState().treats<1)+'</div>').join(''):'<p class="detail">The wild creatures have gone home with you. Visit another habitat to explore.</p>')+'</div>';
 }
 const coatOptions=MARKINGS.map(m=>[m,MARKING_LABELS[m]]);
 const coatControls=(p,prefix)=>'<details class="coat-details"'+(expandedCoat===prefix?' open':'')+'><summary>Coat · '+esc(MARKING_LABELS[p.marking]||'Solid')+'</summary>'+select(prefix+'-marking','Pattern',coatOptions,p.marking)+
 '<label>Hue <input type="range" min="0" max="359" step="1" data-critter-field="'+prefix+'-hue" value="'+Math.min(359,Math.round(p.hue))+'"></label>'+
 '<label>Color intensity <input type="range" min=".30" max=".83" step=".01" data-critter-field="'+prefix+'-saturation" value="'+(p.saturation??.52)+'"></label>'+
 '<label>Lightness <input type="range" min="-.20" max=".22" step=".01" data-critter-field="'+prefix+'-shade" value="'+(p.shade??0)+'"></label></details>';
 const traitButtons=(p,action,idx='')=>'<div class="trait-picker" role="group" aria-label="'+(idx!==''?'Parent '+(+idx+1)+' specialties':'Offspring specialties')+'">'+TRAITS.map(t=>'<button type="button" class="trait-toggle" style="--trait:'+TYPES[t].color+'" data-critter-action="'+action+'" data-index="'+idx+'" data-trait="'+t+'" aria-pressed="'+p.traits.includes(t)+'" '+(p.traits.length===1&&p.traits.includes(t)?'disabled':'')+'>'+TYPES[t].label+'</button>').join('')+'</div>';
 function test(){
 if(!testChild)testChild=childOf(testParents[0],testParents[1]);
 if(motion==='fly'&&!testChild.traits.includes('flier'))motion='idle';
 return back()+'<h1>Hybrids</h1>'+panel('<p class="detail">Select specialties for each parent, or roll a random creature.</p>'+
 '<div class="founder-grid hybrid-parents">'+testParents.map((p,i)=>'<div><div class="hybrid-parent-heading"><strong>Parent '+(i+1)+'</strong>'+button('test-random-parent','↻ Random',attr('index',i),'secondary small')+'</div>'+traitButtons(p,'test-parent-toggle',i)+track(p)+coatControls(p,'parentcoat'+i)+'</div>').join('')+'</div>'+
 '<div class="hybrid-tools">'+select('test-stage','Growth stage',STAGES.map(s=>[s,STAGE_LABELS[s]+(EVOLUTION_LEVELS[s]?' · Lv '+EVOLUTION_LEVELS[s]:'')]),testStage)+motionControls(motion,testChild)+'</div>'+
 button('test-child','↻ Reroll offspring','','secondary critter-reroll')+canvas('hybrid')+chips(testChild)+'<p class="detail">'+(manualTest?'Manual test · ':'Inherited coat · ')+esc(MARKING_LABELS[testChild.marking]||'Solid')+(testChild.mutations?.length?' · '+testChild.mutations.length+' spontaneous mutation(s)':'')+'</p>'+
 button('random-all','↻ Randomize all','','primary critter-main')+
 '<details class="hybrid-inspector"'+(manualTest?' open':'')+'><summary>Manual anatomy & coat test</summary>'+traitButtons(testChild,'test-offspring-toggle')+coatControls(testChild,'childcoat')+button('test-random-coat','↻ Random coat')+'</details>'+
 '<div class="hybrid-debug">'+button('debug',debug?'Hide joints':'Show attachment points')+button('flag',flag?'Flagged · variables below':'⚑ Flag hybrid')+'</div>'+
 (flag?'<textarea aria-label="Hybrid variables" readonly rows="10">'+esc(JSON.stringify({offspring:{...testChild,stage:testStage,motion},parents:testParents},null,2))+'</textarea>':'')+levelStats({...testChild,stage:testStage}));
 }
 function collection(d){return back('utilities','Utilities')+'<h1>Collection</h1><p class="detail">'+d.discovered.length+' / 31 specialty combinations discovered</p><div class="creature-grid">'+Array.from({length:31},(_,n)=>{const ts=TRAITS.filter((_,i)=>(n+1)&(1<<i)),found=d.discovered.includes(specialtyKey(ts)),p={...demo[0],id:'collection-'+(n+1),traits:ts,hue:traitHue(ts)};return '<div class="creature-card '+(found?'':'undiscovered')+'">'+(found?track(p):'<div class="unknown-creature">?</div>')+chips(p)+'<small>'+(found?'Discovered':'Not discovered')+'</small></div>'}).join('')+'</div>'+panel('<h2>Founder specialties</h2>'+TRAITS.map(t=>'<p><strong>'+TYPES[t].label+'</strong> · '+TYPES[t].part+'<br>'+TYPES[t].benefit+' / '+TYPES[t].drawback+'</p>').join(''))}
 function syncRaceRoster(d){
 const eligible=raceEligible(d,raceHabitat),validIds=new Set(eligible.map(p=>p.id));
 raceRoster=[...new Set(raceRoster.filter(id=>validIds.has(id)))].slice(0,raceSize);
 const preferred=[...eligible].sort((a,b)=>Number(b.id===d.active)-Number(a.id===d.active));
 for(const p of preferred)if(raceRoster.length<raceSize&&!raceRoster.includes(p.id))raceRoster.push(p.id);
 return eligible;
 }
 const raceTime=ms=>(ms/1000).toFixed(2)+' s';
 const raceTitle=size=>RACE_FORMATS[size]+' race';
 
 function canRepeat(session){
 return !!session?.training&&session.entries.every(e=>model().party.includes(e.p.id)&&pet(e.p.id))&&session.entries.some(e=>canTrain(pet(e.p.id),capLevel()));
 }
 function beginTraining(ids,skill,repeat,round=1){
 const next=makeTraining(model(),ids,skill,capLevel());next.autoRepeat=!!repeat;next.nextAt=0;next.round=round;race=next;open('race');
 }
 function nextTraining(session){
 if(race!==session||!session.finished||!canRepeat(session))return false;
 beginTraining(session.entries.map(e=>e.p.id),session.skill,session.autoRepeat,session.round+1);return true;
 }
 function autoPending(session){
 return !!(session.training&&session.finished&&session.autoRepeat&&session.nextAt&&canRepeat(session));
 }
 function autoText(session){
 if(!canRepeat(session))return 'Keeper level cap reached';
 if(!session.autoRepeat)return 'Auto-training off';
 return 'Auto-training on';
 }
 function autoCountdown(session){
 return Math.max(0,Math.ceil((session.nextAt-Date.now())/1000));
 }
 function autoOverlay(session){
 return '<div class="race-intermission" id="race-intermission"'+(autoPending(session)?'':' hidden')+'><div class="race-intermission-card"><strong>Round '+session.round+' complete!</strong><small>Next round in</small><b id="auto-countdown" role="timer" aria-label="Seconds until next round">'+autoCountdown(session)+'</b>'+button('auto-cancel','Cancel auto-training','id="auto-cancel"','secondary small')+'</div></div>';
 }
 function refreshAuto(){
 const session=race;if(!session?.training)return;
 const label=document.getElementById('auto-countdown'),overlay=document.getElementById('race-intermission'),status=document.getElementById('race-auto-status'),resume=document.getElementById('auto-resume');
 if(label)label.textContent=autoCountdown(session);
 if(overlay)overlay.hidden=!autoPending(session);
 if(status)status.textContent=autoText(session);
 if(resume)resume.hidden=!session.finished||session.autoRepeat||!canRepeat(session);
 }
 function tickAuto(){
 const session=race;if(!session?.training||!raceRoutes.has(location.hash.slice(1).split('/')[0]))return;
 if(session.finished&&session.autoRepeat&&!canRepeat(session)){session.autoRepeat=false;session.nextAt=0;}
 if(session.finished&&session.autoRepeat&&session.nextAt&&Date.now()>=session.nextAt){nextTraining(session);return;}
 refreshAuto();
 }
 function training(d){
 const eligible=syncRaceRoster(d),party=d.party.map(pet).filter(Boolean);
 const p=party.find(q=>q.id===trainId)||party.find(q=>q.id===d.active)||party[0];
 if(trainId!=='all')trainId=p?.id||'';
 const group=trainId==='all',trainingPets=group?party:p?[p]:[],focusOptions=STATS.filter(k=>k!=='fly'||trainingPets.every(q=>q.traits.includes('flier')));
 if(!focusOptions.includes(raceFocus))raceFocus='speed';
 const ready=raceRoster.length===raceSize,sky=HABITATS[raceHabitat].domain==='Sky',trainReady=trainingPets.some(q=>canTrain(q,capLevel()));
 return back()+'<h1>Training & races</h1>'+
 panel('<h2>Race</h2><div class="race-formats" role="group" aria-label="Race format">'+Object.entries(RACE_FORMATS).map(([size,label])=>button('race-size',label+' · '+size,attr('size',size)+' aria-pressed="'+(raceSize===+size)+'"')).join('')+'</div>'+
 select('race-habitat','Terrain',Object.entries(HABITATS).map(([k,v])=>[k,v.domain+' · '+v.label]),raceHabitat)+
 '<div class="race-roster">'+Array.from({length:raceSize},(_,i)=>{const q=pet(raceRoster[i]),available=eligible.filter(p=>p.id===q?.id||!raceRoster.includes(p.id));return '<div class="race-roster-slot">'+select('racer-'+i,'Racer '+(i+1),[['','Choose a creature'],...available.map(x=>[x.id,x.name+' · '+display(x.traits)])],q?.id||'')+(q?chips(q)+'<small class="focus-readout">'+Math.round(concentration(q,raceSize*2)*100)+'% concentration</small>':'')+'</div>'}).join('')+'</div>'+
 '<p class="detail">'+(ready?(raceSize===1?'Race against one rival.':'Race against an equal-sized rival team. Lowest average finish time wins.'):(sky?'You need '+raceSize+' adult winged creature'+(raceSize===1?'':'s')+' in your party.':'You need '+raceSize+' adult creature'+(raceSize===1?'':'s')+' in your party.'))+'</p>'+
 button('race-start','Start '+raceTitle(raceSize).toLowerCase(),'','primary race-start',!ready))+
 panel('<h2>Training</h2><div class="keeper-cap"><strong>Keeper level '+capLevel()+'</strong><small>Creature level limit '+capLevel()+' · <a href="#tasks">Grow your Brain garden</a></small></div>'+(!p?'Catch creatures first.<br><a href="#wild">Explore habitats</a>':
 select('train-creature','Train',[[ 'all','Whole party · '+party.length+' creatures'],...party.map(x=>[x.id,x.name+' · Lv '+level(x)])],trainId)+
 select('race-focus','Training focus',focusOptions.map(t=>[t,STAT_LABELS[t]]),raceFocus)+
 (group?'<p class="detail">Everyone practices together at a slower pace. Rewards are granted when the last creature finishes.</p><div class="training-party">'+trainingPets.map(q=>'<div class="training-member">'+track(q)+'<div><strong>'+esc(q.name)+'</strong><small>Lv '+level(q)+' · '+STAT_LABELS[raceFocus]+' '+stats(q)[raceFocus]+'</small><small>'+Math.round(concentration(q,trainingPets.length)*100)+'% concentration</small>'+(canTrain(q,capLevel())?'':'<small class="cap-note">At level cap</small>')+'</div></div>').join('')+'</div>':track(p)+chips(p)+levelStats(p))+
 '<p class="detail">Focus helps creatures stay concentrated when others are nearby.</p>'+
 '<label class="training-auto-setting"><input type="checkbox" data-critter-field="auto-training"'+(autoTraining?' checked':'')+'> Automatically repeat after 5 seconds</label>'+
 (!trainReady?'<p class="cap-note">Level cap reached. Earn 50 keeper XP per level to unlock more training.</p>':'')+
 button('train','Start '+(group?'party':'individual')+' training','','primary race-start',!trainReady)));
 }
 function raceView(){
 if(!race)return training(model());
 const session=race,training=session.training,groups=training?['you']:['you','rival'],results=session.finished;
 const title=training?(session.size===1?'Individual training':'Party training')+' · '+STAT_LABELS[session.skill]:HABITATS[session.habitat].label+' · '+raceTitle(session.size);
 const resultTitle=training?'Training complete!':session.outcome==='win'?'You won!':session.outcome==='draw'?'A tie!':'Race complete';
 const earned=session.entries.filter(e=>e.team==='you').reduce((a,e)=>({xp:a.xp+(e.earned?.xp||0),stat:a.stat+(e.earned?.stat||0)}),{xp:0,stat:0});
 const fullReward=training&&session.entries.every(e=>e.earned?.xp===10&&e.earned?.stat===1),height=raceCanvasHeight(session.entries.length);
 return '<div class="game-toolbar race-toolbar">'+back('training','Training & races')+'</div><h1 class="race-title">'+title+'</h1>'+
 '<section class="panel race-card"><div class="race-hud"><div><small>'+(training?'Round '+session.round+' · ':'')+HABITATS[session.habitat].domain+' · '+HABITATS[session.habitat].label+'</small><strong id="race-status" role="status">'+(results?'Finished':'Get ready…')+'</strong></div><div class="race-clock"><small>Time</small><strong id="race-clock">'+raceTime(results?session.duration:0)+'</strong></div></div>'+
 '<div class="race-legend"><span><i class="race-dot you"></i> '+(training?'Your trainees':'Your team')+'</span>'+(training?'':'<span><i class="race-dot rival"></i> Rivals</span>')+'</div>'+
 '<div class="race-stage" style="--track-ratio:'+(720/height)+'">'+canvas('race','critter-race',720,height)+(training?autoOverlay(session):'')+'</div><div class="game-fullscreen-actions">'+fullscreenButton('race','entry')+'</div>'+
 (training?'<p class="detail race-auto-status" id="race-auto-status">'+autoText(session)+'</p>':'')+
 (results?'<div class="race-result"><h2>'+resultTitle+'</h2>'+(training?(fullReward?'<p>Everyone earned +1 '+STAT_LABELS[session.skill]+' · +10 XP</p>':'<p>+'+earned.stat+' '+STAT_LABELS[session.skill]+' · +'+earned.xp+' XP total (level & stat caps applied)</p>'):'<div class="race-summary"><div><small>Your '+(session.size===1?'time':'average')+'</small><strong>'+raceTime(session.playerMs)+'</strong></div><div><small>Rival '+(session.size===1?'time':'average')+'</small><strong>'+raceTime(session.rivalMs)+'</strong></div></div><p>+'+earned.xp+' XP total · +'+session.reward.coins+' coins</p>')+'</div>':'<div class="race-progress"><i id="race-progress-bar"></i></div><p class="detail race-caption">'+(training?'One shared session · everyone waits for the last finisher.':session.size===1?'First across the finish line wins.':'Team result is based on average finish time.')+'</p>')+
 groups.map(team=>'<section class="race-lineup"><h3>'+(team==='you'?(training?'Trainees':'Your '+(session.size===1?'racer':'team')):'Rivals')+'</h3>'+session.entries.filter(e=>e.team===team).map(e=>'<div class="race-entry"><span>'+esc(e.p.name)+'</span>'+chips(e.p)+'<small>'+Math.round(e.concentration*100)+'% focus</small>'+(results?'<strong>'+raceTime(e.finishMs)+'</strong>'+(e.team==='you'?'<small class="earned-xp">'+(training?'+'+(e.earned?.stat||0)+' '+STAT_LABELS[session.skill]+' · ':'')+'+'+(e.earned?.xp||0)+' XP</small>':''):'')+'</div>').join('')+'</section>').join('')+
 (results?(training?button('next-training','Train again now','','primary race-start',!canRepeat(session))+button('auto-resume','Resume auto-training','id="auto-resume"'+(session.autoRepeat||!canRepeat(session)?' hidden':''),'secondary race-start')+'<a href="#training" class="button secondary race-start">Change training</a>':'<a href="#training" class="button primary race-start">Race again</a>'):'')+'</section>'+fullscreenButton('race','exit');
 }
 function stopAll(){for(const fn of stop)fn();stop=[]}
 function stopForRoute(route){stopAll();if(route&&!raceRoutes.has(route)&&race?.training){race.autoRepeat=false;race.nextAt=0;}}
 function mount(route,arg){
 const d=model(),motionEnabled=getState().settings.motion!==false,options={motion:motionEnabled};
 const start=(id,p,opts)=>{const c=document.getElementById(id);if(c)stop.push(scene(c,p,{...options,...opts}));};
 if(route==='stable'){const owned=d.party.map(pet).filter(Boolean);start('habitat',owned.length?owned:demo,{kind:'habitat',habitat:d.habitat})}
 if(route==='wild'||route==='catch')start('wild',wild,{kind:'habitat',habitat:d.habitat});
 if(route==='critter'||route==='horse'){const p=pet(arg);if(p)start('detail',[p],{mode:motion});}
 if(route==='hybrids')start('hybrid',[{...testChild,stage:testStage}],{mode:motion,debug});
 if(route==='race'||route==='course'||route==='results')if(race){
 const current=race,h=HABITATS[current.habitat];
 start('race',current.entries.map(e=>e.p),{kind:'race',habitat:current.habitat,raceEntries:current.entries,finished:current.finished,duration:current.duration,training:!!current.training,raceMode:h.domain==='Sky'?'fly':h.domain==='Sea'?'swim':'run',
   progress:(completed,total,elapsed,countdown)=>{
   const el=document.getElementById('race-status'),clock=document.getElementById('race-clock'),bar=document.getElementById('race-progress-bar');
   if(el)el.textContent=countdown>0?'Starting in '+countdown:(current.training&&completed>0&&completed<total?'Waiting · '+completed+' / '+total:completed+' / '+total+' finished');
   if(clock)clock.textContent=raceTime(elapsed);if(bar)bar.style.width=Math.min(100,elapsed/current.duration*100)+'%';
   },
   done:()=>{if(race!==current||!(current.training?completeTraining(getState(),current):completeRace(getState(),current)))return;if(current.training){current.autoRepeat=current.autoRepeat&&canRepeat(current);current.nextAt=current.autoRepeat?Date.now()+repeatDelay:0;}save();render()}});
 }
 for(const c of app.querySelectorAll('[data-thumb]')){const p=thumbs.get(c.dataset.thumb);if(p)drawThumbnail(c,p).catch(()=>{})}
 }
 function view(route,arg){
 stopAll();thumbs.clear();
 const d=model();
 if(advance(d,Date.now(),capLevel()))save();
 switch(route){
 case 'stable':return renderHome(d);
 case 'herd':return herd(d);
 case 'critter':case 'horse':return detail(pet(arg),d);
 case 'breed':return breeding(d);
 case 'hatchery':return hatchery(d);
 case 'hatchery-shop':return hatcheryShop(d);
 case 'wild':case 'catch':return explore(d);
 case 'hybrids':return test();
 case 'collection':case 'breed-guide':return collection(d);
 case 'training':case 'fun':return training(d);
 case 'race':case 'course':case 'results':return raceView();
 default:return renderHome(d);
 }
 }
 function eventClick(e){const b=e.target.closest('[data-critter-action]');if(!b||b.disabled)return;const a=b.dataset.critterAction,d=model(),p=pet(b.dataset.id),s=getState();
 try{
 switch(a){
 case 'motion':motion=b.dataset.mode;break;
 case 'feed':if(!p||s.treats<1)throw Error('You need a treat.');const gained=feed(d,p,Date.now(),capLevel());s.treats--;tell('Fed '+p.name+(gained?' · +'+gained+' XP':' · level cap reached'));break;
 case 'party':if(!p)return;if(d.party.includes(p.id)){d.party=d.party.filter(id=>id!==p.id);if(d.active===p.id)d.active=d.party[0]||null}else{if(d.party.length>=PARTY)throw Error('Your party is full.');d.party.push(p.id);d.active??=p.id}break;
 case 'active':d.active=p.id;break;
 case 'release':if(!p||!confirm('Set '+p.name+' free?'))return;d.pets=d.pets.filter(x=>x!==p);d.party=d.party.filter(id=>id!==p.id);if(d.active===p.id)d.active=d.party[0]||null;save();return open('herd');
 case 'breed':breedEgg(d,pet(parents[0]),pet(parents[1]),Date.now(),Math.random,capLevel());save();tell('Egg placed in the hatchery.');return open('hatchery');
 case 'egg-boost':boostEgg=b.dataset.id;return open('hatchery-shop');
 case 'buy-boost':{const k=b.dataset.item;buyHatchSupply(s,k);tell(HATCH_SUPPLIES[k].label+' added to your bag.');break}
 case 'use-boost':{const r=useHatchSupply(d,boostEgg,b.dataset.item);tell(r.ready?'Your egg is ready to hatch!':'Incubation shortened by '+formatTime(r.saved)+'.');break}
 case 'hatch':{const h=hatch(d,b.dataset.id);save();tell(h.name+' hatched!');return open('critter/'+h.id)}
 case 'wild-reroll':wildLand=null;wild=[];break;
 case 'wild-prev':case 'wild-next':{const lands=Object.keys(HABITATS),i=lands.indexOf(d.habitat),step=a==='wild-prev'?-1:1;d.habitat=lands[(i+step+lands.length)%lands.length];wildLand=null;wild=[];break}
 case 'catch':{const f=wild.find(x=>x.id===b.dataset.id);if(!f||s.treats<1)throw Error('You need a treat.');s.treats--;addPet(d,f);d.adopted=true;wild=wild.filter(x=>x!==f);tell(f.name+' joined your collection.');break}
 case 'test-parent-toggle':{const i=+b.dataset.index,t=b.dataset.trait,q=testParents[i],ts=TRAITS.filter(x=>x===t?!q.traits.includes(x):q.traits.includes(x));if(ts.length){q.traits=ts;Object.assign(q,randomCoat(ts));testChild=childOf(...testParents);flag=false;manualTest=false}break}
 case 'test-offspring-toggle':{const t=b.dataset.trait,ts=TRAITS.filter(x=>x===t?!testChild.traits.includes(x):testChild.traits.includes(x));if(ts.length){testChild={...testChild,traits:ts};flag=false;manualTest=true}break}
 case 'test-random-coat':Object.assign(testChild,randomCoat(testChild.traits));flag=false;manualTest=true;break;
 case 'test-random-parent':testParents[+b.dataset.index]=randomTestParent();testChild=childOf(...testParents);flag=false;manualTest=false;break;
 case 'test-child':testChild=childOf(...testParents);flag=false;manualTest=false;break;
 case 'random-all':testParents=[randomTestParent(),randomTestParent()];testChild=childOf(...testParents);flag=false;manualTest=false;break;
 case 'debug':debug=!debug;break;
 case 'flag':flag=true;d.flags.unshift({...testChild,stage:testStage,motion,at:Date.now()});d.flags=d.flags.slice(0,20);break;
 case 'train':{const ids=trainId==='all'?[...d.party]:[trainId||d.active].filter(Boolean);beginTraining(ids,raceFocus,autoTraining);return}
 case 'auto-cancel':{if(!race?.training)return;race.autoRepeat=false;race.nextAt=0;refreshAuto();return}
 case 'auto-resume':{if(!race?.finished||!canRepeat(race))return;race.autoRepeat=true;race.nextAt=Date.now()+repeatDelay;refreshAuto();return}
 case 'next-training':{if(race?.training)nextTraining(race);return}
 case 'race-size':if(Object.hasOwn(RACE_FORMATS,b.dataset.size)){raceSize=+b.dataset.size;syncRaceRoster(d)}break;
 case 'race-start':{syncRaceRoster(d);if(raceRoster.length!==raceSize)throw Error('Choose '+raceSize+' eligible racers.');race=makeRace(d,raceRoster,raceHabitat);return open('race')}
 default:return;
 }
 save();render();
 }catch(err){tell(err.message)}
 }
 function eventChange(e){
 const el=e.target,k=el.dataset.critterField;if(!k)return;const d=model(),v=el.value;
 if(k==='habitat'||k==='wild-habitat'){d.habitat=v;wildLand=null;wild=[]}
 else if(k==='boost-egg')boostEgg=v;
 else if(k.startsWith('parent'))parents[+k.slice(-1)]=v;
 else if(k.startsWith('test-parent-trait')){const i=+k.slice(-1),q=testParents[i],t=TRAITS.filter(x=>x===v?el.checked:q.traits.includes(x));if(t.length){q.traits=t;q.hue=traitHue(t);testChild=childOf(...testParents);flag=false;manualTest=false}}
 else if(k.startsWith('test-parent')){if(v==='mixed')return;testParents[+k.slice(-1)]=founder(v);testChild=childOf(...testParents);flag=false;manualTest=false}
 else if(k.startsWith('parentcoat')||k.startsWith('childcoat')){const parent=k.startsWith('parentcoat'),[prefix,field]=k.split('-'),q=parent?testParents[+prefix.slice(-1)]:testChild;if(q&&['marking','hue','saturation','shade'].includes(field)){q[field]=field==='marking'?v:Number(v);if(parent){testChild=childOf(...testParents);manualTest=false}else manualTest=true;flag=false;expandedCoat=prefix}}
 else if(k==='test-stage')testStage=v;
 else if(k==='trait'){const t=TRAITS.filter(x=>x===v?el.checked:testChild.traits.includes(x));if(t.length){testChild={...testChild,traits:t,hue:traitHue(t)};flag=false;manualTest=true}if(!t.includes('flier')&&motion==='fly')motion='idle'}
 else if(k==='rename'){const p=pet(el.dataset.id);if(p&&v.trim())p.name=v.trim().slice(0,30)}
 else if(k==='train-creature')trainId=v;
 else if(k==='auto-training')autoTraining=el.checked;
 else if(k.startsWith('racer-')){const i=Number(k.slice(6));if(v&&!raceRoster.includes(v)&&raceEligible(d,raceHabitat).some(p=>p.id===v))raceRoster[i]=v;syncRaceRoster(d)}
 else if(k==='race-focus')raceFocus=v;
 else if(k==='race-habitat')raceHabitat=v;
 save();render();
 }
 document.addEventListener('click',eventClick);document.addEventListener('change',eventChange);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&race?.training){race.autoRepeat=false;race.nextAt=0;}else refreshAuto();});
 return {view,mount,stop:stopForRoute,tick(){if(document.hidden)return;tickAuto();const d=model();if(advance(d,Date.now(),capLevel())){save();if(['stable','herd','critter','horse','breed','training','fun'].includes(location.hash.slice(1).split('/')[0]))render()}document.querySelectorAll('[data-critter-until]').forEach(node=>{let until=+node.dataset.critterUntil;node.textContent=until<=Date.now()?node.dataset.readyLabel:formatTime(until-Date.now())});document.querySelectorAll('[data-feed-at]').forEach(node=>{node.disabled=+node.dataset.feedAt>Date.now()||getState().treats<1});document.querySelectorAll('[data-boost-until]').forEach(node=>{if(+node.dataset.boostUntil<=Date.now())node.disabled=true});document.querySelectorAll('[data-hatch-at]').forEach(node=>{if(+node.dataset.hatchAt<=Date.now()){node.disabled=false;node.closest('.egg-slot,.boost-target')?.classList.remove('incubating')}})}};
}
