import {mountRaceSizer} from './race-layout.js?v=023043';
import {rankStatBundles} from './stat-ranking.js?v=023039';
import {newAutoRun,stopAutoRun,scoreAutoRace,repeatBlock,scheduleAutoRace,autoRaceSeconds} from './auto-race.js?v=023038';
import {fullscreenButton} from '../horse/fullscreen.js?v=023014';
import {TRAITS,TYPES,STATS,STAT_LABELS,STAGES,STAGE_LABELS,EVOLUTION_LEVELS,isMature,HABITATS,SLOTS,PARTY,HOUR,cap,founder,wildFounder,COAT_RARITIES,childOf,addPet,setPartyMember,setActiveRacer,purchaseEgg,hatch,TREAT_PACKS,treatPackPrice,buyTreatPack,HATCH_SUPPLIES,SUPPLY_LIMIT,supplyCount,buyHatchSupply,useHatchSupply,useGrowthSupply,feed,advance,stats,level as creatureLevel,keeperCap,xpCeiling,xpRoom,canTrain,canTrainSkill,skillCap,formatTime,specialtyKey,traitHue,randomCoat,MARKINGS,MARKING_LABELS,RACE_FORMATS,raceEligible,completeRace,makeTraining,completeTraining,concentration,activeTraits,skillLevel,skillProgress,skillXPProgress,skillXPRequired,xpForLevel,perfectGene,ultimate,bloodline,GENE_CAP,ANATOMY_CATALOG,BREED_ONLY,homesFor,previewOffspring,rerollPreviewLooks,rerollPreviewGenes,geneticRerollPrice,commissionLitter,buyBack,closeLitter,breedingQuote,familyCross,litterBuybackPrice,buyCustomPup,breedingTraitOdds,GEAR,gearEligible,equipGear,personalityOf,personalityLabels,recordsOf,achievements,trainingPreferences,trainingRound,setTrainingRound,saveTrainingPreferences,normalizeTrainingRoster,trainingKeyFor,hatchAll,exploreHabitat,catchEncounter,TRAIN_ALL,lowestTrainingSkill,fullness,FEED_SLOTS,nextFeedAt,BONDING_ACTIVITIES,bondingReadyAt,bondingXP,bond,RACE_TIERS,STAKES,raceStake,raceFee,racePayout,qualified,raceConfigReady,makeTierRace} from './model.js?v=023053';
import {mountScene,drawThumbnail,raceLaneLayout,normalizeRaceLayout,RACE_LAYOUTS} from './scene.js?v=023045';
import {defaultAnatomy,normalizeAnatomy} from './genetics.js?v=023045';
import {terrainAt,RELAY_TEAMS,relayFrame,racePlaybackRate} from './racing2.js?v=023045';
import {brainXP,LEVEL_XP,KEEPER_RACE_XP,KEEPER_TRAINING_XP} from './player.js?v=023050';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const coatColor=p=>'hsl('+Math.round(p.hue||0)+' '+Math.round((p.saturation??.52)*100)+'% '+Math.round(48+(p.shade||0)*90)+'%)';
const display=t=>t.map(x=>TYPES[x].label).join(' + ');
const averageRacerSkill=p=>{const skills=STATS.filter(k=>k!=='fly'||activeTraits(p).includes('flier'));return Math.round(skills.reduce((sum,k)=>sum+skillLevel(p,k),0)/skills.length);};
const back=(r='stable',title='Creatures')=>'<p><a href="#'+r+'">‹ '+title+'</a></p>';
const button=(action,label,dataset='',cls='secondary',disabled=false)=>'<button type="button" class="'+cls+'" data-critter-action="'+action+'" '+dataset+(disabled?' disabled':'')+'>'+label+'</button>';
const opts=(values,selected)=>values.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(l)+'</option>').join('');
const select=(id,label,values,selected)=>'<label>'+label+'<select data-critter-field="'+id+'">'+opts(values,selected)+'</select></label>';
const traitsOptions=TRAITS.map(t=>[t,TYPES[t].label]);
const attr=(k,v)=>'data-'+k+'="'+esc(v)+'"';
const inheritedTraits=p=>TRAITS.filter(t=>p.traits?.includes(t));
const inheritedTraitLabel=p=>{const active=activeTraits(p);return inheritedTraits(p).map(t=>TYPES[t].label+(active.includes(t)?'':' (dormant)')).join(' + ');};
const chips=(p,includeDormant=true)=>{
 const active=activeTraits(p),traits=includeDormant?inheritedTraits(p):active;
 return '<div class="trait-chips">'+traits.map(t=>{const dormant=!active.includes(t);return '<span'+(dormant?' class="trait-dormant" title="Inherited specialty; needs compatible anatomy to become active"':'')+' style="--trait:'+TYPES[t].color+'">'+TYPES[t].label+(dormant?' (dormant)':'')+'</span>';}).join('')+'</div>';
};
const traitCountLabel=p=>{const count=inheritedTraits(p).length,active=activeTraits(p).length;return '<small class="trait-count-label">'+count+' inherited '+(count===1?'trait':'traits')+(active!==count?' · '+active+' active':'')+'</small>';};
const card=(route,title,description,icon)=>'<a class="app-card" href="#'+route+'"><span class="critter-app-icon">'+icon+'</span><strong>'+title+'</strong><small>'+description+'</small></a>';
const modes=['idle','walk','run','swim','fly'];
const motionControls=(mode,p)=>'<div class="critter-modes" role="group" aria-label="Movement">'+modes.filter(m=>m!=='fly'||activeTraits(p).includes('flier')).map(m=>button('motion',cap(m),attr('mode',m)+' aria-pressed="'+(mode===m)+'"')).join('')+'</div>';
const eggArt=h=>'<div class="egg-art" style="--egg-hue:'+Math.round(h)+'"><i></i><b></b><em></em></div>';
const timer=(until,ready='Ready')=>'<span data-critter-until="'+until+'" data-ready-label="'+esc(ready)+'">'+(until<=Date.now()?ready:formatTime(until-Date.now()))+'</span>';
const SHORT_STATS={speed:'Speed',acceleration:'Accel.',jump:'Jump',climb:'Grip',fly:'Flight',swim:'Swim',endurance:'Endur.',focus:'Focus',recovery:'Recovery'};
const RACE_SKILL_ABBR={speed:'Sp',acceleration:'Ac',jump:'J',climb:'G',fly:'Fl',swim:'Sw',endurance:'En',focus:'Fo',recovery:'Re'};
const quickSkillLevels=p=>'<div class="race-quick-skills" aria-label="Skill levels">'+STATS.map(k=>{
 const lv=skillLevel(p,k),locked=k==='fly'&&!activeTraits(p).includes('flier'),label=STAT_LABELS[k]+' Lv '+lv+(locked?' · needs wings':'');
 return '<span class="'+(locked?'race-skill-locked':'')+'" title="'+esc(label)+'" aria-label="'+esc(label)+'"><b>'+lv+'</b>'+RACE_SKILL_ABBR[k]+'</span>';
}).join('')+'</div>';
const XP_ABBR={speed:'SPD',acceleration:'ACC',jump:'JMP',climb:'GRIP',fly:'FLY',swim:'SWIM',endurance:'END',focus:'FOC',recovery:'REC'};
const gainLabel=(amount,k)=>'<span title="'+esc(STAT_LABELS[k])+' XP">+'+(amount||0)+' '+(XP_ABBR[k]||k.toUpperCase())+'</span>';
const gainSummary=e=>Object.entries(e?.skills||{}).map(([k,n])=>gainLabel(n,k)).join(' · ')||'No skill XP';
const levelStats=(p,compact=false,keeperLimit=null)=>'<div class="critter-stats skill-levels">'+STATS.map(k=>{
 const lv=skillLevel(p,k),progress=skillProgress(p,k),skillXP=skillXPProgress(p,k),required=skillXPRequired(lv),limit=skillCap(p,keeperLimit??Infinity),locked=k==='fly'&&!activeTraits(p).includes('flier'),above=lv>limit,full=progress===100,capped=lv===limit&&full,xp=skillXP+' / '+required+' XP';
 const label=locked?'Flight requires functional wings':above?'Above Lv '+limit+' cap · training paused':capped?xp+(lv===100?' · Max level':' · Full skill cap; raise friendship to unlock the next level'):xp+(lv===limit?' · Fill Lv '+lv+' (skill cap)':' to next level');
 return '<div><span title="'+STAT_LABELS[k]+'">'+(compact?SHORT_STATS[k]:STAT_LABELS[k])+(perfectGene(p,k)?' <b class="perfect-star" title="Perfect inherited potential">★</b>':'')+'</span><strong>Lv '+lv+'</strong><div class="stat-track" role="progressbar" aria-label="'+STAT_LABELS[k]+' level progress" aria-valuenow="'+progress+'" aria-valuemin="0" aria-valuemax="100" title="'+label+'"><i style="width:'+progress+'%"></i></div><small>'+(compact?(locked?'Needs wings':above?'Over cap':skillXP+'/'+required+' XP'+(capped?' · Full':'')):label)+'</small></div>';
}).join('')+'</div>';

const creatureXPLabel=(p,capLevel)=>{const lv=creatureLevel(p,capLevel),xp=Math.min(p.xp,xpCeiling(capLevel)),floor=xpForLevel(lv),needed=xpForLevel(lv+1)-floor;return Math.max(0,xp-floor)+' / '+needed+' friendship XP to Lv '+(lv+1)};
const friendshipBar=(p,limit)=>{const lv=creatureLevel(p,limit),floor=xpForLevel(lv),needed=xpForLevel(lv+1)-floor,earned=Math.max(0,Math.min(needed-1,p.xp-floor)),percent=Math.floor(earned/needed*100),capped=xpRoom(p,limit)<=0;return '<div class="friendship-meter"><div><strong>♡ Friendship Lv '+lv+'</strong><small>'+earned+' / '+needed+' XP</small></div><div class="stat-track" role="progressbar" aria-label="Friendship progress" aria-valuenow="'+percent+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+percent+'%"></i></div><small>'+(capped?'Keeper cap reached':'Next friendship level unlocks more skill training')+'</small></div>';};
// The cap is genetic, not the trained skill level or a relative pool ranking.
 const perfectTone=k=>['speed','acceleration','jump'].includes(k)?'sun':['climb','fly','swim'].includes(k)?'honey':'amber';
 const perfectSummary=p=>{
  const ks=STATS.filter(k=>perfectGene(p,k));
  if(!ks.length)return '';
  const all=ks.length===STATS.length;
  const badge=all?'<span class="perfect-gene-badge perfect-gene-all" title="All '+STATS.length+' inherited potentials at the genetic maximum ('+GENE_CAP+')" aria-label="Perfect genetics, all '+STATS.length+' inherited stats at '+GENE_CAP+'">✦ Perfect Genetics</span>':ks.map(k=>'<span class="perfect-gene-badge gold-'+perfectTone(k)+'" title="'+esc(STAT_LABELS[k])+' inherited potential: '+GENE_CAP+' / '+GENE_CAP+'">★ Perfect '+esc(STAT_LABELS[k])+'</span>').join('');
  return '<span class="perfect-gene-badges" aria-label="Perfect inherited genetics">'+badge+'</span>';
 };
const ultimateBadge=p=>ultimate(p)?'<span class="ultimate-badge">♛ Ultimate Breed</span>':bloodline(p).length?'<span class="ultimate-badge">★ Perfect bloodline</span>':'';
const GENE_HELP={speed:'Top running speed',acceleration:'How quickly speed builds and momentum returns after a stumble',jump:'Jump height, control and chance of clearing a hurdle',climb:'Grip and pace on steep terrain',fly:'Flying speed; usable only with functional wings',swim:'Water speed and swimming efficiency',endurance:'Slower stamina drain and earlier restart (50–75% stamina)',focus:'Resistance to distraction and cleaner handoffs',recovery:'How fast stamina refills while walking'};
const COAT_HELP={natural:'A naturally colored coat within the usual specialty palette.',wild:'An unusual hue outside the usual specialty palette. Wild spectrum is a cosmetic rarity, not a skill or strength bonus.',opal:'A rare soft, pearly coat with pastel coloring.',midnight:'A rare very dark coat with deep blue or violet coloring.',gold:'A rare warm golden coat.'};
const geneReport=p=>'<div class="critter-stats gene-report">'+STATS.map(k=>'<div><span>'+STAT_LABELS[k]+(perfectGene(p,k)?' <b class="perfect-star" title="Perfect inherited potential">★</b>':'')+'</span><strong>'+p.potential[k]+' / '+GENE_CAP+'</strong><small>'+esc(GENE_HELP[k])+'</small><small>Trained skill Lv '+skillLevel(p,k)+'</small></div>').join('')+'</div>';

// Descriptions derive from expressed physical anatomy, not generic breed names.
const appearanceDescription=p=>{
 const a=normalizeAnatomy(p),active=activeTraits(p),latent=(p.traits||[]).filter(t=>!active.includes(t)),label=(k,v)=>ANATOMY_CATALOG[k]?.[v]||v;
 const anatomy=(k)=>esc(label(k,a[k]))+(BREED_ONLY.has(k+':'+a[k])?' <span class="body-rare-tag">Breeding-only</span>':'');
 const row=(k,v)=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>';
 const features=a.details.map(x=>esc(label('details',x))).join(' · ')||'None';
 const effects=[...(a.back==='downforce'?['Downforce wings add 4 acceleration.']:[]),...(a.back==='fins'?['Streamlined fins add 4 swimming speed.']:[]),...(a.back==='ornamental'?['Ornamental wings are decorative and do not enable flight.']:[]),...(a.details.includes('longtail')?['Long sweeping tail adds 1 Grip.']:[]),...(a.details.includes('softpaws')?['Fluffy paws add 1 Recovery.']:[])];
 return '<dl class="body-plan-grid">'+row('Coat','<span class="body-color-swatch" style="background:'+coatColor(p)+'" aria-hidden="true"></span> '+esc(COAT_RARITIES[p.coatRarity]||'Natural')+' · '+esc(MARKING_LABELS[p.marking]||'Solid'))+row('Forelegs',anatomy('arms'))+row('Hindlegs',anatomy('legs'))+row('Paws',anatomy('paws'))+row('Tail',anatomy('tail'))+row('Back',anatomy('back'))+row('Extra features',features)+row('Homeland',homesFor(p).map(k=>esc(HABITATS[k]?.label||k)).join(' · '))+'</dl>'+
 (active.length?'<div class="body-specialties">'+active.map(t=>'<div><strong>'+esc(TYPES[t].label)+'</strong><small>'+esc(TYPES[t].benefit)+' · '+esc(TYPES[t].drawback)+'</small></div>').join('')+'</div>':'<p class="detail">No functional specialty is currently expressed.</p>')+
 (latent.length?'<p class="detail">Inherited but not expressed: '+latent.map(t=>esc(TYPES[t]?.label||t)).join(' · ')+'. Compatible anatomy is needed to activate these specialties.</p>':'')+
 (effects.length?'<p class="detail">'+effects.map(esc).join(' ')+'</p>':'');
};
const liveTraits=p=>[...inheritedTraits(p).map(x=>'specialty:'+x),'coat:'+p.marking,'rarity:'+(p.coatRarity||'natural'),...Object.entries(normalizeAnatomy(p)).flatMap(([k,v])=>Array.isArray(v)?v.map(x=>k+':'+x):[k+':'+v]),...homesFor(p).map(x=>'home:'+x)];
const catalogGroups=()=>[['Specialty',TRAITS.map(t=>['specialty:'+t,TYPES[t].label])],['Coat pattern',MARKINGS.map(t=>['coat:'+t,MARKING_LABELS[t]])],['Coat rarity',Object.entries(COAT_RARITIES).map(([k,v])=>['rarity:'+k,v])],...Object.entries(ANATOMY_CATALOG).map(([k,v])=>[k[0].toUpperCase()+k.slice(1),Object.entries(v).map(([id,label])=>[k+':'+id,label])]),['Homeland',Object.entries(HABITATS).map(([k,v])=>['home:'+k,v.label])]];
const canvas=(id,cls='critter-preview',w=640,h=440)=>'<canvas id="'+id+'" class="'+cls+'" width="'+w+'" height="'+h+'" aria-label="Animated creature preview"></canvas>';
const thumb=(p,scale=1)=>'<canvas class="critter-thumb" width="320" height="220" data-thumb="'+esc(p.id)+'" data-thumb-scale="'+scale+'" aria-label="'+esc(p.previewLabel||p.name)+'"></canvas>';
const rarityBadge=p=>p.coatRarity&&p.coatRarity!=='natural'?'<span class="coat-rarity '+esc(p.coatRarity)+'" title="'+esc(COAT_HELP[p.coatRarity]||'Rare coat')+'">✧ '+esc(COAT_RARITIES[p.coatRarity])+'</span>':'';

