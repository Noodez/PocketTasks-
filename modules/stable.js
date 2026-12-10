function bookShortcuts(beasts,items){return `<div class="book-shortcuts">${beasts?'<button data-action="bookshortcut" data-id="species"><span>📗</span>Beasts</button>':''}${items?'<button data-action="bookshortcut" data-id="items"><span>📕</span>Items</button>':''}</div>`}
function stableTabs(active){return `<div class="row" style="margin:12px 0"><button class="btn ${active==='stable'?'':'secondary'}" data-action="page" data-page="stable">Stable</button><button class="btn ${active==='shop'?'':'secondary'}" data-action="page" data-page="shop">Shop</button></div>`}
function companionScene(p,{shop=false,large=true,preview=null,position=null,editing=false}={}){return `<div class="${shop?'shop-pet-scene'+(large?' large':''):'pet-scene'}" style="${petBackgroundStyle(p)}">${petAvatar(p,{size:shop?(large?180:110):140,preview,position,editing})}</div>`}
function gearShown(p,n){return p.gearVisibility?.[n]??gearInfo(n)[2]}
function petAvatar(p,{size=100,preview=null,position=null,editing=false,background=false,pose='idle',animated=false}={}){let names=equippedNames(p);if(preview&&!names.includes(preview)){if(gearInfo(preview)[1]==='accessory')names=names.filter(n=>n!==p.equipped);names.push(preview)}let i=p.id??s.pets.indexOf(p);return `<span class="shared-avatar" style="width:${size}px;height:${size}px;font-size:${size}px;${background?petBackgroundStyle(p):''}"><span class="shared-avatar-body">${petArt(i,pose,animated)}</span>${names.filter(n=>gearShown(p,n)||(editing&&n===preview)).map(n=>{let it=catalog.find(x=>x[0]===n),q=n===preview&&position?position:p.positions?.[n]||{x:50,y:42,scale:100};return it?`<span class="shared-avatar-gear" ${editing&&n===preview?'id="fitting-accessory"':''} style="left:${q.x}%;top:${q.y}%;font-size:${q.scale*.0035}em;transform:translate(-50%,-50%) rotate(${q.rotation||0}deg)">${gearArt(n)}</span>`:''}).join('')}</span>`}
function unlocked(i){return s.unlockOrder.includes(i)}
function syncUnlocks(){/* Pets are unlocked only through a deliberate purchase. */}
function adoptionOffers(existing,owned,previous=[]){
  if(owned.length>=stableCapacity)return [];
  const available=collectibleSpecies.filter(i=>!owned.includes(i));
  const choices=[...new Set(existing)].filter(i=>available.includes(i)).slice(0,starterChoiceCount);
  while(choices.length<Math.min(starterChoiceCount,available.length)){
    choices.push(weightedSpecies(preferNewOffers(available.filter(i=>!choices.includes(i)),previous),'starter'));
  }
  return choices;
}
function openAdoption(){
  if(!s.started||s.unlockOrder.length>=stableCapacity)return;
  s.adoptionChoices=adoptionOffers(s.adoptionChoices,s.unlockOrder);
  page='adoption';
  save();
  render();
  window.scrollTo(0,0);
}
function adoptPup(species){
  if(!s.started||s.unlockOrder.length>=stableCapacity||unlocked(species)||
     !collectibleSpecies.includes(species)||!s.adoptionChoices.includes(species))return;
  s.unlockOrder.push(species);
  s.adoptionChoices=adoptionOffers(s.adoptionChoices,s.unlockOrder);
  if(s.unlockOrder.length>=stableCapacity)page='stable';
  save();
  render();
  toast(animals[species][2]+' joined your team!');
}
function setPetFree(species){
  if(page!=='stable'||raceState?.running||trainingGame?.running||
     s.unlockOrder.length<2||!unlocked(species))return false;
  const pet=s.pets[species];
  if(!confirm(`Set ${pet.name} free? Their training, wins, and gear will leave with them. You can adopt another pet of this species later.`))return false;
  s.unlockOrder=s.unlockOrder.filter(id=>id!==species);
  if(s.active===species)s.active=s.unlockOrder[0];
  s.pets[species]=newPet(animals[species],species);
  s.adoptionChoices=adoptionOffers(s.adoptionChoices,s.unlockOrder);
  save();
  render();
  toast(`${pet.name} was set free.`);
  return true;
}
function rerollPupOffers(){
  const starter=s.starterReintro||(!s.started&&page==='start');
  const adoption=s.started&&page==='adoption'&&s.unlockOrder.length<stableCapacity;
  if(!starter&&!adoption)return;
  for(const species of collectibleSpecies){
    const pet=s.pets[species];
    if(unlocked(species)||(s.started&&s.active===species)||pet.xp>0||pet.owned?.length||
       statNames.some(stat=>pet.training?.[stat]>0||pet.skillLevels?.[stat]>1||pet.skillXP?.[stat]>0))continue;
    pet.rarity=rollPetRarity();
    pet.genetics=rollGenetics(species,pet.rarity);
  }
  if(s.starterReintro){
    s.starterChoices=returningStarterRoll([],s.unlockOrder,s.starterChoices);
  }else if(starter){
    s.starterChoices=starterRoll([],s.pets,s.starterChoices);
  }else{
    s.adoptionChoices=adoptionOffers([],s.unlockOrder,s.adoptionChoices);
  }
  save();
  render();
  document.querySelector('[data-action="rerollpups"]')?.focus({preventScroll:true});
  toast('New pups are available!');
}
function rerollPupsButton(){
  return '<button type="button" class="btn secondary pup-reroll" data-action="rerollpups">Reroll pups</button>';
}
function pupChoice(i,action,label){
  const species=animals[i][2];
  const coat=petCoatName(i);
  return `<button class="starter-choice" data-action="${action}" data-id="${i}">
    <span class="starter-emoji">${petArt(i)}</span><strong>${species}</strong>
    ${rarityBadge(i)}${coat?`<span class="hint">${esc(coat)} coat</span>`:''}<span class="hint">${pupDescriptions[species]}</span><span>${label}</span></button>`;
}
function renderAdoption(){
  const choices=s.adoptionChoices;
  return `<section class="welcome panel"><div class="section-heading">
    <h2>Adoption room</h2><span class="chip">${s.unlockOrder.length} / ${stableCapacity} pets</span>
    </div>${choices.length?`<p>Choose a pup to join your team. Adoption is free.</p>${rerollPupsButton()}<div class="starter-grid">${choices.map(i=>pupChoice(i,'adoptpup','Adopt this pup')).join('')}</div>`:'<p>Your team is full.</p>'}
    <button class="btn secondary" data-action="page" data-page="stable">Back to stable</button></section>`;
}
function stableText(){let p=s.pets[s.active];return `${p.name} · Lv ${level(p.xp)}`}
function accessoryOnPet(p,kind=''){return equippedNames(p).filter(n=>gearInfo(n)[2]).map(n=>{let item=catalog.find(x=>x[0]===n);if(!item)return '';let pos=p.positions?.[n]||{x:50,y:42,scale:100};return `<span class="fitted-gear ${kind}" style="left:${pos.x}%;top:${pos.y}%;font-size:${pos.scale*.24}px;transform:translate(-50%,-50%) rotate(${pos.rotation||0}deg)">${gearArt(n)}</span>`}).join('')}
function petView(){let p=s.pets[s.active],lv=level(p.xp),part=p.xp-levelStart(lv),need=levelEnd(lv)-levelStart(lv),a=animals[s.active],access=catalog.find(x=>x[0]===p.equipped);return `<section class="hero">${companionScene(p)}<div class="pet-info"><h1>${esc(p.name)} <span style="font-size:17px">${a[1]}</span></h1><p>${a[2]} · Your task companion ${rarityBadge(s.active)}</p><div class="stats"><span class="chip">⭐ Level ${lv}</span><span class="chip">🪙 ${s.coins} coins</span><span class="chip">🏅 Trainer Lv ${level(s.globalXP)}</span></div><div class="bar-row"><span>⚡ Energy</span><span>${Math.floor(p.energy)}/${maxEnergy(p)}</span></div><div class="track"><div class="fill" style="width:${p.energy/maxEnergy(p)*100}%"></div></div><div class="bar-row"><span>✨ Experience</span><span>${part}/${need} XP</span></div><div class="track"><div class="fill xp" style="width:${pct(part,need)}%"></div></div><p class="hint" style="margin-top:12px">Complete tasks to earn XP, heal your pet, and collect coins.</p></div></section>`}
const stableSortOptions=[
  ['book','Bestiary order'],['hatch','Arrival order'],
  ['level-desc','Level (highest first)'],['level-asc','Level (lowest first)'],
];
function stableTeamOrder(sort){
  const order=[...s.unlockOrder];
  if(sort==='hatch')return order;
  if(sort==='level-desc')return order.sort((a,b)=>s.pets[b].xp-s.pets[a].xp);
  if(sort==='level-asc')return order.sort((a,b)=>s.pets[a].xp-s.pets[b].xp);
  return order.sort((a,b)=>rarityOrder(a)-rarityOrder(b)||(a===6?1:b===6?-1:a-b));
}
function renderStable(){
  const savedSort=localStorage.getItem('ps_stable_sort');
  const sort=stableSortOptions.some(([key])=>key===savedSort)?savedSort:'book';
  const order=stableTeamOrder(sort);
  const full=order.length>=stableCapacity;
  const teamCount=order.length>stableCapacity?`${order.length} pets · Team full`:`${order.length} / ${stableCapacity} pets`;
  return `<div class="section-heading"><h2>Your stable</h2>${bookShortcuts(true,true)}</div>
    ${petView()}${petSkillSheet(s.pets[s.active])}
    <div class="section-heading"><h2>🏡 Your team</h2><span class="chip">${teamCount}</span></div>
    <div class="row"><select id="stable-sort" aria-label="Sort pets" class="btn secondary small">${stableSortOptions.map(([key,label])=>`<option value="${key}" ${sort===key?'selected':''}>${label}</option>`).join('')}</select>
    ${full?'<span class="hint">Your team is full.</span>':'<button class="btn" data-action="openadoption">Adopt a pup</button>'}</div>
    ${order.length===1?'<p class="hint">Adopt a second pet before setting your only companion free.</p>':''}
    <div class="grid2">${order.map(i=>{
      const p=s.pets[i], active=s.active===i;
      return `<div class="petcard ${active?'active':''}"><span class="figure">${petArt(i)}</span>
        <h3>${esc(p.name)}</h3>${rarityBadge(i)}${petSkillSheet(p)}
        <p>${animals[i][2]} · Lv ${level(p.xp)} · ❤️ ${p.hp}</p>
        <button class="btn small ${active?'secondary':''}" data-action="choosepet" data-id="${i}">${active?'Current pet':'Choose pet'}</button>
        <button class="btn secondary small" data-action="renamepet" data-id="${i}" style="margin-left:4px">✏️</button>
        ${order.length>1?`<button class="btn secondary small" data-action="setpetfree" data-id="${i}" aria-label="Set ${attr(p.name)} free">Set free</button>`:''}</div>`;
    }).join('')}</div>`;
}
function renderStart(){
  const returning=s.starterReintro;
  const heading=returning?'Choose your companion':'Adopt your first pup';
  const intro=returning
    ? 'Choose a pup to receive your active pet’s earned XP and training. Your team and player progress stay in your save.'
    : 'Choose one of these four pups to start your team. You can adopt up to six altogether.';
  return `<section class="welcome panel"><h1>${heading}</h1><p>${intro}</p>${rerollPupsButton()}
    <div class="starter-grid">${s.starterChoices.map(i=>pupChoice(i,'pickstarter','Choose this pup')).join('')}</div></section>`;
}

