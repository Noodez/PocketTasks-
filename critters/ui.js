import {TRAITS,TYPES,STATS,STAT_LABELS,STAGES,HABITATS,SLOTS,PARTY,HOUR,cap,founder,childOf,addPet,breedEgg,hatch,feed,advance,stats,level,train,formatTime,specialtyKey,traitHue,randomCoat,MARKINGS,MARKING_LABELS} from './model.js?v=02303';
import {mountScene,drawThumbnail} from './scene.js?v=02303';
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
const brief=p=>'<strong>'+esc(p.name)+'</strong>'+chips(p)+'<small>'+cap(p.stage)+' · Lv '+level(p)+'</small>';
const panel=(s)=>'<section class="panel">'+s+'</section>';
export const ROUTES=new Set(['stable','herd','horse','breed','catch','fun','course','results','hybrids','collection','breed-guide','critter','hatchery','wild','training','race']);
export function createCritterUI({app,getState,save,render,open,tell}){
 const randomTestParent=()=>{const p=founder();let n=Math.random()<.65?1:1+Math.floor(Math.random()*5);const pool=[...TRAITS];p.traits=[];while(p.traits.length<n)p.traits.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);p.traits=TRAITS.filter(t=>p.traits.includes(t));Object.assign(p,randomCoat(p.traits));return p};
 let manualTest=false,expandedCoat='';
 let stop=[],thumbs=new Map(),motion='idle',starter=['runner','swimmer'],parents=['',''],testParents=[founder('runner'),founder('flier')],testChild=null,flag=false,debug=false,testStage='adult',wild=[],race=null,raceFocus='speed',raceHabitat='meadow';
 const demo=TRAITS.map((t,i)=>({...founder(t,()=>.5),id:'demo-'+t,name:['Pip','Clover','Moss','Wren','River'][i],marking:'plain'}));
 const model=()=>getState().critters;
 const pet=id=>model().pets.find(p=>p.id===id);
 const active=()=>pet(model().active)||model().pets[0];
 function track(p){thumbs.set(p.id,p);return thumb(p)}
 function renderHome(d){
 const pets=d.party.map(pet).filter(Boolean),hab=HABITATS[d.habitat];
 return '<div class="critter-heading"><div><h1>Creature sanctuary</h1><p class="detail">Creature Update</p></div><a href="#herd" class="button secondary small">'+d.pets.length+' creatures</a></div>'+
 '<section class="sanctuary"><div class="scene-head"><div><strong>'+hab.label+'</strong><small>'+hab.domain+(pets.length?' · '+pets.length+' in your party':' · Preview the five founders')+'</small></div>'+select('habitat','Habitat',Object.entries(HABITATS).map(([k,v])=>[k,v.label]),d.habitat)+'</div>'+canvas('habitat','critter-habitat',800,360)+'<p class="scene-foot">'+(pets.length?'Your creatures explore on their own.':'Adopt two founders to begin your own collection.')+'</p></section>'+
 (!d.adopted?panel('<h2>Choose your first two creatures</h2><div class="founder-grid">'+starter.map((t,i)=>'<div>'+select('starter'+i,'Founder '+(i+1),traitsOptions,t)+track(demo.find(p=>p.traits[0]===t))+'<small>'+TYPES[t].part+'</small></div>').join('')+'</div>'+button('adopt','Adopt starter pair','','primary')):'')+
 '<div class="app-grid critter-apps">'+card('herd','My creatures','Party & storage','✦')+card('hatchery','Hatchery',d.eggs.length+' / 12 slots','◉')+card('breed','Breeding','Combine specialties','♡')+card('wild','Explore','Meet new founders','⌖')+card('training','Training & races','Land, sky and sea','↗')+card('hybrids','Hybrids','Test all combinations','✧')+'</div>';
 }
 function herd(d){return back()+'<h1>My creatures</h1><p class="detail">Party '+d.party.length+' / '+PARTY+' · '+d.pets.length+' total</p>'+['Party','Storage'].map((label,i)=>'<h2>'+label+'</h2><div class="creature-grid">'+(d.pets.filter(p=>i?!d.party.includes(p.id):d.party.includes(p.id)).map(p=>'<a class="creature-card" href="#critter/'+esc(p.id)+'">'+track(p)+brief(p)+(d.active===p.id?'<small>Active racer</small>':'')+'</a>').join('')||'<p class="detail">No creatures here yet.</p>')+'</div>').join('')+(!d.pets.length?'<a class="button" href="#stable">Choose founders</a>':'')}
 function detail(p,d){
 if(!p)return herd(d);
 const full=p.lastFed&&Date.now()-p.lastFed<2*HOUR;
 return back('herd','My creatures')+'<h1>'+esc(p.name)+'</h1>'+panel(canvas('detail')+chips(p)+'<p class="detail">'+cap(p.stage)+' · Level '+level(p)+' · '+p.xp+' XP</p>'+(p.stage==='adult'?'': '<p>Next stage · '+timer(p.stageEnd)+'</p>')+motionControls(motion,p)+levelStats(p))+panel('<h2>Care</h2>'+button('feed','Feed a treat',attr('id',p.id)+' data-feed-at="'+(p.lastFed?p.lastFed+2*HOUR:0)+'"','primary',full||getState().treats<1)+(full?'<p class="detail">Full · '+timer(p.lastFed+2*HOUR)+' until next feeding</p>':'<p class="detail">'+(p.stage==='adult'?'+5 XP':'Reduces growth timer by one hour · +5 XP')+'</p>')+'<label>Name<input data-critter-field="rename" data-id="'+esc(p.id)+'" maxlength="30" value="'+esc(p.name)+'"></label>'+button('party',d.party.includes(p.id)?'Move to storage':'Move to party',attr('id',p.id))+(d.party.includes(p.id)?button('active','Set active racer',attr('id',p.id),'secondary',d.active===p.id):'')+(d.pets.length>2?button('release','Set free',attr('id',p.id),'secondary danger'):'')+'<details><summary>Genes & family</summary><pre>'+esc(JSON.stringify({traits:p.traits,hue:p.hue,saturation:p.saturation,shade:p.shade,marking:p.marking,potential:p.potential,parents:p.parents,mutationRates:p.mutationRates,mutations:p.mutations},null,2))+'</pre></details>');
 }
 function hatchery(d){
 const now=Date.now();return back()+'<h1>Hatchery</h1><p class="detail">'+d.eggs.length+' of 12 slots · Eggs incubate for 12 real-life hours.</p><div class="egg-grid">'+Array.from({length:SLOTS},(_,i)=>{const e=d.eggs[i],ready=e&&e.readyAt<=now;return '<div class="egg-slot'+(e?' occupied':'')+(e&&!ready?' incubating':'')+'">'+(e?eggArt(e.child.hue)+'<strong>Egg '+(i+1)+'</strong><small>'+timer(e.readyAt,'Ready to hatch')+'</small>'+button('hatch','Hatch',attr('id',e.id)+' data-hatch-at="'+e.readyAt+'"','secondary small',!ready):'<div class="egg-empty">+</div><span class="detail">Empty slot</span>')+'</div>'}).join('')+'</div><a class="button" href="#breed">Breed creatures</a>';
 }
 function breeding(d){
 const adults=d.pets.filter(p=>p.stage==='adult');for(let i=0;i<2;i++)if(!adults.some(p=>p.id===parents[i]))parents[i]=adults[i]?.id||'';
 const a=pet(parents[0]),b=pet(parents[1]),valid=a&&b&&a.id!==b.id;
 return back()+'<h1>Breeding</h1>'+panel('<p class="detail">Choose two unrelated adults. Their offspring inherits traits, coat genes and stat potential.</p><div class="founder-grid">'+[a,b].map((p,i)=>'<div>'+select('parent'+i,'Parent '+(i+1),[['','Choose a creature'],...adults.map(x=>[x.id,x.name+' · '+display(x.traits)])],parents[i])+(p?track(p)+chips(p):'')+'</div>').join('')+'</div>'+(valid?'<p>Possible specialties: '+display(TRAITS.filter(t=>a.traits.includes(t)||b.traits.includes(t)))+'</p>':'')+button('breed','Create egg · '+d.eggs.length+'/12','','primary',!valid||d.eggs.length>=SLOTS)+'<small class="detail">50/50 parent trait-count inheritance; a rare 1% chance of an additional shared-family specialty when possible. Different pure founders can produce a dual-specialty offspring.</small>');
 }
 function explore(d){if(!wild.length)wild=Array.from({length:3},()=>founder(HABITATS[d.habitat].types[Math.floor(Math.random()*HABITATS[d.habitat].types.length)]));return back()+'<h1>Explore</h1>'+panel(select('wild-habitat','Location',Object.entries(HABITATS).map(([k,v])=>[k,v.domain+' · '+v.label]),d.habitat)+canvas('wild','critter-habitat',800,360)+button('wild-reroll','Visit again'))+'<div class="creature-grid">'+wild.map(p=>'<div class="creature-card">'+track(p)+brief(p)+button('catch','Offer 1 treat',attr('id',p.id),'secondary small',getState().treats<1)+'</div>').join('')+'</div>'}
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
 '<div class="hybrid-tools">'+select('test-stage','Growth stage',STAGES.map(s=>[s,cap(s)]),testStage)+motionControls(motion,testChild)+'</div>'+
 button('test-child','↻ Reroll offspring','','secondary critter-reroll')+canvas('hybrid')+chips(testChild)+'<p class="detail">'+(manualTest?'Manual test · ':'Inherited coat · ')+esc(MARKING_LABELS[testChild.marking]||'Solid')+(testChild.mutations?.length?' · '+testChild.mutations.length+' spontaneous mutation(s)':'')+'</p>'+
 button('random-all','↻ Randomize all','','primary critter-main')+
 '<details class="hybrid-inspector"'+(manualTest?' open':'')+'><summary>Manual anatomy & coat test</summary>'+traitButtons(testChild,'test-offspring-toggle')+coatControls(testChild,'childcoat')+button('test-random-coat','↻ Random coat')+'</details>'+
 '<div class="hybrid-debug">'+button('debug',debug?'Hide joints':'Show attachment points')+button('flag',flag?'Flagged · variables below':'⚑ Flag hybrid')+'</div>'+
 (flag?'<textarea aria-label="Hybrid variables" readonly rows="10">'+esc(JSON.stringify({offspring:{...testChild,stage:testStage,motion},parents:testParents},null,2))+'</textarea>':'')+levelStats({...testChild,stage:testStage}));
 }
 function collection(d){return back('utilities','Utilities')+'<h1>Collection</h1><p class="detail">'+d.discovered.length+' / 31 specialty combinations discovered</p><div class="creature-grid">'+Array.from({length:31},(_,n)=>{const ts=TRAITS.filter((_,i)=>(n+1)&(1<<i)),found=d.discovered.includes(specialtyKey(ts)),p={...demo[0],id:'collection-'+(n+1),traits:ts,hue:traitHue(ts)};return '<div class="creature-card '+(found?'':'undiscovered')+'">'+(found?track(p):'<div class="unknown-creature">?</div>')+chips(p)+'<small>'+(found?'Discovered':'Not discovered')+'</small></div>'}).join('')+'</div>'+panel('<h2>Founder specialties</h2>'+TRAITS.map(t=>'<p><strong>'+TYPES[t].label+'</strong> · '+TYPES[t].part+'<br>'+TYPES[t].benefit+' / '+TYPES[t].drawback+'</p>').join(''))}
 function training(d){
 const p=active();return back()+'<h1>Training & races</h1>'+(!p?panel('Adopt creatures first.<br><a href="#stable">Choose founders</a>'):panel('<h2>'+esc(p.name)+'</h2>'+track(p)+chips(p)+levelStats(p)+select('race-focus','Training focus',STATS.filter(t=>t!=='fly'||p.traits.includes('flier')).map(t=>[t,STAT_LABELS[t]]),raceFocus)+button('train','Practice · +1 '+STAT_LABELS[raceFocus])+'<h2>Race terrain</h2>'+select('race-habitat','Terrain',Object.entries(HABITATS).map(([k,v])=>[k,v.domain+' · '+v.label]),raceHabitat)+button('race-start','Start race','','primary',p.stage!=='adult'||(HABITATS[raceHabitat].domain==='Sky'&&!p.traits.includes('flier')))+'<small class="detail">Adults race. Wings are required for sky courses. Race stats use each terrain’s specialty, speed and endurance.</small>'));
 }
 function raceView(){if(!race)return training(model());return back('training','Training & races')+'<h1>'+HABITATS[race.habitat].label+' race</h1>'+panel(canvas('race','critter-race',800,320)+'<div class="row spread"><strong>'+esc(race.p.name)+' (you)</strong><strong>'+esc(race.opponent.name)+'</strong></div>'+(race.finished?'<h2>'+ (race.win?'You won!':'Race complete')+'</h2><p>+'+(race.win?30:15)+' XP · +'+(race.win?8:3)+' coins</p><a href="#training" class="button">Train again</a>':'<p class="detail">Race in progress…</p>'))}
 function stopAll(){for(const fn of stop)fn();stop=[]}
 function mount(route,arg){
 const d=model(),motionEnabled=getState().settings.motion!==false,options={motion:motionEnabled};
 const start=(id,p,opts)=>{const c=document.getElementById(id);if(c)stop.push(mountScene(c,p,{...options,...opts}));};
 if(route==='stable'){const owned=d.party.map(pet).filter(Boolean);start('habitat',owned.length?owned:demo,{kind:'habitat',habitat:d.habitat})}
 if(route==='wild'||route==='catch')start('wild',wild,{kind:'habitat',habitat:d.habitat});
 if(route==='critter'||route==='horse'){const p=pet(arg);if(p)start('detail',[p],{mode:motion});}
 if(route==='hybrids')start('hybrid',[{...testChild,stage:testStage}],{mode:motion,debug});
 if(route==='race'||route==='course'||route==='results')if(race){
 if(race.finished){start('race',[race.p,race.opponent],{kind:'race',habitat:race.habitat,motion:false,duration:1,speeds:race.speeds,raceMode:HABITATS[race.habitat].domain==='Sky'?'fly':HABITATS[race.habitat].domain==='Sea'?'swim':'run'})}
 else start('race',[race.p,race.opponent],{kind:'race',habitat:race.habitat,duration:9000,speeds:race.speeds,raceMode:HABITATS[race.habitat].domain==='Sky'?'fly':HABITATS[race.habitat].domain==='Sea'?'swim':'run',done:()=>{if(!race||race.finished)return;race.finished=true;race.p.xp+=race.win?30:15;getState().coins+=race.win?8:3;if(race.win)d.raceWins++;save();render()}})
 }
 for(const c of app.querySelectorAll('[data-thumb]')){const p=thumbs.get(c.dataset.thumb);if(p)drawThumbnail(c,p).catch(()=>{})}
 }
 function view(route,arg){
 stopAll();thumbs.clear();
 const d=model();
 if(advance(d))save();
 switch(route){
 case 'stable':return renderHome(d);
 case 'herd':return herd(d);
 case 'critter':case 'horse':return detail(pet(arg),d);
 case 'breed':return breeding(d);
 case 'hatchery':return hatchery(d);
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
 case 'adopt':if(!d.adopted){starter.forEach(t=>addPet(d,founder(t)));d.adopted=true;tell('Your starter pair has arrived!')}break;
 case 'motion':motion=b.dataset.mode;break;
 case 'feed':if(!p||s.treats<1)throw Error('You need a treat.');feed(d,p);s.treats--;tell('Fed '+p.name);break;
 case 'party':if(!p)return;if(d.party.includes(p.id)){d.party=d.party.filter(id=>id!==p.id);if(d.active===p.id)d.active=d.party[0]||null}else{if(d.party.length>=PARTY)throw Error('Your party is full.');d.party.push(p.id);d.active??=p.id}break;
 case 'active':d.active=p.id;break;
 case 'release':if(!p||!confirm('Set '+p.name+' free?'))return;d.pets=d.pets.filter(x=>x!==p);d.party=d.party.filter(id=>id!==p.id);if(d.active===p.id)d.active=d.party[0]||null;save();return open('herd');
 case 'breed':breedEgg(d,pet(parents[0]),pet(parents[1]));save();tell('Egg placed in the hatchery.');return open('hatchery');
 case 'hatch':{const h=hatch(d,b.dataset.id);save();tell(h.name+' hatched!');return open('critter/'+h.id)}
 case 'wild-reroll':wild=[];break;
 case 'catch':{const f=wild.find(x=>x.id===b.dataset.id);if(!f||s.treats<1)throw Error('You need a treat.');s.treats--;addPet(d,f);wild=wild.filter(x=>x!==f);tell(f.name+' joined your collection.');break}
 case 'test-parent-toggle':{const i=+b.dataset.index,t=b.dataset.trait,q=testParents[i],ts=TRAITS.filter(x=>x===t?!q.traits.includes(x):q.traits.includes(x));if(ts.length){q.traits=ts;Object.assign(q,randomCoat(ts));testChild=childOf(...testParents);flag=false;manualTest=false}break}
 case 'test-offspring-toggle':{const t=b.dataset.trait,ts=TRAITS.filter(x=>x===t?!testChild.traits.includes(x):testChild.traits.includes(x));if(ts.length){testChild={...testChild,traits:ts};flag=false;manualTest=true}break}
 case 'test-random-coat':Object.assign(testChild,randomCoat(testChild.traits));flag=false;manualTest=true;break;
 case 'test-random-parent':testParents[+b.dataset.index]=randomTestParent();testChild=childOf(...testParents);flag=false;manualTest=false;break;
 case 'test-child':testChild=childOf(...testParents);flag=false;manualTest=false;break;
 case 'random-all':testParents=[randomTestParent(),randomTestParent()];testChild=childOf(...testParents);flag=false;manualTest=false;break;
 case 'debug':debug=!debug;break;
 case 'flag':flag=true;d.flags.unshift({...testChild,stage:testStage,motion,at:Date.now()});d.flags=d.flags.slice(0,20);break;
 case 'train':{const q=active();if(!q)return;train(q,raceFocus);tell('+1 '+STAT_LABELS[raceFocus]+' · +10 XP');break}
 case 'race-start':{const q=active();if(!q||q.stage!=='adult')return;const h=HABITATS[raceHabitat];if(h.domain==='Sky'&&!q.traits.includes('flier'))return;const opp=founder(h.types[0]);const score=x=>{const st=stats(x);return st[h.stat]*.62+st.speed*.15+st.endurance*.23};const relative=Math.min(1.5,Math.max(.72,score(q)/Math.max(1,score(opp))));race={p:q,opponent:opp,habitat:raceHabitat,win:relative>=1,speeds:[1,relative],finished:false};return open('race')}
 default:return;
 }
 save();render();
 }catch(err){tell(err.message)}
 }
 function eventChange(e){
 const el=e.target,k=el.dataset.critterField;if(!k)return;const d=model(),v=el.value;
 if(k==='habitat'||k==='wild-habitat'){d.habitat=v;wild=[]}
 else if(k.startsWith('starter'))starter[+k.slice(-1)]=v;
 else if(k.startsWith('parent'))parents[+k.slice(-1)]=v;
 else if(k.startsWith('test-parent-trait')){const i=+k.slice(-1),q=testParents[i],t=TRAITS.filter(x=>x===v?el.checked:q.traits.includes(x));if(t.length){q.traits=t;q.hue=traitHue(t);testChild=childOf(...testParents);flag=false;manualTest=false}}
 else if(k.startsWith('test-parent')){if(v==='mixed')return;testParents[+k.slice(-1)]=founder(v);testChild=childOf(...testParents);flag=false;manualTest=false}
 else if(k.startsWith('parentcoat')||k.startsWith('childcoat')){const parent=k.startsWith('parentcoat'),[prefix,field]=k.split('-'),q=parent?testParents[+prefix.slice(-1)]:testChild;if(q&&['marking','hue','saturation','shade'].includes(field)){q[field]=field==='marking'?v:Number(v);if(parent){testChild=childOf(...testParents);manualTest=false}else manualTest=true;flag=false;expandedCoat=prefix}}
 else if(k==='test-stage')testStage=v;
 else if(k==='trait'){const t=TRAITS.filter(x=>x===v?el.checked:testChild.traits.includes(x));if(t.length){testChild={...testChild,traits:t,hue:traitHue(t)};flag=false;manualTest=true}if(!t.includes('flier')&&motion==='fly')motion='idle'}
 else if(k==='rename'){const p=pet(el.dataset.id);if(p&&v.trim())p.name=v.trim().slice(0,30)}
 else if(k==='race-focus')raceFocus=v;
 else if(k==='race-habitat')raceHabitat=v;
 save();render();
 }
 document.addEventListener('click',eventClick);document.addEventListener('change',eventChange);
 return {view,mount,stop:stopAll,tick(){if(document.hidden)return;const d=model();if(advance(d)){save();if(['stable','herd','critter','horse','breed'].includes(location.hash.slice(1).split('/')[0]))render()}document.querySelectorAll('[data-critter-until]').forEach(node=>{let until=+node.dataset.critterUntil;node.textContent=until<=Date.now()?node.dataset.readyLabel:formatTime(until-Date.now())});document.querySelectorAll('[data-feed-at]').forEach(node=>{node.disabled=+node.dataset.feedAt>Date.now()||getState().treats<1});document.querySelectorAll('[data-hatch-at]').forEach(node=>{if(+node.dataset.hatchAt<=Date.now()){node.disabled=false;node.closest('.egg-slot')?.classList.remove('incubating')}})}};
}