const winBadge=(p,link=false)=>{
 const n=recordsOf(p).wins,caption=n+' race '+(n===1?'win':'wins'),content='<span aria-hidden="true">🏆</span> '+n+' '+(n===1?'win':'wins');
 return link?'<a class="win-badge" href="#wins/'+esc(p.id)+'" title="View '+esc(caption)+' and history">'+content+'</a>':'<span class="win-badge" title="'+esc(caption)+'">'+content+'</span>';
};
const panel=(s)=>'<section class="panel">'+s+'</section>';
export const ROUTES=new Set(['stable','herd','horse','breed','catch','fun','course','results','hybrids','collection','breed-guide','critter','hatchery','hatchery-shop','treat-shop','wild','training','race','gene-lab','compare','wins']);
export function createCritterUI({app,getState,save,render,open,tell,scene=mountScene}){
 const randomTestParent=()=>{const p=founder();let n=Math.random()<.65?1:1+Math.floor(Math.random()*5);const pool=[...TRAITS];p.traits=[];while(p.traits.length<n)p.traits.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);p.traits=TRAITS.filter(t=>p.traits.includes(t));p.anatomy=defaultAnatomy(p.traits);Object.assign(p,randomCoat(p.traits));return p};
 let winFilter='all',compareIds=[],herdSort='recent',herdFilter='all',stopAtCap=true,prefKey='',statsDetailScroll=0,resetRaceScroll=false,resetDetailScroll=false,manualTest=false,expandedCoat='',wildLand=null,autoTraining=true,boostEgg='',showFullStats=false,previewMode=true,previewCount=5,previews=[],previewKey='',heldIds=new Set(),filters=['',''],genePet='',selectedBuy=new Set(),pupInspect=null;
 const repeatDelay=5000,raceRoutes=new Set(['race','course','results']);
 const trackMode=()=>normalizeRaceLayout(getState().settings?.raceLayout),statsCompact=()=>trackMode()==='fit';
 let stop=[],thumbs=new Map(),motion='idle',parents=['',''],testParents=[founder('runner'),founder('flier')],testChild=null,flag=false,debug=false,testStage='adult',wild=[],race=null,raceFocus='speed',raceSize=1,raceRoster=[];
 let raceDraftKey='',raceDraftSeed=0,raceDraft=null,raceDetailTab='team',dismissedResult='';
 let raceMenu=false,betOpen=false,autoRaceStart=false,raceTier='circuit1',stake=1,statStep=false,statId='',statsRevealed=false,statRankBy='overall';
 let stateIdentity=getState();const initial=stateIdentity.critters;
 if(initial.raceSettings){raceSize=initial.raceSettings.format??1;raceRoster=initial.raceSettings.roster||[];raceTier=RACE_TIERS[initial.raceSettings.tier]?initial.raceSettings.tier:'circuit1';raceDraftKey=initial.raceSettings.draftKey||'';raceDraftSeed=initial.raceSettings.draftSeed||0;}
 race=initial.raceSession||null;stopAutoRun(race,'Auto racing paused after reload');
 if(initial.breedingPreview){const bp=initial.breedingPreview;parents=bp.parents||parents;previewCount=[1,5,10].includes(bp.count)?bp.count:5;previews=bp.previews;heldIds=new Set((Array.isArray(bp.heldIds)?bp.heldIds:[]).filter(id=>previews.some(p=>p.id===id)));previewKey=bp.key||'';previewMode=!!bp.enabled;pupInspect=bp.pupInspect||null;statStep=!!bp.statStep;statId=bp.statId||'';statsRevealed=!!bp.statsRevealed;}
 const demo=TRAITS.map((t,i)=>({...founder(t,()=>.5),id:'demo-'+t,name:['Pip','Clover','Moss','Wren','River'][i],marking:'plain'}));
 const model=()=>getState().critters;
 const capLevel=()=>keeperCap(getState()),level=p=>creatureLevel(p,capLevel());
 const creatureChoice=p=>[p.id,p.name+' · '+(display(activeTraits(p))||'No active specialty')+' · '+STAGE_LABELS[p.stage]+' · Friendship Lv '+level(p)];
 const brief=p=>'<strong>'+esc(p.name)+'</strong>'+(pet(p.id)?winBadge(p):'')+rarityBadge(p)+ultimateBadge(p)+chips(p)+perfectSummary(p)+(p.raceQualifications?.length?'<small>Qualified: '+p.raceQualifications.map(n=>'Championship '+n).join(', ')+'</small>':'')+(p.championshipTitles?.length?'<small>🏆 Champion '+p.championshipTitles.join(', ')+'</small>':'')+'<small>'+STAGE_LABELS[p.stage]+' · Friendship Lv '+level(p)+'</small>';
 const pet=id=>model().pets.find(p=>p.id===id);
 const active=()=>pet(model().active)||model().pets[0];
 function track(p,scale=1){thumbs.set(p.id,p);return thumb(p,scale)}
 function renderHome(d){
 const pets=d.party.map(pet).filter(Boolean),hab=HABITATS[d.habitat],readyEggs=d.eggs.filter(e=>e.readyAt<=Date.now()).length;
 return '<div class="critter-heading"><div><h1>Creature sanctuary</h1><p class="detail">Party '+pets.length+' / '+PARTY+' · <a href="#collection">'+d.discovered.length+' / 31 combinations discovered</a></p></div><a href="#herd" class="button secondary small">'+d.pets.length+' creatures</a></div>'+
 '<a href="#wild" class="button primary explore-first">Explore & catch creatures</a>'+
 '<section class="sanctuary"><div class="scene-head"><div><strong>'+hab.label+'</strong><small>'+hab.domain+(pets.length?' · '+pets.length+' in your party':' · Wild creature preview')+'</small></div>'+select('habitat','Habitat',Object.entries(HABITATS).map(([k,v])=>[k,v.label]),d.habitat)+'</div>'+canvas('habitat','critter-habitat',800,360)+'<p class="scene-foot">'+(pets.length?'Your creatures explore on their own.':'Explore a habitat and offer treats to catch your first creatures.')+'</p></section>'+
 '<div class="app-grid critter-apps">'+card('herd','My creatures','Party & storage','✦')+card('treat-shop','Treat shop','Buy treats with coins','◆')+card('hatchery','Hatchery',readyEggs?readyEggs+' ready to hatch!':d.eggs.length+' / 12 eggs · '+d.pets.filter(p=>p.stage==='baby').length+' babies','◉')+card('breed','Breeding','Combine specialties','♡')+card('training','Training, races & bonding','Skills, racing & friendship','↗')+card('hybrids','Hybrids','Test all combinations','✧')+card('gene-lab','Genetics lab','Inspect hidden inherited potential','⌬')+'</div>';
 }
 function herd(d){const list=d.pets.filter(p=>herdFilter==='all'||herdFilter==='adult'&&isMature(p)||herdFilter==='baby'&&p.stage==='baby'||inheritedTraits(p).includes(herdFilter));const sorter=herdSort==='name'?(a,b)=>a.name.localeCompare(b.name):herdSort==='level'?(a,b)=>level(b)-level(a):herdSort==='wins'?(a,b)=>recordsOf(b).wins-recordsOf(a).wins:herdSort==='potential'?(a,b)=>STATS.reduce((n,k)=>n+(b.potential[k]||0)-(a.potential[k]||0),0):null;if(sorter)list.sort(sorter);return back()+'<h1>My creatures</h1><p class="detail">Party '+d.party.length+' / '+PARTY+' · '+d.pets.length+' total</p><a class="button primary" href="#compare">Compare creatures</a>'+panel('<div class="herd-filters">'+select('herd-sort','Sort',[['recent','Acquisition order'],['name','Name'],['level','Highest level'],['wins','Most race wins'],['potential','Inherited potential']],herdSort)+select('herd-filter','Filter',[['all','All creatures'],['adult','Mature'],['baby','Babies'],...traitsOptions],herdFilter)+'</div>')+['Party','Storage','Nursery'].map((label,i)=>'<h2>'+label+'</h2><div class="creature-grid">'+(list.filter(p=>i===2?!isMature(p):isMature(p)&&(i===1?!d.party.includes(p.id):d.party.includes(p.id))).map(p=>'<a class="creature-card" href="#critter/'+esc(p.id)+'">'+track(p)+brief(p)+(d.active===p.id?'<small>Active racer</small>':'')+'</a>').join('')||'<p class="detail">No creatures here yet.</p>')+'</div>').join('')+(!d.pets.length?'<a class="button" href="#wild">Explore & catch creatures</a>':'')}
 function compareView(d){
   compareIds=compareIds.filter(id=>d.pets.some(p=>p.id===id)).slice(0,4);
   if(compareIds.length<2)for(const p of [pet(d.active),...d.pets].filter(Boolean))if(!compareIds.includes(p.id)&&compareIds.length<2)compareIds.push(p.id);
   const chosen=compareIds.map(pet).filter(Boolean),options=[['','Choose a creature'],...d.pets.map(creatureChoice)];
   if(!chosen.length)return back('herd','My creatures')+'<h1>Compare creatures</h1><p>No creatures to compare yet.</p>';
   const row=(label,fn,numeric=false)=>{const values=chosen.map(fn),max=numeric?Math.max(...values):null;return '<tr><th scope="row">'+esc(label)+'</th>'+values.map(v=>'<td'+(numeric&&v===max&&values.some(x=>x!==max)?' class="compare-best"':'')+'>'+esc(v)+'</td>').join('')+'</tr>';};
   const header='<thead><tr><th>Stat</th>'+chosen.map(p=>'<th><a href="#critter/'+esc(p.id)+'">'+esc(p.name)+'</a></th>').join('')+'</tr></thead>';
   return back('herd','My creatures')+'<h1>Compare creatures</h1>'+panel('<div class="compare-picker">'+Array.from({length:Math.min(4,Math.max(2,chosen.length+1))},(_,i)=>select('compare-'+i,'Creature '+(i+1),options,compareIds[i]||'')).join('')+'</div><div class="compare-sprites">'+chosen.map(p=>'<div>'+track(p,1.7)+'<strong>'+esc(p.name)+'</strong>'+winBadge(p,true)+chips(p)+perfectSummary(p)+'</div>').join('')+'</div>')+panel('<h2>Training & personality</h2><div class="compare-scroll"><table class="compare-table">'+header+'<tbody>'+row('Friendship level',p=>level(p),true)+row('Age',p=>STAGE_LABELS[p.stage])+row('Active specialties',p=>display(activeTraits(p)))+row('Inherited traits',p=>inheritedTraitLabel(p))+STATS.map(k=>row(STAT_LABELS[k],p=>skillLevel(p,k),true)).join('')+row('Temperament',p=>personalityLabels(p)[0])+row('Confidence',p=>personalityLabels(p)[1])+row('Trainability',p=>personalityLabels(p)[2])+row('Race wins',p=>recordsOf(p).wins,true)+row('Gear',p=>GEAR[p.gear]?.name||'None')+'</tbody></table></div><details class="compare-genetics"><summary>Genetics lab · Compare inherited potential</summary><div class="compare-scroll"><table class="compare-table">'+header+'<tbody>'+STATS.map(k=>row(STAT_LABELS[k],p=>p.potential[k],true)).join('')+row('Temperament',p=>personalityOf(p).temperament,true)+row('Confidence',p=>personalityOf(p).confidence,true)+row('Trainability',p=>personalityOf(p).trainability,true)+'</tbody></table></div><small class="detail">Green cells mark the strongest value among selected creatures. Genetics are independent of trained levels.</small></details>');
 }
 function performanceDetails(p){
   const r=recordsOf(p),awards=achievements(p),owned=p.gearOwned||[],wallet=getState().coins;
   return panel('<h2>Personality</h2><div class="profile-personality">'+['temperament','confidence','trainability'].map((k,i)=>'<div><strong>'+esc(personalityLabels(p)[i])+' · '+personalityOf(p)[k]+' / 100</strong><small>'+['Temperament: helps maintain concentration around other racers.','Confidence: influences clearing obstacles and clean handoffs.','Trainability: affects skill XP earned through practice.'][i]+'</small></div>').join('')+'</div><p class="detail">Personality is inherited with variation, independently of trained skill levels.</p>')+
   panel('<h2>Equipment</h2><p class="detail">One item equipped at a time. Purchased gear is reusable on this creature.</p>'+(p.gear?button('gear-equip','Unequip '+GEAR[p.gear].name,attr('id',p.id)+' '+attr('gear','none'),'secondary small'):'')+'<div class="gear-grid">'+Object.entries(GEAR).filter(([k])=>gearEligible(p,k)).map(([k,g])=>'<div><strong>'+g.name+'</strong><small>+'+g.bonus+' '+STAT_LABELS[g.stat]+'</small>'+button('gear-equip',p.gear===k?'Equipped':owned.includes(k)?'Equip':'Buy · '+g.price+' coins',attr('id',p.id)+' '+attr('gear',k),'secondary small',p.gear===k||!owned.includes(k)&&wallet<g.price)+'</div>').join('')+'</div>')+
   panel('<h2>Records & ribbons</h2><a class="button secondary" href="#wins/'+esc(p.id)+'">View win profile</a><p class="detail">'+r.races+' races · '+r.wins+' wins · '+r.rounds+' training rounds · '+r.jumps+' jumps cleared · '+r.stumbles+' stumbles</p><div class="achievement-list">'+(awards.length?awards.map(a=>'<span>✦ '+esc(a)+'</span>').join(''):'<small>Compete or train to earn your first ribbon.</small>')+'</div>'+(Object.keys(r.best).length?'<details><summary>Personal bests</summary>'+Object.entries(r.best).sort((a,b)=>a[1]-b[1]).map(([k,v])=>'<p class="detail">'+esc(HABITATS[k.split(':')[0]]?.label||k.split(':')[0])+' · '+esc(k.split(':')[2]||'Race')+' · '+Math.round(Number(k.split(':')[1]))+' distance · '+raceTime(v)+'</p>').join('')+'</details>':''));
 }
 function winProfile(p,d){
 if(!p)return herd(d);
 const r=recordsOf(p),tot=r.wins,classified=Object.values(r.winCounts.format).reduce((a,b)=>a+b,0),earlier=Math.max(0,tot-classified);
 const countCards=(entries,counts,all=false)=>'<div class="win-count-grid">'+entries.filter(([k])=>all||counts[k]>0).map(([k,label])=>'<div><strong>'+esc(label)+'</strong><span>'+ (counts[k]||0)+'</span></div>').join('')+'</div>';
 const recent=[...r.winHistory].reverse().filter(w=>winFilter==='all'||(winFilter==='championship'?w.tier?.startsWith('championship')||w.heat>0:String(w.size)===winFilter));
 const date=w=>w.at?new Date(w.at).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'';
 return back('critter/'+esc(p.id),esc(p.name))+'<h1>Win profile</h1>'+panel('<div class="win-profile-head">'+track(p,1.25)+'<div><h2>'+esc(p.name)+'</h2><div class="win-total"><span aria-hidden="true">🏆</span> '+tot+' '+(tot===1?'win':'wins')+'</div>'+chips(p)+'<p class="detail">'+r.races+' races entered · '+r.championships+' championship titles</p></div></div>')+
 panel('<h2>Badge case</h2><h3>Race format</h3>'+countCards([['1','Solo'],['2','Duo relay'],['3','Trio relay']],r.winCounts.format,true)+(earlier?'<p class="detail">'+earlier+' earlier '+(earlier===1?'win':'wins')+' recorded before detailed win profiles. Included in the total.</p>':'')+'<h3>Course type</h3>'+countCards(Object.entries(COURSE_TYPES),r.winCounts.course,true)+'<h3>Starting terrain of winning leg</h3>'+(Object.keys(r.winCounts.terrain).length?countCards(Object.entries(HABITATS).map(([k,h])=>[k,h.label]),r.winCounts.terrain):'<p class="detail">Win a race to earn a terrain badge.</p>')+'<p class="detail">One win per first-place race, including each winning relay teammate. Championship titles are also recorded separately.</p>')+
 panel('<h2>Recent victories</h2>'+select('win-filter','Show',[['all','All victories'],['1','Solo'],['2','Duo relay'],['3','Trio relay'],['championship','Championship races']],winFilter)+(classified>r.winHistory.length?'<p class="detail">Most recent '+r.winHistory.length+' wins shown; lifetime counts are preserved above.</p>':'')+(recent.length?'<div class="win-history">'+recent.map(w=>'<article><div><strong>🏆 '+esc(raceTitle(w.size))+'</strong><small>'+esc(date(w))+'</small></div><p>'+esc(COURSE_TYPES[w.kind])+' · '+esc(HABITATS[w.habitat].label)+' · Lv '+w.level+(w.tier?.startsWith('championship')?' · '+RACE_TIERS[w.tier]?.label:w.heat?' · Earlier championship race':'')+'</p><small>'+(w.size>1?'Leg '+w.leg+' · '+raceTime(w.time)+' · Team '+raceTime(w.teamTime):raceTime(w.time))+'</small></article>').join('')+'</div>':'<p class="detail">'+(tot?'No detailed wins match this view yet.':'Win your first race to start collecting badges!')+'</p>'));
 }
 function bondingPanel(p){
 const capped=!xpRoom(p,capLevel()),growing=p.stage==='baby'&&p.stageEnd>Date.now(),blocked=capped&&!growing;
 return '<h3>Bonding activities</h3><p class="detail">'+(growing?'Help your baby grow while earning friendship XP. Each activity has its own cooldown.':'Spend time together to earn friendship XP without skill XP. Each activity has its own cooldown.')+'</p><div class="bonding-grid">'+Object.entries(BONDING_ACTIVITIES).map(([k,a])=>{const ready=bondingReadyAt(p,k),xp=Math.min(xpRoom(p,capLevel()),bondingXP(p,k,capLevel()));return '<div><strong>'+esc(a.label)+'</strong><small>'+esc(a.description)+'</small><small>+'+xp+' friendship XP'+(growing?' · −'+a.growth/60000+' min growth':'')+'</small>'+button('bond','Bond',attr('id',p.id)+' '+attr('activity',k)+' data-bond-at="'+ready+'" data-bond-cap="'+(blocked?'1':'0')+'"','secondary small',blocked||ready>Date.now())+'<small>'+timer(ready,'Ready')+'</small></div>';}).join('')+'</div>'+(capped?'<p class="cap-note">'+(growing?'Friendship XP is capped, but bonding still helps your baby grow.':'Raise your keeper level to unlock more friendship XP.')+'</p>':'');
 }
 function growthBoosts(p,d){
 const s=getState(),remaining=p.stageEnd-Date.now();
 if(p.stage!=='baby'||remaining<=0)return '';
 return panel('<h2>Grow faster</h2><p class="detail">Adult in '+timer(p.stageEnd)+' · '+s.treats+' treats · '+s.coins+' coins</p><p class="detail">Use your hatchery supplies to shorten growth, even when your baby is full.</p><div class="hatch-supply-list">'+Object.entries(HATCH_SUPPLIES).map(([key,item])=>{
 const owned=supplyCount(d,key),dataset=attr('item',key);
 return '<div class="hatch-supply-heading"><span aria-hidden="true" class="hatch-supply-icon '+key+'">'+item.symbol+'</span><div><strong>'+item.label+'</strong><p class="detail">−'+item.hours+' '+(item.hours===1?'hour':'hours')+'</p></div><small class="supply-count">'+owned+' owned</small></div><div class="hatch-supply-actions">'+button('buy-boost','Buy · '+item.price+' '+item.currency,dataset,'secondary',s[item.currency]<item.price||owned>=SUPPLY_LIMIT)+button('use-growth-boost','Use boost',dataset+' '+attr('id',p.id)+' data-boost-until="'+p.stageEnd+'"','primary',!owned)+'</div>';
 }).join('')+'</div>');
 }
 function detail(p,d){
 if(!p)return herd(d);
 const full=fullness(p)>=FEED_SLOTS;
 return back('herd','My creatures')+'<h1>'+esc(p.name)+'</h1>'+panel(canvas('detail')+winBadge(p,true)+rarityBadge(p)+ultimateBadge(p)+chips(p)+perfectSummary(p)+'<p class="detail">'+STAGE_LABELS[p.stage]+'</p>'+panel('<h3>Championship eligibility</h3>'+[1,2,3].map(n=>'<p class="detail">Championship '+n+' · '+(qualified(p,'championship'+n)?'Qualified':'Win Circuit '+n)+(p.championshipTitles?.includes(String(n))?' · Champion':'')+'</p>').join(''))+friendshipBar(p,capLevel())+ (xpRoom(p,capLevel())===0?'<p class="cap-note">Keeper level '+capLevel()+' cap reached. '+(p.xp>xpCeiling(capLevel())?'Previously earned XP is reserved until your keeper level rises. ':'')+'Earn keeper XP in your Brain garden to unlock higher levels.</p>':'')+(p.stage==='baby'?'<p>Becomes adult in '+timer(p.stageEnd)+'</p>':p.stage==='ascended'?'<p class="detail">Final evolution unlocked at level '+EVOLUTION_LEVELS.ascended+'</p>':'<p class="detail">Next evolution · Level '+(p.stage==='adult'?EVOLUTION_LEVELS.evolved:EVOLUTION_LEVELS.ascended)+'</p>')+motionControls(motion,p)+levelStats(p,false,capLevel()))+panel('<h2>Appearance &amp; body plan</h2>'+appearanceDescription(p))+growthBoosts(p,d)+panel('<h2>Care</h2>'+ '<div class="fullness-meter"><strong>Fullness</strong><small data-fullness="'+esc(p.id)+'">'+fullness(p)+' / '+FEED_SLOTS+' snacks</small><div class="stat-track"><i data-fullness-fill="'+esc(p.id)+'" style="width:'+(fullness(p)/FEED_SLOTS*100)+'%"></i></div></div>'+button('feed','Feed a treat',attr('id',p.id)+' data-feed-at="'+nextFeedAt(p)+'"','primary',full||getState().treats<1)+(getState().treats<1?'<a class="button secondary" href="#treat-shop">Buy treats</a>':'')+'<p class="detail">'+(full?'Full · next snack in '+timer(nextFeedAt(p)):'One snack digests every 30 minutes · '+(p.stage==='baby'?'Reduces baby timer by one hour · ':'')+'+'+Math.min(5,xpRoom(p,capLevel()))+' friendship XP')+'</p>'+bondingPanel(p)+'<label>Name<input data-critter-field="rename" data-id="'+esc(p.id)+'" maxlength="30" value="'+esc(p.name)+'"></label>'+(isMature(p)?button('party',d.party.includes(p.id)?'Move to storage':'Move to party',attr('id',p.id))+(d.party.includes(p.id)?button('active','Set active racer',attr('id',p.id),'secondary',d.active===p.id):''):'<p class="detail">Nursery · Can join your racing party once grown.</p>')+(d.pets.length>2?button('release','Set free',attr('id',p.id),'secondary danger'):'')+ '<p><a href="#gene-lab/'+esc(p.id)+'">Inspect inherited potential at the Genetics lab</a></p><p class="detail">Homelands: '+homesFor(p).map(k=>HABITATS[k]?.label||k).join(', ')+'</p>' )+performanceDetails(p);
 }
 function hatchery(d){
 const now=Date.now(),stock=Object.keys(HATCH_SUPPLIES).reduce((n,k)=>n+supplyCount(d,k),0),readyCount=d.eggs.filter(e=>e.readyAt<=now).length,babies=d.pets.filter(p=>p.stage==='baby'&&p.stageEnd>now).sort((a,b)=>a.stageEnd-b.stageEnd);
 return back()+'<h1>Hatchery</h1><p class="detail">'+d.eggs.length+' of 12 slots · Eggs incubate for 12 real-life hours.</p>'+
 '<a class="hatch-shop-link" href="#hatchery-shop"><span><strong>Hatchery shop</strong><small>'+stock+' boosts in your bag</small></span><span class="hatch-shop-arrow" aria-hidden="true">›</span></a>'+
 button('hatch-all','Hatch all ready eggs ('+readyCount+')','id="hatch-all"','primary race-start',!readyCount)+'<div class="egg-grid">'+Array.from({length:SLOTS},(_,i)=>{const e=d.eggs[i],ready=e&&e.readyAt<=now;
 return '<div class="egg-slot'+(e?' occupied':'')+(e&&!ready?' incubating':'')+'">'+(e?eggArt(e.child.hue)+'<strong>Egg '+(i+1)+'</strong><small>'+timer(e.readyAt,'Ready to hatch')+'</small>'+
 button('hatch','Hatch',attr('id',e.id)+' data-hatch-at="'+e.readyAt+'"','secondary small',!ready)+
 (!ready?button('egg-boost','Speed up',attr('id',e.id)+' data-boost-until="'+e.readyAt+'"','small'): ''):
 '<div class="egg-empty">+</div><span class="detail">Empty slot</span>')+'</div>'}).join('')+'</div><a class="button" href="#breed">Breed creatures</a>'+panel('<h2>Nursery · '+babies.length+' growing</h2>'+(babies.length?'<div class="hatch-supply-list">'+babies.map(p=>'<a class="hatch-shop-link" href="#critter/'+esc(p.id)+'">'+track(p,1)+'<span><strong>'+esc(p.name)+'</strong><small>Adult in '+timer(p.stageEnd,'Grown up')+' · '+'Nursery'+'</small></span><span class="hatch-shop-arrow" aria-hidden="true">›</span></a>').join('')+'</div>':'<p class="detail">Your hatched babies appear here while they grow.</p>'));
 }
 function treatShop(){
 const s=getState();
 return back()+'<h1>Treat shop</h1>'+panel('<div class="treat-shop-wallet"><div><small>Coins available</small><strong>'+s.coins+'</strong></div><div><small>Treats owned</small><strong>'+s.treats+'</strong></div></div><p class="detail">Earn coins from tasks, brain games and races, then buy treats for feeding and befriending creatures.</p><div class="treat-pack-grid">'+TREAT_PACKS.map(n=>{const price=treatPackPrice(n),free=n-price;return '<div class="treat-pack"><strong>'+n+' '+(n===1?'treat':'treats')+'</strong>'+button('buy-treat-pack',price+' '+(price===1?'coin':'coins')+(free?'<small style="display:block">'+free+' free</small>':''),attr('quantity',n)+' style="margin-top:auto" aria-label="Buy '+n+' '+(n===1?'treat':'treats')+' for '+price+' '+(price===1?'coin':'coins')+(free?' · '+free+' free':'')+'"','primary',s.coins<price)+'</div>';}).join('')+'</div>'+(s.coins<treatPackPrice(1)?'<p class="detail">Earn a coin to purchase your first pack.</p>':'')+'<div class="treat-shop-links"><a href="#tasks" class="button secondary">Tasks</a><a href="#rewards" class="button secondary">Brain games</a><a href="#training" class="button secondary">Races</a></div>');
 }
 function hatcheryShop(d){
 const now=Date.now(),s=getState();
 if(!d.eggs.some(e=>e.id===boostEgg))boostEgg=d.eggs.find(e=>e.readyAt>now)?.id||d.eggs[0]?.id||'';
 const selected=d.eggs.find(e=>e.id===boostEgg),ready=selected&&selected.readyAt<=now;
 return back('hatchery','Hatchery')+'<h1>Hatchery shop</h1><p class="detail">Buy single-use boosts with your treats or coins. Save them for any egg or baby; normal incubation still works for free.</p>'+
 panel((d.eggs.length?select('boost-egg','Choose an egg',d.eggs.map((e,i)=>[e.id,'Egg '+(i+1)+(e.readyAt<=now?' · Ready':'')]),boostEgg):'<p class="detail">No eggs yet. You can still stock up.</p>')+
 (selected?'<div class="boost-target'+(!ready?' incubating':'')+'">'+eggArt(selected.child.hue)+'<div><strong>Egg '+(d.eggs.indexOf(selected)+1)+'</strong><p>'+timer(selected.readyAt,'Ready to hatch')+'</p></div>'+button('hatch','Hatch',attr('id',selected.id)+' data-hatch-at="'+selected.readyAt+'"','secondary small',!ready)+'</div>':'')+
 '<p class="detail boost-wallet">'+s.treats+' treats · '+s.coins+' coins · <a href="#treat-shop">Buy treats</a></p>')+
 '<div class="hatch-supply-list">'+Object.entries(HATCH_SUPPLIES).map(([key,item])=>{
 const owned=supplyCount(d,key),canUse=selected&&!ready&&owned>0,dataset=attr('item',key);
 return panel('<div class="hatch-supply-heading"><span aria-hidden="true" class="hatch-supply-icon '+key+'">'+item.symbol+'</span><div><h2>'+item.label+'</h2><p>−'+item.hours+' '+(item.hours===1?'hour':'hours')+' incubation</p></div><small class="supply-count">'+owned+' owned</small></div>'+
 '<p class="detail">'+item.description+'</p><div class="hatch-supply-actions">'+button('buy-boost','Buy · '+item.price+' '+item.currency,dataset,'secondary',s[item.currency]<item.price||owned>=SUPPLY_LIMIT)+
 button('use-boost','Use boost',dataset+' data-boost-until="'+(selected?.readyAt||0)+'"','primary',!canUse)+'</div>');
 }).join('')+'</div><p class="detail">Boosts stack and never reduce time below zero. If less time remains than the boost provides, the egg becomes ready immediately.</p>';
 }
 function tagKey(){
 const specialtyHelp={runner:'Speed and acceleration.',jumper:'Jump power and obstacle clearance.',climber:'Grip and steep terrain.',flier:'Functional wings permit flight.',swimmer:'Water movement and swimming.'};
 return '<section class="gene-tag-key"><h3>Tag key</h3><h4>Specialties</h4>'+TRAITS.map(t=>'<div><span class="trait-chips"><span style="--trait:'+TYPES[t].color+'">'+TYPES[t].label+'</span></span><small>'+specialtyHelp[t]+'</small></div>').join('')+'<h4>Coat rarity</h4>'+Object.entries(COAT_RARITIES).map(([k,v])=>'<div>'+(k==='natural'?'<span class="coat-rarity">Natural</span>':'<span class="coat-rarity '+k+'">✧ '+v+'</span>')+'<small>'+COAT_HELP[k]+'</small></div>').join('')+'<h4>Records</h4><div><span class="win-badge">🏆 3 wins</span><small>Lifetime first-place races. Open the creature’s win profile to see the badge case and victory history.</small></div><h4>Genetics &amp; growth</h4><div><span class="perfect-gene-badge gold-sun">★ Perfect Speed</span><small>A gold badge for an inherited stat at the genetic maximum ('+GENE_CAP+').</small></div><div><span class="perfect-gene-badge perfect-gene-all">✦ Perfect Genetics</span><small>All '+STATS.length+' inherited stats are perfect. One badge replaces the individual gold gene badges.</small></div><div><span class="ultimate-badge">★ Perfect bloodline</span><small>Proven, perfect inherited line.</small></div><div><span class="ultimate-badge">♛ Ultimate Breed</span><small>Perfect inherited values and all five functional specialties from proven bloodlines.</small></div><div><strong>Baby · Adult · Evolution I · Evolution II</strong><small>Life stages; adults race, evolutions unlock at Lv 50 and Lv 100.</small></div><div><strong>Lv</strong><small>Creature or trained skill level; not the genetic score.</small></div></section>';
 }
 function genetics(d,arg){
 const p=pet(arg)||pet(genePet)||d.pets[0];if(!p)return back()+'<h1>Genetics lab</h1><p>No creatures to inspect.</p>';
 genePet=p.id;return back()+'<h1>Genetics lab</h1>'+panel(select('gene-pet','Creature',d.pets.map(creatureChoice),p.id)+track(p,1.5)+brief(p)+'<h3>Coat &amp; rarity</h3><p><strong>'+esc(COAT_RARITIES[p.coatRarity]||'Natural')+'</strong> · '+esc(MARKING_LABELS[p.marking]||'Solid')+'</p><p class="detail">'+esc(COAT_HELP[p.coatRarity]||COAT_HELP.natural)+' Coat and markings may be inherited with variation; color alone does not determine performance.</p><h3>Inherited potential</h3><p class="detail">These fixed genetic scores (20–'+GENE_CAP+') influence the creature’s underlying performance. A higher number is generally better. A star means the current genetic maximum, not a trained skill level. Training adds performance separately, and a trained skill can reach the creature’s friendship level, up to Lv 100. The capped skill can fill its entire XP bar without starting the next level. A friendship Lv 1 creature can train skills through a full Lv 1.</p>'+geneReport(p)+'<h3>Personality</h3><p class="detail">Three inherited traits range from 0 to 100, and can vary slightly in offspring. Higher temperament improves concentration; higher confidence reduces the likelihood of stumbling; higher trainability increases skill XP by up to 15%.</p><div class="critter-stats">'+Object.entries(personalityOf(p)).map(([k,v])=>'<div><span>'+esc(cap(k))+'</span><strong>'+v+' / 100</strong></div>').join('')+'</div><p class="detail">Current personality: '+esc(personalityLabels(p).join(' · '))+'</p><p><a href="#compare">Compare inherited potential between creatures</a></p><h3>Expressed anatomy</h3><p class="detail">Ornamental wings, bobtails and plume tails are cosmetic. Long sweeping tails add just 1 Grip; fluffy paws add just 1 Recovery. Ornamental wings cannot fly.</p><p>'+Object.entries(normalizeAnatomy(p)).map(([k,v])=>Array.isArray(v)?v.map(x=>ANATOMY_CATALOG[k][x]).join(', '):ANATOMY_CATALOG[k][v]).filter(Boolean).map(esc).join(' · ')+'</p><p class="detail">Homelands: '+homesFor(p).map(k=>HABITATS[k].label).join(', ')+'</p><p class="detail">Inherited specialties: '+display(p.traits)+'</p><h3>Family</h3><p>'+((p.parents||[]).map(x=>esc(pet(x)?.name||'Past ancestor')).join(' + ')||'Wild founder')+'</p><p class="detail">A star marks the current genetic cap. Training levels are independent. Perfect pure breeds establish bloodlines; only perfect offspring of two proven lines can continue a combined line. Any two distinct mature family members may breed. Close-relative crosses narrow normal inherited stat variation, rather than automatically raising stats.</p>'+tagKey());
 }
 function persistPreview(){model().breedingPreview={parents:[...parents],count:previewCount,previews,enabled:previewMode,key:previewKey,heldIds:[...heldIds],selectStats:true,pupInspect,statStep,statId,statsRevealed};save();}
 function previewRoll(a,b){
  if(!a||!b||a.id===b.id)return;
  const samePair=previews.some(p=>p.parents?.length===2&&p.parents.includes(a.id)&&p.parents.includes(b.id));
  pupInspect=null;statStep=false;statId='';if(!samePair)statsRevealed=false;statRankBy='overall';
  const donors=previews.length>previewCount?[...previews.filter(p=>heldIds.has(p.id)),...previews.filter(p=>!heldIds.has(p.id))]:previews;
  previews=rerollPreviewLooks(a,b,previewCount,donors).map((p,i)=>({...p,previewLabel:'Possible '+(i+1),stage:'adult'}));
  heldIds=new Set([...heldIds].filter(id=>previews.some(p=>p.id===id)));
  previewKey=a.id+':'+b.id+':'+previewCount;persistPreview();
 }
 function inspectedPup(d){if(!pupInspect)return null;return (pupInspect.source==='preview'?(previewMode?previews:[]):d.breeder?.children||[]).find(p=>p.id===pupInspect.id)||null;}
 function closePup(){const opened=pupInspect;pupInspect=null;statStep=false;statId='';persistPreview();render();if(opened){const trigger=[...document.querySelectorAll('[data-critter-action="inspect-pup"]')].find(b=>b.dataset.id===opened.id&&b.dataset.source===opened.source);trigger?.focus?.({preventScroll:true});}}
 function rankedStatPicker(p){
  const ranked=rankStatBundles(previews,STATS,statRankBy),field=statRankBy==='overall'?'Overall potential':STAT_LABELS[statRankBy];
  const personKeys=['temperament','confidence','trainability'],personMax=Object.fromEntries(personKeys.map(k=>[k,Math.max(...previews.map(q=>personalityOf(q)[k]))])),personMin=Object.fromEntries(personKeys.map(k=>[k,Math.min(...previews.map(q=>personalityOf(q)[k]))]));
  return '<div class="stat-ranking-controls">'+select('stat-rank-by','Rank by',[['overall','Best overall (total)'],...STATS.map(k=>[k,STAT_LABELS[k]])],statRankBy)+'<small><span class="lottery-gold-star">★</span> Perfect potential (100) · <span class="lottery-best-star">★</span> Best in this pool. Total includes all nine genes, not personality.</small></div><div class="stat-pool ranked-stat-pool">'+ranked.map(r=>{
   const q=r.p;
   const title='<span class="stat-rank-header"><span class="stat-rank-badge'+(r.rank===1?' rank-first':'')+'">'+(r.rank===null?'—':'#'+r.rank)+'</span><span class="stat-rank-title"><strong>Bundle '+(r.index+1)+'</strong><small>'+esc(field)+' · '+(r.score??'Unknown')+'</small></span><span class="stat-rank-total"><strong>'+(r.total??'—')+'</strong><small> / '+(GENE_CAP*STATS.length)+'</small></span></span>';
   const stats='<span class="stat-rank-grid">'+STATS.map(k=>{
    const perfect=perfectGene(q,k),best=r.best.includes(k),tag=perfect?'Perfect potential':best?'Best in pool':'';
    return '<span class="stat-rank-gene'+(perfect?' lottery-gene-perfect':best?' lottery-gene-best':'')+'" title="'+esc(STAT_LABELS[k])+(tag?' · '+tag:'')+'"><small>'+esc(SHORT_STATS[k]||STAT_LABELS[k])+'</small><b>'+(r.values[k]??'—')+(tag?' <span class="'+(perfect?'lottery-gold-star':'lottery-best-star')+'" aria-label="'+tag+'">★</span>':'')+'</b></span>';
   }).join('')+'</span>';
   const personality='<span class="lottery-personality">'+personKeys.map((k,i)=>{
    const v=personalityOf(q)[k],perfect=v===100,best=personMax[k]>personMin[k]&&v===personMax[k],tag=perfect?'Perfect personality':best?'Best in pool':'';
    return '<span class="lottery-personality-tag'+(perfect?' lottery-gene-perfect':best?' lottery-gene-best':'')+'" title="'+esc(cap(k))+' · '+v+' / 100'+(tag?' · '+tag:'')+'">'+esc(personalityLabels(q)[i])+' <b>'+v+(tag?' <span class="'+(perfect?'lottery-gold-star':'lottery-best-star')+'" aria-label="'+tag+'">★</span>':'')+'</b></span>';
   }).join('')+'</span>';
   const held=heldIds.has(q.id);
   return '<div class="lottery-bundle'+(held?' lottery-bundle-held':'')+'">'+button('choose-stat',title+perfectSummary(q)+stats+personality,attr('id',q.id)+' aria-pressed="'+(statId===q.id)+'"','stat-bundle ranked-stat-bundle')+'<div class="lottery-holdbar">'+button('hold-genetics',held?'Held · release':'Hold',attr('id',q.id)+' aria-pressed="'+held+'" aria-label="'+(held?'Release held':'Hold')+' genetic bundle '+(r.index+1)+'"','secondary small lottery-hold')+'</div></div>';
  }).join('')+'</div>';
 }
 function pupWindow(d,quote){
 const p=inspectedPup(d);if(!p){pupInspect=null;return '';}
 const isPreview=pupInspect.source==='preview',stage=pupInspect.stage,price=isPreview?quote.single:litterBuybackPrice(d.breeder),wallet=getState().coins;
 const title=p.previewLabel||p.name,full=d.eggs.length>=SLOTS;
 const stageButtons=['baby','adult'].map((st)=>button('inspect-stage',st==='baby'?'Pup':'Adult',attr('stage',st)+' aria-pressed="'+(stage===st)+'"','secondary small')).join('');
 const moves=button('inspect-motion',pupInspect.mode==='walk'?'Stand':'Walk','','secondary small');
 const heldCount=previews.filter(q=>heldIds.has(q.id)).length,unheld=previewCount-heldCount,rerollCost=geneticRerollPrice(previewCount,heldCount);
 const order=isPreview?(statStep?
  '<h3>Genetics lottery</h3><p class="detail">Appearance locked · '+previewCount+' genetic '+(previewCount===1?'option':'options')+'</p><div class="lottery-reroll">'+button('reroll-genetics',unheld?'Reroll '+unheld+' · '+rerollCost+' coins':'All bundles held','','secondary',!unheld||wallet<rerollCost)+'<small>'+heldCount+' held · Wallet: '+wallet+' coins</small></div>'+rankedStatPicker(p)+button('buy-custom','Buy pup · '+price+' coins',attr('id',p.id),'primary pup-buy',!statId||wallet<price||full)+button('stats-back','Back to appearance','','secondary small'):
  '<p class="detail">Lock this appearance, then choose a genetic bundle. The first lottery is free.</p>'+button('lock-look','Lock appearance · Free',attr('id',p.id),'primary pup-buy'))+'<small class="pup-funds">'+(full?'Hatchery is full.':wallet<price?'You need '+(price-wallet)+' more coins to buy this pup.':wallet+' coins · '+d.eggs.length+' / '+SLOTS+' hatchery slots used.')+'</small>':button('inspect-select',selectedBuy.has(p.id)?'Remove from selection':price?'Select for buyback · '+price+' coins':'Select for hatchery',attr('id',p.id),'primary pup-buy');
 return '<dialog id="pup-inspector" class="pup-inspector" aria-labelledby="pup-inspector-title"><div class="pup-inspector-header"><div><small>'+(isPreview?'Free offspring preview':'Breeder offspring')+'</small><h2 id="pup-inspector-title">'+esc(title)+'</h2></div>'+button('close-pup','×','aria-label="Close pup preview"','pup-close')+'</div>'+canvas('pup-inspector-canvas','critter-preview pup-inspector-art',640,400)+'<div class="pup-stage-controls" role="group" aria-label="Preview growth and movement">'+stageButtons+moves+'</div>'+rarityBadge(p)+(!isPreview?ultimateBadge(p)+perfectSummary(p):'')+traitCountLabel(p)+chips(p)+'<details class="pup-body-plan"><summary>Appearance &amp; body plan</summary>'+appearanceDescription(p)+'</details>'+order+'</dialog>';
 }
 function breeding(d){
 const adults=d.pets.filter(isMature),groups=catalogGroups(),all=groups.flatMap(([k,items])=>items.map(([v,l])=>[v,k+' · '+l]));
 const owned=v=>d.pets.filter(p=>liveTraits(p).includes(v)).length;
 const eligible=v=>adults.filter(p=>!v||liveTraits(p).includes(v));
 for(let i=0;i<2;i++){const list=eligible(filters[i]).filter(p=>p.id!==parents[1-i]);if(!list.some(p=>p.id===parents[i]))parents[i]=list[0]?.id||'';}
 const a=pet(parents[0]),b=pet(parents[1]),valid=a&&b&&a.id!==b.id,relation=familyCross(a,b);
 if(previewMode&&valid&&(previewKey!==a.id+':'+b.id+':'+previewCount||previews.length!==previewCount))previewRoll(a,b);
 const catalog='<details class="trait-catalog"><summary>Complete trait catalog</summary>'+groups.map(([group,items])=>'<h3>'+group+'</h3><div class="catalog-grid">'+items.map(([v,l])=>'<div class="'+(owned(v)?'':'missing-trait')+'"><strong>'+esc(l)+'</strong><small>'+owned(v)+' in gene pool · '+eligible(v).length+' mature'+(BREED_ONLY.has(v)?' · Breeding only':'')+'</small></div>').join('')+'</div>').join('')+'</details>';
 const filterOptions=i=>[['','Any trait'],...all.flatMap(([v,l])=>{const n=eligible(v).filter(x=>x.id!==parents[1-i]).length;return n||filters[i]===v?[[v,l+' ('+n+')']]:[];})];
 const picker='<div class="founder-grid">'+[a,b].map((p,i)=>'<div>'+select('breeding-filter'+i,'Find parent '+(i+1)+' by trait',filterOptions(i),filters[i])+select('parent'+i,'Parent '+(i+1),[['','Choose a creature'],...eligible(filters[i]).filter(x=>x.id!==parents[1-i]).map(x=>[x.id,x.name+' · '+inheritedTraitLabel(x)])],parents[i])+(p?track(p)+chips(p)+ultimateBadge(p)+perfectSummary(p):'<small>No matching mature creature.</small>')+'</div>').join('')+'</div>';
 const quote=breedingQuote(a,b,previewCount),buybackPrice=litterBuybackPrice(d.breeder);
 // Persisted litters retain their original quote even if players change parent selection.
 const nursery=(id,pets)=>{const source=id==='preview-nursery'?'preview':'litter';return (pets.length?canvas(id,'critter-habitat nursery-canvas',800,300)+'<div class="creature-grid nursery-grid">'+pets.map(p=>{const displayPet={...p,name:p.previewLabel||p.name,stage:'adult'};return '<div class="creature-card">'+button('inspect-pup',track(displayPet,1.25)+'<span class="nursery-inspect-label">View pup</span>',attr('id',p.id)+' '+attr('source',source)+' aria-haspopup="dialog" aria-label="View '+esc(displayPet.name)+'"','nursery-inspect')+(source==='preview'?'<strong>'+esc(displayPet.name)+'</strong>'+rarityBadge(displayPet)+traitCountLabel(displayPet)+chips(displayPet):brief(displayPet))+(source==='litter'?'<label class="buyback-choice"><input type="checkbox" data-critter-field="buyback" value="'+esc(p.id)+'"'+(selectedBuy.has(p.id)?' checked':'')+'> '+(buybackPrice?'Buy back · '+buybackPrice+' coins':'Send to hatchery (paid)')+'</label>':'')+'</div>';}).join('')+'</div>':'<p class="detail">All preview pups have been purchased. Regenerate to see more possibilities.</p>');};
 const count=select('preview-count','Offspring',[[ '1','1'],['5','5'],['10','10']],String(previewCount));
 const odds=valid?breedingTraitOdds(a.traits,b.traits,previewCount):null,percent=n=>Number((n*100).toFixed(1))+'%';
 const oddsText=odds?'<div class="breeding-odds"><strong>'+odds.base+' inherited '+(odds.base===1?'trait':'traits')+' per pup'+(odds.perPup?' · '+percent(odds.perPup)+' chance of '+odds.extra:'')+'</strong><small>'+(odds.perPup?percent(odds.batchChance)+' chance of at least one '+odds.extra+'-trait pup in '+previewCount+' '+(previewCount===1?'option':'options')+' (before rare mutations).':'No extra distinct parental trait available. Rare mutations may still occur.')+'</small></div>':'';
 const preview=previewMode&&valid?panel('<div class="breed-mode"><h2>Appearance lottery</h2>'+button('preview-roll','Reroll looks · Free','','secondary small')+'</div><p class="detail">Every pup costs '+quote.single+' coins. Reroll looks for free, then pick its genetic bundle.</p>'+oddsText+'<p class="detail">Dormant traits are inherited but need compatible anatomy.</p>'+nursery('preview-nursery',previews)):'';
 const totalBuy=selectedBuy.size*buybackPrice,wallet=getState().coins;
 const service=d.breeder?panel('<h2>Breeder’s nursery</h2><p class="detail">'+(buybackPrice?'Select actual offspring to buy back. They enter the hatchery as eggs.':'Your pups are already paid for. Select which to send to the hatchery.')+'</p>'+nursery('breeder-nursery',d.breeder.children)+button('buyback',buybackPrice?'Buy selected · '+totalBuy+' coins':'Send selected to hatchery','','primary',!selectedBuy.size||wallet<totalBuy||d.eggs.length+selectedBuy.size>SLOTS)+button('close-litter','Finish & release remaining offspring','','secondary')):panel('<h2>Breeder service</h2><p class="detail">Breed random pups for 100 coins each, paid upfront. No buyback fee for new litters.</p>'+button('commission','Breed '+previewCount+' pups · '+quote.commission+' coins','','primary',!valid||wallet<quote.commission)+button('breed','Breed one random egg · '+quote.single+' coins','','secondary',!valid||d.eggs.length>=SLOTS||wallet<quote.single));
 return back()+'<h1>Breeding</h1>'+panel(picker+count+'<label class="preview-toggle"><input type="checkbox" data-critter-field="preview-mode"'+(previewMode?' checked':'')+'> Appearance & genetics lottery</label>'+(!valid?'<p class="detail">Choose two different mature creatures.</p>':relation?'<p class="detail"><strong>'+esc(relation)+' · Line breeding</strong> — a narrower inherited stat range helps stabilize a chosen bloodline. Rare mutations can still occur.</p>':'<p class="detail">Any two distinct mature creatures may breed, including relatives.</p>'))+preview+service+panel(catalog)+pupWindow(d,quote);
 }
 function explore(d){
 const lands=Object.keys(HABITATS),n=lands.indexOf(d.habitat),h=HABITATS[d.habitat],s=getState();
 if(d.exploration.habitat!==d.habitat){exploreHabitat(s,d.habitat);save();}
 wildLand=d.habitat;wild=d.exploration.encounters;
 const visits=d.exploration.visits[d.habitat]||0,caught=d.exploration.catches[d.habitat]||0;
 return back()+'<h1>Explore</h1>'+panel('<div class="land-header"><strong>'+h.label+'</strong><small>'+h.domain+' · '+(n+1)+' / '+lands.length+' habitats</small></div>'+canvas('wild','critter-habitat',800,360)+'<div class="land-navigation">'+button('wild-prev','‹ Previous land')+button('wild-next','Next land ›')+'</div><p class="detail">'+visits+' visits · '+caught+' creatures befriended'+(d.exploration.deep?' · Deep search':'')+'</p>'+button('wild-reroll','Visit again','','secondary race-start')+button('wild-deep','Deep search · 2 treats','','primary race-start',visits<3||s.treats<2)+(s.treats<2?'<a class="button secondary" href="#treat-shop">Buy treats</a>':'')+(visits<3?'<small class="detail">Explore three times to unlock deeper trails.</small>':'<small class="detail">Deeper trails reveal three creatures with extra chances for rare coats.</small>'))+
 '<div class="creature-grid">'+(wild.length?wild.map(p=>'<div class="creature-card">'+track(p,1.4)+brief(p)+button('catch','Offer 1 treat',attr('id',p.id),'secondary small',s.treats<1)+'</div>').join(''):'<p class="detail">The wild creatures have gone home with you. Visit again or explore another habitat.</p>')+'</div>'+panel('<h2>Habitat journal</h2><p class="detail">'+lands.filter(k=>d.exploration.visits[k]>0).length+' / '+lands.length+' discovered</p><div class="habitat-journal">'+lands.map(k=>'<div><strong>'+esc(HABITATS[k].label)+'</strong><small>'+(d.exploration.visits[k]||0)+' visits · '+(d.exploration.catches[k]||0)+' caught</small></div>').join('')+'</div>');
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
 function collection(d){return back('utilities','Utilities')+'<h1>Collection</h1><p class="detail">'+d.discovered.length+' / 31 specialty combinations discovered</p><div class="creature-grid">'+Array.from({length:31},(_,n)=>{const ts=TRAITS.filter((_,i)=>(n+1)&(1<<i)),found=d.discovered.includes(specialtyKey(ts)),p={...demo[0],id:'collection-'+(n+1),traits:ts,anatomy:defaultAnatomy(ts),hue:traitHue(ts)};return '<div class="creature-card '+(found?'':'undiscovered')+'">'+(found?track(p):'<div class="unknown-creature">?</div>')+chips(p)+'<small>'+(found?'Discovered':'Not discovered')+'</small></div>'}).join('')+'</div>'+panel('<h2>Founder specialties</h2>'+TRAITS.map(t=>'<p><strong>'+TYPES[t].label+'</strong> · '+TYPES[t].part+'<br>'+TYPES[t].benefit+' / '+TYPES[t].drawback+'</p>').join(''))}
 function syncRaceRoster(d){
 const eligible=raceEligible(d,'meadow'),valid=new Set(eligible.map(p=>p.id));
 raceRoster=[...new Set(raceRoster.filter(id=>valid.has(id)))].slice(0,raceSize==='all'?PARTY:raceSize);
 if(raceSize==='all')raceRoster=eligible.map(p=>p.id);
 return eligible;
 }
 const slotColors=['#ce5b65','#467fd2','#229878'];
 function persistRace(){model().raceSession=race;save();}
 const preferredPlayback=()=>[1,2].includes(model().raceSettings?.playback)?model().raceSettings.playback:race?.playback===2?2:1;
 function rememberRace(){model().raceSettings={format:raceSize,roster:[...raceRoster],tier:raceTier,draftKey:raceDraftKey,draftSeed:raceDraftSeed,playback:preferredPlayback()};save();}
 const ordinal=n=>['','1st','2nd','3rd'][n]||String(n);
 const batchFactor=i=>i===0?1:.5;
 function seededRng(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
 function draftRace(d,ids,format,tier){
 const key=ids.join(':')+'|'+format+'|'+tier;
 if(raceDraftKey!==key){raceDraftKey=key;raceDraftSeed=Math.floor(Math.random()*2**31);raceDraft=null;rememberRace();}
 if(!raceDraft)raceDraft=makeTierRace(d,format==='all'?[ids[0]]:ids,tier,capLevel(),1,1,seededRng(raceDraftSeed));
 return raceDraft;
 }
 function clearDraft(){raceDraftKey='';raceDraft=null;raceDraftSeed=0;}
 function racePopup(d,eligible){
 if(!raceMenu)return '';
 const ids=raceRoster,all=raceSize==='all',ready=raceConfigReady(d,ids,raceSize,raceTier),factor=all?(ids.length?1+(ids.length-1)*.5:0):1;
 const draft=ready?draftRace(d,ids,raceSize,raceTier):null;
 const config=RACE_TIERS[raceTier],fee=raceFee(raceTier,stake,Math.max(0,factor)),canPay=getState().coins>=fee;
 const cards=eligible.map(q=>{const slot=ids.indexOf(q.id),selected=slot>=0,color=all?'#229878':slotColors[slot]||'#aaa',qual=qualified(q,raceTier);return button('race-pick',track(q)+'<strong>'+esc(q.name)+'</strong><small>Lv '+level(q)+'</small>'+chips(q,false)+(raceTier.startsWith('championship')?'<small>'+(qual?'Qualified':'Not qualified')+'</small>':'')+(selected?'<span class="race-slot-number">'+(all?'✓':slot+1)+'</span>':''),attr('id',q.id)+' aria-pressed="'+selected+'" style="--slot-color:'+color+'"','race-pick'+(selected?' selected':''),all);}).join('');
 return '<dialog id="race-menu" class="race-menu" aria-labelledby="race-menu-title"><div class="breed-mode"><h2 id="race-menu-title">New race</h2>'+button('race-menu-close','×','aria-label="Close race menu"','secondary small')+'</div><div class="race-formats">'+[[1,'Single'],[2,'Duo relay'],[3,'Trio relay'],['all','Race all']].map(([n,label])=>button('race-size',label,attr('size',n)+' aria-pressed="'+(raceSize===n)+'"','secondary')).join('')+'</div><h3>Race tier</h3><div class="race-tiers">'+Object.entries(RACE_TIERS).map(([key,t])=>{const locked=key.startsWith('championship')&&!(all?ids.length&&ids.every(id=>qualified(pet(id),key)):ids.some(id=>qualified(pet(id),key)));return button('race-tier',esc(t.label)+(locked?' 🔒':'')+'<small>'+ (locked?'Win Circuit '+key.slice(-1):esc(t.rival.label)+' · '+(t.fee?t.fee+' coins':'Free'))+'</small>',attr('tier',key)+' aria-pressed="'+(raceTier===key)+'"','secondary race-tier');}).join('')+'</div><p class="detail">'+esc(config.rival.description)+' · skill cap 100</p><h3>'+(all?'Active adult party':'Select racers · '+ids.length+' / '+raceSize)+'</h3><div class="creature-grid race-picks">'+(cards||'<p>No adult creatures in your party.</p>')+'</div><p class="detail">'+(all?'Each adult races separately at their own level; additional entries and rewards are half price.':'Random course · '+(raceSize>1?'Selection order is relay order.':'Three competitors.'))+'</p>'+(draft?'<details><summary>'+(all?'First race rivals':'Rival preview')+'</summary><div class="creature-grid race-picks">'+draft.entries.filter(e=>e.team!=='you').map(e=>'<div class="creature-card">'+track(e.p)+'<strong>'+esc(e.p.name)+'</strong><small>Friendship Lv '+e.level+' · Avg skill Lv '+averageRacerSkill(e.p)+'</small>'+chips(e.p)+'</div>').join('')+'</div></details>':'')+'<div class="race-stakes"><strong>Stake</strong>'+button('toggle-bet',stake>1?'Bet '+stake+'×':'Bet','','secondary small',!config.fee)+'</div>'+(betOpen&&config.fee?'<div class="race-formats">'+STAKES.map(n=>button('set-stake',n+'×',attr('stake',n)+' aria-pressed="'+(stake===n)+'"','secondary small')).join('')+'</div>':'')+(raceTier.startsWith('championship')?'<p class="detail">One championship race · twice the normal course length.</p>':'')+'<p class="detail">Payout: 1st '+racePayout(raceTier,1,stake,Math.max(0,factor))+' · 2nd '+racePayout(raceTier,2,stake,Math.max(0,factor))+' · 3rd 0 coins'+(all?' (if all finish in that place)':'')+'</p><p class="detail">'+(!ready?'Choose eligible racers. Championships require a corresponding Circuit win.':!canPay?'Not enough coins.':'All placements earn XP.')+'</p>'+'<div class="race-menu-footer"><div class="race-wallet" aria-label="Race wallet"><strong>Wallet: '+getState().coins+' coins</strong><span'+(!canPay?' class="race-wallet-short"':'')+'><strong>Entry: '+fee+' coins</strong></span></div>'+button('auto-race-start-toggle','<span class="auto-switch" aria-hidden="true"></span> Auto race after finish','aria-pressed="'+autoRaceStart+'"','secondary auto-race-toggle race-menu-auto')+button('race-start','Start race','','primary race-start',!ready||!canPay)+'</div></dialog>';
 }
 function beginCompetitive(ids,format,tier,mult,autoRun=null){
 const d=model(),s=getState();
 if(race&&!race.finished)throw Error('Resume or cancel your current race first.');
 if(d.raceBatch&&!d.raceBatch.finished)throw Error('Finish or cancel the current party race first.');
 if(!raceConfigReady(d,ids,format,tier))throw Error('Choose eligible racers and unlock the corresponding championship.');
 mult=raceStake(tier,mult);const all=format==='all',total=raceFee(tier,mult,all?1+(ids.length-1)*.5:1);
 if(s.coins<total)throw Error('Not enough coins.');
 const first=all?[ids[0]]:ids,key=ids.join(':')+'|'+format+'|'+tier;
 const rng=raceDraftKey===key?seededRng(raceDraftSeed):Math.random;
 const playback=preferredPlayback();race=makeTierRace(d,first,tier,capLevel(),mult,1,rng,raceFee(tier,mult));race.playback=playback;
 s.coins-=total;d.raceLedger.fees+=total;clearDraft();
 race.config={roster:[...ids],format,tier};if(autoRun){race.autoRun={...autoRun,nextAt:0};}else raceDetailTab='team';
 d.raceBatch=all?{id:race.id,roster:[...ids],tier,stake:mult,index:0,results:[],finished:false,paid:total}:null;
 raceMenu=false;betOpen=false;autoRaceStart=false;stake=1;rememberRace();persistRace();open('race');
 }
 function recordBatch(){
 const d=model(),b=d.raceBatch;
 if(!b||b.finished||!race?.finished||race.training)return;
 b.scored??=[];if(!b.scored.includes(race.id)){b.scored.push(race.id);b.xp=(b.xp||0)+race.entries.filter(e=>e.team==='you').reduce((n,e)=>n+(e.earned?.xp||0),0);}
 if(b.results.some(r=>r.index===b.index))return;
 b.results.push({index:b.index,id:b.roster[b.index],placement:race.championshipFinalPlacement||race.placement,payout:race.reward.coins});
 b.finished=b.results.length===b.roster.length;
 }
 function nextBatch(){
 const d=model(),b=d.raceBatch;if(!b||b.finished||!race?.finished||b.results.length!==b.index+1)throw Error('No next party race.');
 const i=b.index+1,ids=[b.roster[i]],factor=batchFactor(i),fee=raceFee(b.tier,b.stake,factor),config=race.config,autoRun=race.autoRun;
 if(!raceConfigReady(d,ids,1,b.tier))throw Error('The next creature is unavailable.');
 const playback=preferredPlayback();race=makeTierRace(d,ids,b.tier,capLevel(),b.stake,factor,Math.random,fee);race.playback=playback;
 b.index=i;race.config=config;if(autoRun)race.autoRun={...autoRun,nextAt:0};persistRace();open('race');
 }
 function cancelCompetitive(){
 const d=model(),b=d.raceBatch,session=race;
 if(!session)return;
 if(!confirm('Cancel '+(session.training?'training':'the remaining race')+'?'))return;
 let refund=0;
 if(!session.training){
  if(!session.finished&&!session.started&&(session.elapsed||0)<3000)refund=session.entryFee||0;
  if(b&&!b.finished)for(let i=b.index+1;i<b.roster.length;i++)refund+=raceFee(b.tier,b.stake,batchFactor(i));
 }
 getState().coins+=refund;d.raceLedger.refunds+=refund;d.raceBatch=null;race=null;persistRace();tell(refund?'Cancelled · '+refund+' coins refunded':'Cancelled');open('training');
 }
 const raceTime=ms=>(ms/1000).toFixed(2)+' s';
 const raceTitle=size=>size===1?'Single race':RACE_FORMATS[size]+' relay';
 const teamName=t=>t==='you'?'Your team':t==='rival'?'Rival team 1':'Rival team 2';
 
 const validPractice=session=>!!session?.training&&session.entries.every(e=>model().party.includes(e.p.id)&&pet(e.p.id));
 function canPracticeAgain(session){
 return validPractice(session)&&session.entries.some(e=>canTrain(pet(e.p.id),capLevel()));
 }
 function canRepeat(session){
 return validPractice(session)&&session.entries.some(e=>session.trainingMode===TRAIN_ALL||session.stopAtCap===false?canTrain(pet(e.p.id),capLevel()):canTrainSkill(pet(e.p.id),session.skill,capLevel()));
 }
 function trainingCapLabel(q,k){
 if(k==='fly'&&!activeTraits(q).includes('flier'))return 'Flight requires functional wings';
 const skillReady=canTrainSkill(q,k,capLevel()),xpReady=xpRoom(q,capLevel())>0;
 if(skillReady)return xpReady?'':'Friendship XP capped · skill XP only';
 const above=skillLevel(q,k)>skillCap(q,capLevel());
 return (above?'Over skill cap':'Skill cap reached')+(xpReady?' · other skills and friendship XP possible':' · other skills may earn XP');
 }
 function beginTraining(ids,skill,repeat,round=1,playback=preferredPlayback(),key=trainingKeyFor(model(),selectedTrainingRoster(model()))){
 if(race&&!race.finished&&!race.training)throw Error('Finish or cancel the current race first.');if(model().raceBatch&&!model().raceBatch.finished)throw Error('Finish the party race first.');
 const next=makeTraining(model(),ids,skill,capLevel(),round);next.trainingKey=key;setTrainingRound(model(),key,next.round);save();next.stopAtCap=stopAtCap;next.autoRepeat=!!repeat&&canRepeat(next);next.nextAt=0;next.playback=playback;race=next;persistRace();open('race');
 }
 function nextTraining(session,automatic=false){
 if(race!==session||!session.finished||!(automatic?canRepeat(session):canPracticeAgain(session)))return false;
 stopAtCap=session.stopAtCap!==false;beginTraining(session.entries.map(e=>e.p.id),session.trainingMode||session.skill,session.autoRepeat,session.round+1,session.playback,session.trainingKey);return true;
 }
 function autoPending(session){
 return !!(session.training&&session.finished&&session.autoRepeat&&session.nextAt&&canRepeat(session));
 }
 function autoText(session){
 if(!canRepeat(session))return canPracticeAgain(session)?'Skill cap reached · auto off':'All selected skills and friendship XP capped';
 if(!session.autoRepeat)return 'Auto-training off';
 if(autoPending(session))return 'Next round in '+autoCountdown(session)+'s';
 return 'Auto-training on';
 }
 function autoCountdown(session){
 return Math.max(0,Math.ceil((session.nextAt-Date.now())/1000));
 }
 function autoOverlay(session){
 return '<div class="race-intermission" id="race-intermission"'+(autoPending(session)?'':' hidden')+'><div class="race-intermission-card"><span>Next round in <b id="auto-countdown" role="timer" aria-label="Seconds until next round">'+autoCountdown(session)+'</b>s</span>'+button('auto-cancel','Cancel auto-training','id="auto-cancel"','secondary small')+'</div></div>';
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
 if(session.finished&&session.autoRepeat&&session.nextAt&&Date.now()>=session.nextAt){nextTraining(session,true);return;}
 refreshAuto();
 }
 function selectedTrainingRoster(d){
 const seed=Array.isArray(d.trainingRoster)?d.trainingRoster:race?.training?race.entries.map(e=>e.p.id):[d.active||d.party[0]];
 return d.trainingRoster=normalizeTrainingRoster(d,seed);
 }
 function trainingSlots(d,party){
 const ids=selectedTrainingRoster(d),count=Math.min(PARTY,party.length,ids.length+1);
 return '<h3>Training order · '+ids.length+' / '+PARTY+'</h3><div class="training-slots">'+Array.from({length:count},(_,i)=>{
  const id=ids[i]||'',choices=[['',id?'Remove creature':'Choose creature'],...party.filter(q=>q.id===id||!ids.includes(q.id)).map(q=>[q.id,q.name+' · Lv '+level(q)])];
  return '<div class="training-slot">'+select('training-slot-'+i,'Slot '+(i+1),choices,id)+(id?'<div class="training-slot-order">'+button('training-move-up','↑',attr('slot',i)+' aria-label="Move slot '+(i+1)+' up"','secondary small',i===0)+button('training-move-down','↓',attr('slot',i)+' aria-label="Move slot '+(i+1)+' down"','secondary small',i===ids.length-1)+'</div>':'')+'</div>';
 }).join('')+'</div>';
 }
 function selectTrainingSlot(d,i,value){
 const ids=[...selectedTrainingRoster(d)];
 if(!Number.isInteger(i)||i<0||i>ids.length||i>=PARTY)return;
 if(!value){if(i<ids.length)ids.splice(i,1);}
 else if(d.party.includes(value)&&isMature(pet(value))&&!ids.includes(value)){ids[i]=value;}
 d.trainingRoster=normalizeTrainingRoster(d,ids);prefKey='';loadPrefs(d);
 }
 function moveTrainingSlot(d,i,delta){
 const ids=[...selectedTrainingRoster(d)],j=i+delta;
 if(!Number.isInteger(i)||i<0||j<0||i>=ids.length||j>=ids.length)return;
 [ids[i],ids[j]]=[ids[j],ids[i]];d.trainingRoster=ids;loadPrefs(d);
 }
 function loadPrefs(d){
   const key=trainingKeyFor(d,selectedTrainingRoster(d));if(prefKey!==key){const prefs=trainingPreferences(d,key);raceFocus=prefs.skill;autoTraining=prefs.auto;stopAtCap=prefs.stopAtCap;prefKey=key;}
 }
 function rememberPrefs(d){saveTrainingPreferences(d,trainingKeyFor(d,selectedTrainingRoster(d)),{skill:raceFocus,auto:autoTraining,stopAtCap});}
 function training(d){
 const eligible=syncRaceRoster(d),party=d.party.map(pet).filter(isMature);
 const ids=selectedTrainingRoster(d),trainingPets=ids.map(pet).filter(isMature),p=trainingPets[0],key=trainingKeyFor(d,ids);
 loadPrefs(d);
 const group=trainingPets.length>1,focusOptions=[TRAIN_ALL,...STATS.filter(k=>k!=='fly'||trainingPets.every(q=>activeTraits(q).includes('flier')))];
 if(!focusOptions.includes(raceFocus)){raceFocus='speed';rememberPrefs(d);}
 const smart=raceFocus===TRAIN_ALL,selectedSkill=smart?(lowestTrainingSkill(trainingPets,capLevel())||'speed'):raceFocus;
 const trainReady=trainingPets.some(q=>canTrain(q,capLevel())),skillReady=smart?!!lowestTrainingSkill(trainingPets,capLevel()):trainingPets.some(q=>canTrainSkill(q,raceFocus,capLevel()));
 const pending=race&&(!race.finished||d.raceBatch&&!d.raceBatch.finished);
 return back()+'<h1>Training, races & bonding</h1>'+
 panel('<h2>Racing</h2>'+button(pending?'race-resume':'race-menu-open',pending?'Resume race':'Race','','primary race-start')+(pending?button('race-cancel','Cancel current race','','secondary small'):'')+'<details><summary>Racing history</summary>'+'<p class="detail">Lifetime net: '+(d.raceLedger.payouts+d.raceLedger.refunds-d.raceLedger.fees)+' coins</p>'+d.raceHistory.slice(-12).reverse().map(h=>'<p class="detail">'+esc(RACE_TIERS[h.tier]?.label||h.tier)+' · '+ordinal(h.placement)+' · '+(h.payout-h.fee>=0?'+':'')+(h.payout-h.fee)+' coins net</p>').join('')+'</details>')+racePopup(d,eligible)+
 panel('<h2>Training</h2><div class="keeper-cap"><strong>Keeper level '+capLevel()+'</strong><small>Friendship level limit '+capLevel()+' · <a href="#tasks">Grow your Brain garden</a></small><small>'+brainXP(getState().player)%LEVEL_XP+' / '+LEVEL_XP+' XP to next keeper level</small></div>'+(!party.length?'Catch mature creatures first.<br><a href="#wild">Explore habitats</a>':trainingSlots(d,party))+(!p?(party.length?'<p class="detail">Choose a creature to start training.</p>':''):
 '<div class="training-round-setting"><strong>Training round '+trainingRound(d,key)+'</strong>'+button('reset-training-round','Reset to round 1','','secondary small',trainingRound(d,key)===1)+'</div><p class="detail">Changing skills keeps your round number. Reset if you want a shorter course.</p>'+
 select('race-focus','Training focus',focusOptions.map(t=>[t,t===TRAIN_ALL?'Train All · Lowest average':STAT_LABELS[t]+(trainingPets.some(q=>canTrainSkill(q,t,capLevel()))?'':' · capped')]),raceFocus)+(smart?'<p class="detail">Automatically changes focus each round. Next: '+(skillReady?STAT_LABELS[selectedSkill]:'Friendship XP to unlock skills')+'. Uses the lowest average trainable skill, including partial XP; flight considers only winged pets.</p>':raceFocus==='climb'?'<p class="detail">Strong winds ground every flier on climbing terrain. All creatures must cross the rocks and use grip.</p>':'')+
 (group?'<p class="detail">Everyone practices together at a slower pace. Rewards are granted when the last creature finishes.</p><div class="training-party">'+trainingPets.map(q=>'<div class="training-member">'+track(q)+'<div><strong>'+esc(q.name)+'</strong><small>Lv '+level(q)+' · '+STAT_LABELS[selectedSkill]+' Lv '+skillLevel(q,selectedSkill)+'</small><small>'+Math.round(concentration(q,trainingPets.length)*100)+'% concentration</small>'+(trainingCapLabel(q,selectedSkill)?'<small class="cap-note">'+trainingCapLabel(q,selectedSkill)+'</small>':'')+'</div></div>').join('')+'</div>':track(p)+chips(p,false)+friendshipBar(p,capLevel())+levelStats(p,false,capLevel()))+
 '<p class="detail">Focus helps creatures stay concentrated when others are nearby. Each completed round grants +'+KEEPER_TRAINING_XP+' keeper XP. Skills can train to the same level as friendship, up to Lv 100. You can fill the capped level completely but cannot advance past it.</p>'+
 '<label class="training-auto-setting"><input type="checkbox" data-critter-field="auto-training"'+(autoTraining?' checked':'')+'> Automatically repeat after 5 seconds</label><label class="training-auto-setting"><input type="checkbox" data-critter-field="stop-at-cap"'+(stopAtCap?' checked':'')+'> Stop automatically when the chosen skill fills its capped level (Train All switches instead)</label>'+
 (!trainReady?'<p class="cap-note">All trainable skills and friendship XP are capped. Level up your keeper.</p>':!skillReady&&!smart?'<p class="cap-note">Selected skill capped. Other skills and friendship XP may still earn progress; turn off Stop at cap to continue automatically.</p>':'')+
 button('train',smart?'Start Train All':skillReady?'Start '+(group?trainingPets.length+'-creature':'individual')+' training':'Practice for friendship XP','','primary race-start',!trainReady)))+(p?panel('<h2>Bonding</h2><p class="detail">Raise friendship through care and activities, not just races.</p>'+ (group?'<div class="training-party">'+trainingPets.map(q=>'<a class="button secondary" href="#critter/'+esc(q.id)+'">'+esc(q.name)+' · Friendship Lv '+level(q)+'</a>').join('')+'</div>':bondingPanel(p))):'');
 }
 function nextRacePrice(session){
 const b=model().raceBatch,c=session.config;
 if(session.training)return {label:'Next training',fee:0,prepaid:false,valid:true};
 if(b&&!b.finished&&b.index+1<b.roster.length){
  return {label:'Next entry',fee:raceFee(b.tier,b.stake,batchFactor(b.index+1)),prepaid:true,valid:raceConfigReady(model(),[b.roster[b.index+1]],1,b.tier)};
 }
 if(!c||!RACE_TIERS[c.tier])return {label:'Next entry',fee:null,prepaid:false,valid:true};
 const all=c.format==='all',fee=raceFee(c.tier,1,all?1+(c.roster.length-1)*.5:1);
 return {label:all?'Next party entry':'Next entry',fee,prepaid:false,valid:raceConfigReady(model(),c.roster,c.format,c.tier)};
 }
 function autoRaceStatus(session){
 const a=session.autoRun;
 if(!a?.enabled)return a?.stopReason||'Auto racing off';
 if(!session.finished)return 'Auto racing on';
 return 'Next race in '+autoRaceSeconds(session)+'s · '+(nextRacePrice(session).prepaid?'prepaid':(nextRacePrice(session).fee??0)+' coins');
 }
 function autoRaceToggle(session){
 return button('auto-race-toggle','<span class="auto-switch" aria-hidden="true"></span> Auto race','aria-pressed="'+!!session.autoRun?.enabled+'" id="auto-race-toggle"','secondary small auto-race-toggle',!session.config);
 }
 function raceSessionPanel(session){
 const a=session.autoRun||{races:0,wins:0,seconds:0,thirds:0,coins:0,fees:0,xp:0,keeperXP:0},net=a.coins-a.fees;
 return '<section class="auto-session-card"><div class="auto-session-stats"><div><strong>'+a.races+'</strong><small>Races</small></div><div><strong>'+a.wins+'</strong><small>Wins</small></div><div><strong>'+Math.max(0,a.races-a.wins)+'</strong><small>Other places</small></div><div><strong>'+(net>=0?'+':'')+net+'</strong><small>Net coins</small></div><div><strong>+'+a.xp+'</strong><small>Friendship XP</small></div><div><strong>+'+a.keeperXP+'</strong><small>Keeper XP</small></div></div><p class="detail">Paid '+a.fees+' · Won '+a.coins+' coins · '+a.seconds+' second places · '+a.thirds+' third places</p><p class="detail">Auto-racing uses normal 1× entry stakes for new races and stops if you leave or run out of coins. Already paid party entries retain their original stake.</p></section>';
 }
 function refreshAutoRace(){
 if(race&&!race.training){const status=autoRaceStatus(race);for(const id of ['competitive-auto-status','result-auto-status']){const el=document.getElementById(id);if(el)el.textContent=status;}}
 }
 function tickCompetitive(){
 const current=race;if(!current||current.training||!current.autoRun?.enabled||!current.finished||!raceRoutes.has(location.hash.slice(1).split('/')[0]))return;
 const blocked=repeatBlock(nextRacePrice(current),getState().coins);
 if(blocked){stopAutoRun(current,blocked);persistRace();render();return;}
 if(!current.autoRun.nextAt){scheduleAutoRace(current,nextRacePrice(current),getState().coins);persistRace();}
 if(Date.now()>=current.autoRun.nextAt){
  try{const b=model().raceBatch;if(b&&!b.finished)nextBatch();else{const c=current.config;beginCompetitive(c.roster,c.format,c.tier,1,current.autoRun);}}catch(error){stopAutoRun(current,error.message||'Auto racing stopped');persistRace();render();}
 }else refreshAutoRace();
 }
 function raceWallet(session){
 const next=nextRacePrice(session),balance=getState().coins,affordable=next.prepaid||next.fee===null||balance>=next.fee;
 const label=next.fee===null?'Choose race':next.fee+' coins'+(next.prepaid?' (prepaid)':'');
 return '<div class="race-wallet" aria-label="Race wallet"><strong>Wallet: '+balance+' coins</strong><span'+(!affordable?' class="race-wallet-short"':'')+'>'+next.label+': <strong>'+label+'</strong></span></div>';
 }
 function compactRaceEntry(e,session){
 const p=pet(e.p.id)||e.p,fr=creatureLevel(p,capLevel()),wins=recordsOf(p).wins,focus=Math.round(e.concentration*100),name=(!session.training&&session.size>1?'Leg '+(e.leg+1)+' · ':'')+p.name;
 return '<div class="race-quick-entry"><div class="race-quick-top"><strong class="race-quick-name" title="'+esc(name)+'">'+esc(name)+'</strong><small class="race-quick-friend" title="Friendship level '+fr+'">Lv '+fr+'</small><span class="race-quick-wins" aria-label="'+wins+' race wins" title="'+wins+' race wins">🏆'+wins+'</span><small class="race-quick-focus" title="Focus '+focus+'%">'+focus+'% Foc</small>'+'<strong class="race-quick-time">'+(session.finished?raceTime(e.finishMs):'—')+'</strong>'+'</div>'+quickSkillLevels(p)+'</div>';
 }
 function raceResultCover(session,resultTitle,earned,placement){
 if(!session.finished)return '';
 const training=session.training,hidden=dismissedResult===session.id,batch=!training&&session.config?.format==='all'?model().raceBatch:null;
 const countdown=training?autoOverlay(session):session.autoRun?.enabled?'<div class="arena-repeat"><strong id="result-auto-status" role="timer">'+esc(autoRaceStatus(session))+'</strong>'+button('auto-race-toggle','Stop auto race','','secondary small')+'</div>':'';
 const podium=training?'':'<div class="game-podium">'+[1,0,2].map(rank=>{const ordered=[...session.teams].sort((a,b)=>a.finishMs-b.finishMs),t=ordered[rank];return '<div class="podium-spot podium-'+(rank+1)+(t.id==='you'?' podium-you':'')+'"><b>'+ordinal(rank+1)+'</b><span>'+esc(teamName(t.id))+'</span><strong>'+raceTime(t.finishMs)+'</strong></div>'}).join('')+'</div>';
 const autoSummary=!training&&session.autoRun?.races?'<p class="arena-auto-summary">Auto session · '+session.autoRun.wins+' wins / '+session.autoRun.races+' races</p>':'';
 const batchInfo=batch?'<details class="arena-batch"><summary>Race all · '+batch.results.length+' / '+batch.roster.length+' · '+batch.results.reduce((n,r)=>n+r.payout,0)+' coins</summary>'+batch.results.map(r=>'<p>'+esc(pet(r.id)?.name||'Creature')+' · '+ordinal(r.placement)+' · '+r.payout+' coins</p>').join('')+'<p>Total XP '+(batch.xp||0)+' · Paid '+batch.paid+' coins</p></details>':'';
 return '<div class="arena-result-cover" id="arena-result-cover" role="region" tabindex="0" aria-label="'+(training?'Training results':'Race results')+'"'+(hidden?' hidden':'')+'><div class="race-result game-race-result arena-result-card"><div class="race-result-title"><span aria-hidden="true">'+(training?'✦':placement===1?'🏆':placement===2?'🥈':'🥉')+'</span><h2>'+esc(resultTitle)+'</h2>'+button('race-result-toggle','View track','aria-label="Hide results and view finished track"','secondary small')+'</div>'+countdown+podium+'<div class="game-race-rewards"><div><strong>+'+earned.xp+'</strong><small>Friendship XP</small></div>'+(!training?'<div><strong>+'+session.reward.coins+'</strong><small>Coins won</small></div>':'')+'<div><strong>+'+(session.keeper?.xp||0)+'</strong><small>Keeper XP'+(session.keeper?.leveled?' · Lv '+session.keeper.level+'!':'')+'</small></div></div>'+(!training&&session.tier?'<p class="race-net">Entry '+(session.entryFee||0)+' · Payout '+session.reward.coins+' · <strong>Net '+((session.reward.coins-(session.entryFee||0))>=0?'+':'')+(session.reward.coins-(session.entryFee||0))+' coins</strong></p>':'')+autoSummary+batchInfo+'</div></div>'+button('race-result-toggle','Results','aria-label="Show last race results" id="arena-result-reopen"'+(hidden?'':' hidden'),'secondary small arena-result-reopen');
 }
 function raceView(){
 if(!race)return training(model());
 const session=race,training=session.training,groups=training?['you']:RELAY_TEAMS,results=session.finished,nextPrice=nextRacePrice(session);
 const title=training?(session.size===1?'Individual training':'Party training')+' · '+(session.trainingMode===TRAIN_ALL?'Train All · ':'')+STAT_LABELS[session.skill]:(RACE_TIERS[session.tier]?.label?RACE_TIERS[session.tier].label+' · ':'')+raceTitle(session.size);
 const finalPlacement=session.championshipFinalPlacement||session.placement,championship=session.tier?.startsWith('championship');
 const resultTitle=training?'Training complete!':championship?(finalPlacement===1?'Championship won!':finalPlacement===2?'Second place!':'Third place!'):session.outcome==='win'?'You won!':session.outcome==='draw'?'A tie!':finalPlacement===2?'Second place!':'Third place!';
 const earned=session.entries.filter(e=>e.team==='you').reduce((a,e)=>({xp:a.xp+(e.earned?.xp||0),stat:a.stat+(e.earned?.stat||0)}),{xp:0,stat:0});
 const first=session.entries[0].earned,fullReward=training&&session.entries.every(e=>e.earned?.xp===first?.xp&&e.earned?.stat===first?.stat),mode=trackMode(),geometry=raceLaneLayout(session,mode),height=Math.ceil(geometry.height),layoutButtons=RACE_LAYOUTS.map(key=>button('race-layout',({focus:'My lane',full:'Full lanes',fit:'Fit all'})[key],attr('mode',key)+' aria-pressed="'+(mode===key)+'" title="'+({focus:training?'First trainee enlarged; other lanes half its size':'Your team enlarged; rivals half its size',full:'All lanes enlarged equally',fit:'All lanes in a compact arena'})[key]+'"','secondary small')).join('');

 const count=Math.min(40,session.plan.sections),markers=training?session.entries:session.teams.map(t=>({p:relayFrame(t,Math.max(0,(session.elapsed||0)-3000)).entry.p,team:t.id}));
 const segments=Array.from({length:count},(_,i)=>{const h=HABITATS[terrainAt(session.plan,Math.floor(i*session.plan.sections/count))];return '<span style="background:var(--lane-color);opacity:.65" title="'+esc(h.label)+'"></span>'}).join('');
 const map='<div class="race-minimap" aria-label="Course progress in track lane order"><div class="minimap-label"><small>Start</small><small>Finish</small></div><div class="minimap-lanes">'+markers.map((e,i)=>'<div class="minimap-row" aria-label="Lane '+(i+1)+'" style="--lane-color:'+coatColor(e.p)+'"><div class="minimap-track">'+segments+'<i data-race-marker="'+i+'" title="'+esc(e.p.name)+'" style="--marker:'+coatColor(e.p)+';--offset:0px;left:'+(results?100:0)+'%"></i></div></div>').join('')+'</div></div>';
 return '<section class="panel race-card compact-race race-layout mode-'+mode+(geometry.lanes.length<=2?' few-lanes':'')+(statsCompact()?' race-scrolled':'')+(showFullStats?' race-full-stats':'')+(results?' race-finished':'')+'"><div class="race-watch"><div class="game-race-heading"><div><span class="game-race-kicker">'+(training?'Training grounds':'Race arena')+'</span><h2>'+esc(training?(session.trainingMode===TRAIN_ALL?'Train All · ':'')+STAT_LABELS[session.skill]:RACE_TIERS[session.tier]?.label||raceTitle(session.size))+'</h2><small>'+esc(training?'Round '+session.round:raceTitle(session.size))+' · Lv '+session.level+'</small></div><div class="game-race-heading-wallet"><span class="game-coin" aria-hidden="true">◆</span><strong>'+getState().coins+'</strong></div></div>'+
 '<div class="game-arena-frame" style="--lane-units:'+geometry.units+'"><div class="race-track-scroll" role="region" aria-label="All race lanes"><div class="race-stage" style="--track-ratio:'+(720/height)+'">'+canvas('race','critter-race',720,height)+'</div></div>'+raceResultCover(session,resultTitle,earned,finalPlacement)+'</div>'+map+'<div class="race-layout-switch" role="group" aria-label="Track layout">'+layoutButtons+'</div><div class="game-fullscreen-actions race-controls">'+button('race-playback',racePlaybackRate(session)+'× speed','aria-label="Toggle fast-forward speed" aria-pressed="'+(session.playback===2)+'"','secondary small')+button('race-pause',!results&&session.paused?'Resume':'Pause','aria-pressed="'+(!results&&!!session.paused)+'"','secondary small',results)+fullscreenButton('race','entry')+fullscreenButton('race','exit')+(training?'':autoRaceToggle(session))+'</div>'+
 '<div class="race-hud"><div><small>'+esc(title)+(training?' · Round '+session.round:'')+' · Lv '+session.level+' · '+(training?session.plan.sections+' sections':session.size+' leg'+(session.size===1?'':'s')+' · 3 teams')+' · '+session.plan.obstacles+' obstacles</small><div class="race-status-line"><strong id="race-status" role="status">'+(results?'Finished':session.paused?'Paused':'Get ready…')+'</strong>'+(training?'<small class="race-auto-status" id="race-auto-status">'+autoText(session)+'</small>':'<small class="race-auto-status" id="competitive-auto-status">'+esc(autoRaceStatus(session))+'</small>')+'</div></div><div class="race-clock"><small>Time</small><strong id="race-clock">'+raceTime(results?session.duration:Math.max(0,(session.elapsed||0)-3000))+'</strong></div></div>'+'</div><div class="race-content" id="race-content" aria-label="Racer stats">'+
 (!training?'<div class="game-race-tabs">'+button('race-detail-tab','Your team','data-tab="team" aria-pressed="'+(raceDetailTab==='team')+'"','secondary')+button('race-detail-tab','Auto session','data-tab="session" aria-pressed="'+(raceDetailTab==='session')+'"','secondary')+button('race-detail-tab','Rivals','data-tab="rivals" aria-pressed="'+(raceDetailTab==='rivals')+'"','secondary')+'</div>':'')+'<div class="race-detail-scroll" id="race-detail-scroll" aria-label="Racer details and skill progress">'+(!training&&raceDetailTab==='session'?raceSessionPanel(session):groups.filter(team=>training||raceDetailTab==='team'&&team==='you'||raceDetailTab==='rivals'&&team!=='you').map(team=>'<section class="race-lineup"><div class="lineup-heading"><h3>'+(training?'Trainees':teamName(team))+'</h3>'+(team==='you'?button('full-stats',showFullStats?'Hide full stats':'Show full stats','aria-expanded="'+showFullStats+'"','secondary small'):'')+'</div>'+session.entries.filter(e=>e.team===team).map(e=>!showFullStats&&e.team==='you'?compactRaceEntry(e,session):'<div class="race-entry"><span>'+(!training&&session.size>1?'Leg '+(e.leg+1)+' · ':'')+esc(e.p.name)+' · Friendship Lv '+e.level+'</span>'+chips(e.p,false)+(e.team==='you'?winBadge(pet(e.p.id)||e.p):'')+'<small>'+Math.round(e.concentration*100)+'% focus'+((e.timeline?.difficultyPace??1)<.98?' · −'+Math.round((1-e.timeline.difficultyPace)*100)+'% pace':'')+'</small>'+'<strong class="race-entry-time">'+(results?raceTime(e.finishMs):'—')+'</strong><small class="race-splits">'+(results?(e.handoffMs?'Handoff '+raceTime(e.handoffMs)+' · ':'')+(e.timeline.clearedJumps||0)+' jumps · '+(e.timeline.failedJumps||0)+' stumbles · '+Math.round((e.timeline.stamina??1)*100)+'% stamina left':training?'Training in progress':'Race in progress')+'</small>'+(e.team==='you'?'<small class="earned-xp">'+(results?gainSummary(e.earned)+' · +'+(e.earned?.xp||0)+' XP':training&&pet(e.p.id)?.lastTraining?'Last round: '+gainSummary(pet(e.p.id).lastTraining)+' · +'+(pet(e.p.id).lastTraining.xp||0)+' FRND XP':'')+'</small>':'')+(showFullStats&&e.team==='you'?'<div class="trainee-stats">'+friendshipBar(pet(e.p.id)||e.p,capLevel())+levelStats(pet(e.p.id)||e.p,true,capLevel())+'</div>':'')+'</div>').join('')+'</section>').join(''))+'</div></div>'+
 '<div class="race-actionbar">'+raceWallet(session)+(results?(training?button('next-training',canRepeat(session)?'Train again':'Practice again','','primary race-start',!canPracticeAgain(session))+button('auto-resume','Resume auto','id="auto-resume"'+(session.autoRepeat||!canRepeat(session)?' hidden':''),'secondary race-start')+'<a href="#training" class="button secondary race-start">Change training</a>':(model().raceBatch&&!model().raceBatch.finished?button('batch-next','Next creature','','primary race-start'):button('race-again','Race again','','primary race-start',!nextPrice.valid||nextPrice.fee!==null&&!nextPrice.prepaid&&getState().coins<nextPrice.fee))+(model().raceBatch&&!model().raceBatch.finished?button('race-cancel','Cancel remaining races','','secondary small'):button('change-race','Change race','','secondary race-start'))+'<a href="#training" class="button secondary race-start">Exit</a>'):button('race-cancel','Cancel','','secondary race-start'))+'</div></section>';

 }
 function stopAll(){for(const fn of stop)fn();stop=[]}
 function stopForRoute(route){stopAll();if(stateIdentity!==getState()){stateIdentity=getState();clearDraft();prefKey='';race=model().raceSession||null;stopAutoRun(race,'Auto racing paused after loading save');raceMenu=false;previews=model().breedingPreview?.previews||[];previewCount=[1,5,10].includes(model().breedingPreview?.count)?model().breedingPreview.count:5;heldIds=new Set((Array.isArray(model().breedingPreview?.heldIds)?model().breedingPreview.heldIds:[]).filter(id=>previews.some(p=>p.id===id)));previewKey=model().breedingPreview?.key||'';previewMode=!!model().breedingPreview?.enabled;statsRevealed=!!model().breedingPreview?.statsRevealed;statStep=false;statId='';parents=model().breedingPreview?.parents||['',''];pupInspect=null;}if(route&&route!=='breed')pupInspect=null;if(route&&!raceRoutes.has(route)&&race&&!race.finished){race.paused=true;}if(route&&!raceRoutes.has(route)&&race?.training){race.autoRepeat=false;race.nextAt=0;}if(route&&!raceRoutes.has(route)&&race&&!race.training)stopAutoRun(race,'Auto racing paused outside arena');if(race)persistRace();}
 function mount(route,arg){
 const d=model(),motionEnabled=getState().settings.motion!==false,options={motion:motionEnabled};
 const start=(id,p,opts)=>{const c=document.getElementById(id);if(c)stop.push(scene(c,p,{...options,...opts}));};
 if(route==='stable'){const owned=d.party.map(pet).filter(Boolean);start('habitat',owned.length?owned:demo,{kind:'habitat',habitat:d.habitat})}
 if(route==='wild'||route==='catch')start('wild',wild,{kind:'habitat',habitat:d.habitat});
 if(route==='critter'||route==='horse'){const p=pet(arg);if(p)start('detail',[p],{mode:motion});}
 if(route==='training'||route==='fun'){
 const dialog=document.getElementById('race-menu');if(dialog){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');dialog.addEventListener('cancel',e=>{e.preventDefault();raceMenu=false;render()});}
 }
 if(route==='breed'){
 if(previewMode&&previews.length)start('preview-nursery',previews,{kind:'habitat',habitat:'meadow',spriteScale:1.25});
 if(d.breeder)start('breeder-nursery',d.breeder.children.map(p=>({...p,stage:'adult'})),{kind:'habitat',habitat:'meadow',spriteScale:1.25});
 const selected=inspectedPup(d),dialog=document.getElementById('pup-inspector');
 if(selected&&dialog){
   if(typeof dialog.showModal==='function'&&!dialog.open)dialog.showModal();else if(!dialog.open)dialog.setAttribute('open','');
   dialog.addEventListener('cancel',e=>{e.preventDefault();closePup()});
   dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePup()}});
   start('pup-inspector-canvas',[{...selected,stage:pupInspect.stage}],{mode:pupInspect.mode,spriteScale:1.8,previewBaseline:.78});
 }
 }
 if(route==='hybrids')start('hybrid',[{...testChild,stage:testStage}],{mode:motion,debug});
 if(route==='race'||route==='course'||route==='results')if(race){
 const current=race,h=HABITATS[current.habitat],card=app.querySelector?.('.compact-race');
 if(card){
   const content=card.querySelector('.race-content');
   app.scrollTop=0;
   if(content){content.scrollTop=statsDetailScroll;const remember=()=>{statsDetailScroll=content.scrollTop;};content.addEventListener('scroll',remember,{passive:true});stop.push(()=>content.removeEventListener('scroll',remember));}
   const geometry=raceLaneLayout(current,trackMode());
   stop.push(mountRaceSizer(card,{mode:trackMode(),units:geometry.units}));
 }
 start('race',(current.training?current.entries:current.teams.map(t=>t.entries[0])).map(e=>e.p),{kind:'race',habitat:current.habitat,raceEntries:current.entries,session:current,laneLayout:raceLaneLayout(current,trackMode()),finished:current.finished,duration:current.duration,training:!!current.training,raceMode:h.domain==='Sky'?'fly':h.domain==='Sea'?'swim':'run',
   progress:(completed,total,elapsed,countdown,positions)=>{
   const el=document.getElementById('race-status'),clock=document.getElementById('race-clock'),bar=document.getElementById('race-progress-bar');
   if(countdown===0&&!current.started){current.started=true;persistRace();}if(el)el.textContent=current.paused?'Paused':countdown>0?'Starting in '+countdown:(current.training&&completed>0&&completed<total?'Waiting · '+completed+' / '+total:completed+' / '+total+(current.training?' finished':' teams finished'));
   if(clock)clock.textContent=raceTime(elapsed);if(bar)bar.style.width=Math.min(100,elapsed/current.duration*100)+'%';(positions||[]).forEach((p,i)=>{const marker=document.querySelector('[data-race-marker="'+i+'"]');if(marker){marker.style.left=Math.round(p*10000)/100+'%';if(current.teams){const color=coatColor(relayFrame(current.teams[i],elapsed).entry.p);marker.style.setProperty('--marker',color);marker.closest('.minimap-row')?.style.setProperty('--lane-color',color);}}});
   },
   done:()=>{if(race!==current||!(current.training?completeTraining(getState(),current):completeRace(getState(),current)))return;if(current.training){current.autoRepeat=current.autoRepeat&&canRepeat(current);current.nextAt=current.autoRepeat?Date.now()+repeatDelay:0;}recordBatch();if(!current.training&&current.autoRun){scoreAutoRace(current);scheduleAutoRace(current,nextRacePrice(current),getState().coins);}persistRace();render()}});
 }
 for(const c of app.querySelectorAll('[data-thumb]')){const p=thumbs.get(c.dataset.thumb);if(p){if(c.closest('.race-pick.selected'))stop.push(scene(c,[p],{kind:'preview',mode:'idle',motion:motionEnabled,spriteScale:.9}));else drawThumbnail(c,p).catch(()=>{})}}
 }
 function view(route,arg){
 if(resetRaceScroll||!raceRoutes.has(route)){statsDetailScroll=0;resetRaceScroll=false;resetDetailScroll=false;}
 else if(app.querySelector?.('.compact-race')){const previous=app.querySelector('.compact-race');statsDetailScroll=resetDetailScroll?0:previous.querySelector('.race-content')?.scrollTop||0;resetDetailScroll=false;}
 stopAll();thumbs.clear();
 const d=model();
 if(advance(d,Date.now(),capLevel()))save();
 switch(route){
 case 'stable':return renderHome(d);
 case 'herd':return herd(d);
 case 'compare':return compareView(d);
 case 'wins':return winProfile(pet(arg),d);
 case 'critter':case 'horse':return detail(pet(arg),d);
 case 'breed':return breeding(d);
 case 'gene-lab':return genetics(d,arg);
 case 'hatchery':return hatchery(d);
 case 'hatchery-shop':return hatcheryShop(d);
 case 'treat-shop':return treatShop();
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
 case 'bond':{const now=Date.now(),before=p?.stage==='baby'?Math.max(0,p.stageEnd-now):0;const earned=bond(d,p,b.dataset.activity,now,capLevel());const saved=before?before-Math.max(0,p.stageEnd-now):0;tell(p.name+' · +'+earned+' friendship XP'+(saved?' · Growth shortened by '+formatTime(saved):'')+(before&&p.stage!=='baby'?' · Grown up!':''));break;}
 case 'feed':if(!p||s.treats<1)throw Error('You need a treat.');const gained=feed(d,p,Date.now(),capLevel());s.treats--;tell('Fed '+p.name+(gained?' · +'+gained+' friendship XP':' · friendship cap reached'));break;
 case 'party':setPartyMember(d,p,!d.party.includes(p?.id));break;
 case 'active':setActiveRacer(d,p);break;
 case 'release':if(!p||!confirm('Set '+p.name+' free?'))return;d.pets=d.pets.filter(x=>x!==p);if(d.trainingRounds)delete d.trainingRounds[p.id];d.party=d.party.filter(id=>id!==p.id);if(d.active===p.id)d.active=d.party[0]||null;save();return open('herd');
 case 'preview-roll':previewRoll(pet(parents[0]),pet(parents[1]));render();return;
 case 'inspect-pup':{statStep=false;statId='';const source=b.dataset.source;if(!['preview','litter'].includes(source))return;pupInspect={id:b.dataset.id,source,stage:'adult',mode:'idle'};if(!inspectedPup(d)){pupInspect=null;return;}render();return;}
 case 'close-pup':closePup();return;
 case 'inspect-stage':if(pupInspect&&['baby','adult'].includes(b.dataset.stage)){pupInspect.stage=b.dataset.stage;render();}return;
 case 'inspect-motion':if(pupInspect){pupInspect.mode=pupInspect.mode==='walk'?'idle':'walk';render();}return;
 case 'inspect-select':if(pupInspect?.source==='litter'&&inspectedPup(d)){if(selectedBuy.has(pupInspect.id))selectedBuy.delete(pupInspect.id);else selectedBuy.add(pupInspect.id);closePup();}return;
 case 'lock-look':if(pupInspect?.source==='preview'&&inspectedPup(d)){statStep=true;statId='';statsRevealed=true;persistPreview();render();}return;
 case 'choose-stat':if(statStep&&previews.some(q=>q.id===b.dataset.id)){statId=b.dataset.id;persistPreview();render();}return;
 case 'hold-genetics':{
  if(!statStep||pupInspect?.source!=='preview'||!previews.some(q=>q.id===b.dataset.id))return;
  if(heldIds.has(b.dataset.id))heldIds.delete(b.dataset.id);else heldIds.add(b.dataset.id);
  persistPreview();render();return;
 }
 case 'reroll-genetics':{
  if(!statStep||pupInspect?.source!=='preview'||!inspectedPup(d))throw Error('Lock an appearance before rerolling genetics.');
  const rerolled=previewCount-heldIds.size,price=geneticRerollPrice(previewCount,heldIds.size);
  previews=rerollPreviewGenes(s,pet(parents[0]),pet(parents[1]),previews,previewCount,[...heldIds]);
  if(!heldIds.has(statId))statId='';statsRevealed=true;persistPreview();tell('Rerolled '+rerolled+' genetic '+(rerolled===1?'option':'options')+' · '+price+' coins');render();return;
 }
 case 'stats-back':statStep=false;statId='';persistPreview();render();return;
 case 'buy-custom':{const chosen=inspectedPup(d);if(!previewMode||pupInspect?.source!=='preview'||chosen?.id!==b.dataset.id)throw Error('Select a current preview pup.');
 if(!statStep||!statId)throw Error('Choose a stat bundle first.');
 const a=pet(parents[0]),bparent=pet(parents[1]),donor=previews.find(q=>q.id===statId);
 if(!donor)throw Error('Choose a current genetic bundle.');
 buyCustomPup(s,a,bparent,chosen,Date.now(),{statDonor:donor,pool:previews});
 const replacement=rerollPreviewLooks(a,bparent,1,[chosen],Math.random,{preserveIds:false})[0];previews=previews.map(q=>q.id===chosen.id?{...replacement,previewLabel:q.previewLabel,stage:'adult'}:q);
 if(heldIds.delete(chosen.id))heldIds.add(replacement.id);pupInspect=null;statStep=false;statId='';persistPreview();tell('Your selected pup is now an egg in the hatchery.');render();return;}

 case 'commission':commissionLitter(s,pet(parents[0]),pet(parents[1]),previewCount);selectedBuy.clear();tell('The breeder has a new litter.');break;
 case 'buyback':{const n=buyBack(s,[...selectedBuy]);selectedBuy.clear();tell(n+' egg(s) added to the hatchery.');break}
 case 'close-litter':if(!confirm('Release remaining offspring to the world?'))return;closeLitter(d);selectedBuy.clear();break;
 case 'race-result-toggle':{if(!race?.finished)return;const hidden=dismissedResult!==race.id;dismissedResult=hidden?race.id:'';const cover=document.getElementById('arena-result-cover'),reopen=document.getElementById('arena-result-reopen');if(cover)cover.hidden=hidden;if(reopen)reopen.hidden=!hidden;return;}
 case 'full-stats':showFullStats=!showFullStats;resetDetailScroll=true;render();return;
 case 'race-detail-tab':raceDetailTab=['team','session','rivals'].includes(b.dataset.tab)?b.dataset.tab:'team';resetDetailScroll=true;render();return;
 case 'auto-race-toggle':{
  if(!race||race.training||!race.config)return;
  if(race.autoRun?.enabled)stopAutoRun(race);
  else{race.autoRun=race.autoRun||newAutoRun();race.autoRun.enabled=true;race.autoRun.stopReason='';if(race.finished)scheduleAutoRace(race,nextRacePrice(race),s.coins);}
  persistRace();render();return;
 }
 case 'race-playback':if(!race)return;race.playback=race.playback===2?1:2;model().raceSettings={...model().raceSettings,playback:race.playback};persistRace();b.textContent=racePlaybackRate(race)+'× speed';b.setAttribute('aria-pressed',String(race.playback===2));return;
 case 'race-pause':if(!race||race.finished)return;race.paused=!race.paused;persistRace();b.textContent=race.paused?'Resume':'Pause';b.setAttribute('aria-pressed',String(race.paused));if(race.paused)document.getElementById('race-status').textContent='Paused';return;
 case 'breed':purchaseEgg(s,pet(parents[0]),pet(parents[1]),Date.now(),Math.random,capLevel());save();tell('Egg placed in the hatchery.');return open('hatchery');
 case 'egg-boost':boostEgg=b.dataset.id;return open('hatchery-shop');
 case 'buy-treat-pack':{const r=buyTreatPack(s,Number(b.dataset.quantity));tell('Bought '+r.quantity+' '+(r.quantity===1?'treat':'treats')+' · '+r.price+' '+(r.price===1?'coin':'coins'));break;}
 case 'buy-boost':{const k=b.dataset.item;buyHatchSupply(s,k);tell(HATCH_SUPPLIES[k].label+' added to your bag.');break}
 case 'use-boost':{const r=useHatchSupply(d,boostEgg,b.dataset.item);tell(r.ready?'Your egg is ready to hatch!':'Incubation shortened by '+formatTime(r.saved)+'.');break}
 case 'use-growth-boost':{const r=useGrowthSupply(d,p,b.dataset.item,Date.now(),capLevel());tell(r.ready?p.name+' has grown up!':'Growth shortened by '+formatTime(r.saved)+'.');break}
 case 'hatch-all':{const hatched=hatchAll(d);if(!hatched.length)throw Error('No eggs are ready yet.');tell(hatched.length+' creature'+(hatched.length===1?'':'s')+' hatched!');break;}
 case 'gear-equip':{const cost=equipGear(s,p,b.dataset.gear);tell(cost?'Gear purchased and equipped.':b.dataset.gear==='none'?'Gear unequipped.':'Gear equipped.');break;}
 case 'hatch':{const h=hatch(d,b.dataset.id);save();tell(h.name+' hatched!');return open('critter/'+h.id)}
 case 'wild-reroll':exploreHabitat(s,d.habitat,false);break;
 case 'wild-deep':exploreHabitat(s,d.habitat,true);break;
 case 'wild-prev':case 'wild-next':{const lands=Object.keys(HABITATS),i=lands.indexOf(d.habitat),step=a==='wild-prev'?-1:1;d.habitat=lands[(i+step+lands.length)%lands.length];wildLand=null;wild=[];break}
 case 'catch':{const f=catchEncounter(s,b.dataset.id);tell(f.name+' joined your collection.');break;}
 case 'test-parent-toggle':{const i=+b.dataset.index,t=b.dataset.trait,q=testParents[i],ts=TRAITS.filter(x=>x===t?!q.traits.includes(x):q.traits.includes(x));if(ts.length){q.traits=ts;q.anatomy=defaultAnatomy(ts);Object.assign(q,randomCoat(ts));testChild=childOf(...testParents);flag=false;manualTest=false}break}
 case 'test-offspring-toggle':{const t=b.dataset.trait,ts=TRAITS.filter(x=>x===t?!testChild.traits.includes(x):testChild.traits.includes(x));if(ts.length){testChild={...testChild,traits:ts,anatomy:defaultAnatomy(ts)};flag=false;manualTest=true}break}
 case 'test-random-coat':Object.assign(testChild,randomCoat(testChild.traits));flag=false;manualTest=true;break;
 case 'test-random-parent':testParents[+b.dataset.index]=randomTestParent();testChild=childOf(...testParents);flag=false;manualTest=false;break;
 case 'test-child':testChild=childOf(...testParents);flag=false;manualTest=false;break;
 case 'random-all':testParents=[randomTestParent(),randomTestParent()];testChild=childOf(...testParents);flag=false;manualTest=false;break;
 case 'debug':debug=!debug;break;
 case 'flag':flag=true;d.flags.unshift({...testChild,stage:testStage,motion,at:Date.now()});d.flags=d.flags.slice(0,20);break;
 case 'train':{const ids=selectedTrainingRoster(d),key=trainingKeyFor(d,ids);rememberPrefs(d);save();beginTraining(ids,raceFocus,autoTraining,trainingRound(d,key),preferredPlayback(),key);return}
 case 'training-move-up':moveTrainingSlot(d,+b.dataset.slot,-1);break;
 case 'training-move-down':moveTrainingSlot(d,+b.dataset.slot,1);break;
 case 'reset-training-round':{const key=trainingKeyFor(d,selectedTrainingRoster(d));setTrainingRound(d,key,1);if(race?.training&&race.trainingKey===key){race=null;persistRace();}break;}
 case 'auto-cancel':{if(!race?.training)return;race.autoRepeat=false;race.nextAt=0;persistRace();refreshAuto();return}
 case 'auto-resume':{if(!race?.finished||!canRepeat(race))return;race.autoRepeat=true;race.nextAt=Date.now()+repeatDelay;persistRace();refreshAuto();return}
 case 'next-training':{if(race?.training)nextTraining(race);return}
 case 'race-menu-open':raceMenu=true;stake=1;betOpen=false;autoRaceStart=false;if(!raceRoster.length&&d.active)raceRoster=[d.active];render();return;
 case 'race-menu-close':raceMenu=false;autoRaceStart=false;render();return;
 case 'auto-race-start-toggle':autoRaceStart=!autoRaceStart;render();return;
 case 'race-resume':if(race){race.paused=false;persistRace();return open('race');}return;
 case 'race-size':{const f=b.dataset.size==='all'?'all':+b.dataset.size;if(f==='all'||[1,2,3].includes(f)){raceSize=f;if(f!=='all')raceRoster=raceRoster.slice(0,f);syncRaceRoster(d);rememberRace();}break;}
 case 'race-pick':{if(raceSize==='all'||!raceEligible(d,'meadow').some(p=>p.id===b.dataset.id))return;const i=raceRoster.indexOf(b.dataset.id);if(i>=0)raceRoster.splice(i,1);else if(raceSize===1)raceRoster=[b.dataset.id];else if(raceRoster.length<raceSize)raceRoster.push(b.dataset.id);rememberRace();break;}
 case 'race-tier':if(RACE_TIERS[b.dataset.tier]){raceTier=b.dataset.tier;stake=1;betOpen=false;rememberRace();}break;
 case 'toggle-bet':betOpen=!betOpen;break;
 case 'set-stake':stake=raceStake(raceTier,+b.dataset.stake);break;
 case 'race-layout':if(!RACE_LAYOUTS.includes(b.dataset.mode))return;s.settings.raceLayout=b.dataset.mode;save();render();return;
 case 'race-compact':s.settings.raceLayout=statsCompact()?'full':'fit';save();render();return;
 case 'race-cancel':cancelCompetitive();return;
 case 'change-race':if(d.raceBatch&&!d.raceBatch.finished){tell('Finish or cancel the current competition first.');return;}raceMenu=true;return open('training');
 case 'race-again':{const c=race?.config;if(!c){raceMenu=true;return open('training');}beginCompetitive(c.roster,c.format,c.tier,1,race.autoRun?.enabled?race.autoRun:null);return;}
 case 'batch-next':nextBatch();return;
 case 'race-start':syncRaceRoster(d);beginCompetitive([...raceRoster],raceSize,raceTier,stake,autoRaceStart?newAutoRun():null);return;

 default:return;
 }
 save();render();
 }catch(err){tell(err.message)}
 }
 function eventChange(e){
 const el=e.target,k=el.dataset.critterField;if(!k)return;const d=model(),v=el.value;
 if(k==='habitat'||k==='wild-habitat'){d.habitat=v;wildLand=null;wild=[]}
 else if(k==='herd-sort')herdSort=v;
 else if(k==='herd-filter')herdFilter=v;
 else if(k==='win-filter')winFilter=['all','1','2','3','championship'].includes(v)?v:'all';
 else if(k.startsWith('compare-')){const i=+k.slice(8),j=compareIds.indexOf(v);if(v&&d.pets.some(p=>p.id===v)){if(j>=0&&j!==i)[compareIds[i],compareIds[j]]=[compareIds[j],compareIds[i]];else compareIds[i]=v;}else compareIds.splice(i,1);compareIds=compareIds.filter(Boolean).slice(0,4);}
 else if(k==='boost-egg')boostEgg=v;
 else if(k==='gene-pet'){genePet=v;return open('gene-lab/'+v)}
 else if(k==='stat-rank-by'){statRankBy=STATS.includes(v)?v:'overall';}
 else if(k==='preview-mode'){pupInspect=null;previewMode=el.checked;persistPreview();}
 else if(k==='preview-count'){const count=Number(v);if(![1,5,10].includes(count))return;if(heldIds.size>count){tell('Release held genetic bundles before reducing the option count.');render();return;}pupInspect=null;previewCount=count;previewKey='';}
 else if(k==='buyback'){if(el.checked)selectedBuy.add(v);else selectedBuy.delete(v);}
 else if(k.startsWith('breeding-filter')){pupInspect=null;filters[Number(k.slice(-1))]=v;previewKey='';}
 else if(/^parent[01]$/.test(k)){pupInspect=null;parents[+k.slice(-1)]=v;previewKey='';}
 else if(k.startsWith('test-parent-trait')){const i=+k.slice(-1),q=testParents[i],t=TRAITS.filter(x=>x===v?el.checked:q.traits.includes(x));if(t.length){q.traits=t;q.anatomy=defaultAnatomy(t);q.hue=traitHue(t);testChild=childOf(...testParents);flag=false;manualTest=false}}
 else if(k.startsWith('test-parent')){if(v==='mixed')return;testParents[+k.slice(-1)]=founder(v);testChild=childOf(...testParents);flag=false;manualTest=false}
 else if(k.startsWith('parentcoat')||k.startsWith('childcoat')){const parent=k.startsWith('parentcoat'),[prefix,field]=k.split('-'),q=parent?testParents[+prefix.slice(-1)]:testChild;if(q&&['marking','hue','saturation','shade'].includes(field)){q[field]=field==='marking'?v:Number(v);if(parent){testChild=childOf(...testParents);manualTest=false}else manualTest=true;flag=false;expandedCoat=prefix}}
 else if(k==='test-stage')testStage=v;
 else if(k==='trait'){const t=TRAITS.filter(x=>x===v?el.checked:testChild.traits.includes(x));if(t.length){testChild={...testChild,traits:t,anatomy:defaultAnatomy(t),hue:traitHue(t)};flag=false;manualTest=true}if(!t.includes('flier')&&motion==='fly')motion='idle'}
 else if(k==='rename'){const p=pet(el.dataset.id);if(p&&v.trim())p.name=v.trim().slice(0,30)}
 else if(k.startsWith('training-slot-'))selectTrainingSlot(d,Number(k.slice(14)),v);
 else if(k==='auto-training'){autoTraining=el.checked;rememberPrefs(d);}
 else if(k==='stop-at-cap'){stopAtCap=el.checked;rememberPrefs(d);}
 else if(k==='race-focus'){raceFocus=v;rememberPrefs(d);}
 save();render();
 }
 document.addEventListener('click',eventClick);document.addEventListener('change',eventChange);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&race?.training){race.autoRepeat=false;race.nextAt=0;}if(document.hidden&&race&&!race.training)stopAutoRun(race,'Auto racing paused while away');if(race)persistRace();if(!document.hidden){refreshAuto();refreshAutoRace();const control=document.getElementById('auto-race-toggle');if(control)control.setAttribute('aria-pressed',String(!!race?.autoRun?.enabled));}});
 return {view,mount,stop:stopForRoute,tick(){if(document.hidden)return;if(race&&!race.finished&&raceRoutes.has(location.hash.slice(1).split('/')[0]))persistRace();tickAuto();tickCompetitive();const d=model();const hatchAllButton=document.getElementById('hatch-all');if(hatchAllButton){const n=d.eggs.filter(e=>e.readyAt<=Date.now()).length;hatchAllButton.disabled=!n;hatchAllButton.textContent='Hatch all ready eggs ('+n+')';}if(advance(d,Date.now(),capLevel())){save();if(['stable','herd','compare','critter','horse','breed','training','fun','hatchery'].includes(location.hash.slice(1).split('/')[0]))render()}document.querySelectorAll('[data-critter-until]').forEach(node=>{let until=+node.dataset.critterUntil;node.textContent=until<=Date.now()?node.dataset.readyLabel:formatTime(until-Date.now())});document.querySelectorAll('[data-bond-at]').forEach(node=>{node.disabled=node.dataset.bondCap==='1'||+node.dataset.bondAt>Date.now();});document.querySelectorAll('[data-fullness]').forEach(node=>{const p=pet(node.dataset.fullness);if(p)node.textContent=fullness(p)+' / '+FEED_SLOTS+' snacks';});document.querySelectorAll('[data-fullness-fill]').forEach(node=>{const p=pet(node.dataset.fullnessFill);if(p)node.style.width=(fullness(p)/FEED_SLOTS*100)+'%';});document.querySelectorAll('[data-feed-at]').forEach(node=>{node.disabled=+node.dataset.feedAt>Date.now()||getState().treats<1});document.querySelectorAll('[data-boost-until]').forEach(node=>{if(+node.dataset.boostUntil<=Date.now())node.disabled=true});document.querySelectorAll('[data-hatch-at]').forEach(node=>{if(+node.dataset.hatchAt<=Date.now()){node.disabled=false;node.closest('.egg-slot,.boost-target')?.classList.remove('incubating')}})}};
}