function creditPreviousCompanion(target,previous){
  target.xp=Math.max(target.xp||0,previous.xp||0);
  for(const stat of statNames){
    const earned=previous.training[stat]||0;
    if(earned>target.training[stat]){
      target.training[stat]=earned;
      target.trainingXP[stat]=previous.trainingXP[stat]||0;
    }else if(earned===target.training[stat]){
      target.trainingXP[stat]=Math.max(target.trainingXP[stat]||0,previous.trainingXP[stat]||0);
    }
    const level=previous.skillLevels[stat]||1;
    if(level>target.skillLevels[stat]){
      target.skillLevels[stat]=level;
      target.skillXP[stat]=previous.skillXP[stat]||0;
    }else if(level===target.skillLevels[stat]){
      target.skillXP[stat]=Math.max(target.skillXP[stat]||0,previous.skillXP[stat]||0);
    }
  }
}
function startingStatRanges(species,rarity){
  const boost=2*rarity;
  return (speciesRanges[species]||speciesRanges[0]).map(
    ([floor,ceiling])=>[Math.min(100,floor+boost),Math.min(100,ceiling+boost)]
  );
}
function rollGenetics(species,rarity=speciesTier[species]??0){
  const ranges=startingStatRanges(species,rarity);
  return Object.fromEntries(statNames.map((key,j)=>{
    const [floor,ceiling]=ranges[j];
    return [key,floor+Math.floor(Math.random()*(ceiling-floor+1))];
  }));
}
function effectiveStat(i,k){let p=s.pets[i];return (p.genetics?.[k]||50)+(p.training?.[k]||0)*3+(Math.max(1,p.skillLevels?.[k]||1)-1)*5+gearBonus(p,k)}
function skillNeed(lv){return Math.round(100*Math.pow(1.22,Math.max(0,lv-1)))}
function skillCap(){return Math.max(2,level(s.globalXP)*2)}
function purchaseFeed(p,kind,quote){
  if(!['snack','meal','full'].includes(kind))return null;
  const q=quote||feedQuote(p,kind);
  if(!q.gain){toast('Already full!');return null}
  if(s.coins<q.cost){toast('Not enough coins');return null}
  s.coins-=q.cost;
  p.energy=Math.min(maxEnergy(p),p.energy+q.gain);
  p.feedConsumed=Math.round(((p.feedConsumed||0)+q.pounds)*100)/100;
  p.lastEnergy=Date.now();
  save();
  return q;
}
function foodButtons(p,action='feed'){
  return `<div class="feed-options">${[['snack','Snack'],['meal','Meal'],['full','Full']].map(([kind,label])=>{
    const q=feedQuote(p,kind);
    return `<button class="btn secondary small" data-action="${action}" data-food="${kind}" ${!q.gain||s.coins<q.cost?'disabled':''}>${label}<br>${q.pounds} lb<br>${q.cost} 🪙</button>`;
  }).join('')}</div>`;
}
function foodPanel(){
  const p=s.pets[s.active];
  return `<div class="panel"><h3>🌾 Feed market · Town ${s.area}</h3><div class="row" style="margin-bottom:12px"><span>🪙 ${feedPrice()} / lb</span><span class="hint">Lifetime: ${p.feedConsumed||0} lb</span></div>${foodButtons(p)}</div>`;
}

const skillAbbr={speed:'Sp',swim:'Sw',climb:'Cl',endure:'En',recover:'Rc'};
const skillLabels={speed:'🏃 Speed',swim:'🏊 Swim',climb:'🧗 Climb',endure:'⚡ Endure',recover:'💨 Recover'};
function skillBar(p,k,mini=false,miniLabel=skillAbbr[k]){let lv=p.skillLevels?.[k]||1,earned=p.skillXP?.[k]||0,need=skillNeed(lv),cap=skillCap();return mini?`<div class="skill-mini" title="${skillLabels[k]} · level ${lv}"><b>${miniLabel} ${lv}</b><div class="track"><div class="fill xp" style="width:${lv>=cap?100:pct(earned,need)}%"></div></div><small>${lv>=cap?'MAX':earned+'/'+need}</small></div>`:`<div class="skill-card"><div class="row"><strong>${skillLabels[k]} · Lv ${lv}</strong><span class="tiny">${lv>=cap?'Level cap':earned+' / '+need+' XP'}</span></div><div class="track"><div class="fill xp" style="width:${lv>=cap?100:pct(earned,need)}%"></div></div><span class="hint">Training bonus: +${p.training?.[k]||0} · Natural ability: ${p.genetics?.[k]||0}</span></div>`}
function petSkillSheet(p){return `<div class="skill-sheet">${statNames.map(k=>skillBar(p,k,true)).join('')}</div>`}
