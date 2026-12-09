const phoneApps=[
  ['tasks','Tasks','check','#d6efdb'],['habits','Habits','calendar','#fce5ae'],['rituals','Rituals','repeat','#ebddff'],
  ['quests','Quests','scroll','#ffdecf'],['stable','Stable','house','#cbeee0'],['shop','Shop','bag','#f6dbeb'],
  ['race','Race','flag','#d7e8fa'],['training','Training','speed','#fcdfc3'],['studio','Style','brush','#f6d9f0'],
  ['book','Bestiary','book','#e7e3bc'],['profile','Profile','user','#d9e3fd'],['settings','Settings','gear','#ebe0f5']
];
function phoneTaskType(p=page){return ({tasks:'once',habits:'daily',rituals:'repeat'})[p]}
function phonePageTitle(p){return phoneApps.find(app=>app[0]===p)?.[1]||({adoption:'Adoption',home:'Pocket Stable',start:'Pocket Stable'})[p]||'Pocket Stable'}
function routeFromAddress(){
  const route=window.location.hash.slice(1);
  return route==='home'||route==='adoption'||phoneApps.some(app=>app[0]===route)?route:'home';
}
function rememberPhoneAddress(p,{push=false}={}){
  if(window.location.hash==='#'+p || p==='start')return;
  const location=new URL(window.location.href);
  location.hash=p;
  if(push)history.pushState(null,'',location);
  else history.replaceState(null,'',location);
}
function launchPhoneApp(p){
  if(!s.started||s.starterReintro||p===page)return;
  if(p==='book'){bookReturnPage=page;bookVolume='species';bookSort='rarityAsc';}
  page=rememberPage(p);
  returnPage=p;
  menuOpen='';
  tryOn=null;
  fittingOpen=false;
  rememberPhoneAddress(p,{push:true});
  render();
  window.scrollTo(0,0);
}
function phoneHeader(){
  const atHome=page==='home', label=phonePageTitle(page);
  return `<header class="topbar phone-header">
    ${s.started&&!atHome?`<button type="button" data-action="phoneopen" data-page="home" class="iconbtn phone-back" aria-label="Home">${pixelIcon('back')}</button>`:'<span class="phone-header-spacer"></span>'}
    <div class="brand">${label}<small id="live-clock" role="timer" aria-live="off"></small></div>
    ${s.started?`<button type="button" data-action="phoneopen" data-page="profile" class="iconbtn phone-profile" aria-label="Trainer profile">${pixelIcon('user')}</button>`:
      `<button type="button" data-action="settings" class="iconbtn" aria-label="Settings">${pixelIcon('gear')}</button>`}
  </header>`;
}
function renderPhoneHome(){
  const pet=s.pets[s.active],team=s.unlockOrder.length,energy=Math.floor(pet.energy),maximum=maxEnergy(pet);
  const pending=type=>s.tasks.filter(t=>(t.tutorial||t.type)===type&&due(t)&&!isDone(t)).length;
  return `<section class="phone-home">
    <div class="phone-pet-panel">
      <div class="phone-player-row"><span>${pixelIcon('star')} Trainer Lv ${level(s.globalXP)}</span><span>${pixelIcon('coin')} ${s.coins} coins</span></div>
      <div class="phone-pet-widget">
        <div class="phone-pet-scene" style="${petBackgroundStyle(pet)}">${petAvatar(pet,{size:112})}</div>
        <div class="phone-pet-copy"><span class="phone-eyebrow">Active companion</span><h1>${esc(pet.name)}</h1>
          <p>${animals[s.active][2]} · Lv ${level(pet.xp)}</p>
          <div class="phone-energy"><span>${pixelIcon('speed')} Energy</span><b>${energy}/${maximum}</b></div>
          <div class="track" role="progressbar" aria-label="Pet energy" aria-valuemin="0" aria-valuemax="${maximum}" aria-valuenow="${energy}"><div class="fill" style="width:${pct(energy,maximum)}%"></div></div>
          <button class="btn secondary small" type="button" data-action="phoneopen" data-page="stable">Open stable</button>
        </div>
      </div>
      <div class="phone-team" aria-label="Team of ${team}">
        ${s.unlockOrder.slice(0,6).map(i=>`<button class="phone-team-slot" data-action="choosepet" data-id="${i}" aria-pressed="${i===s.active}" aria-label="Choose ${attr(s.pets[i].name)}" title="${attr(s.pets[i].name)}">${petArt(i)}</button>`).join('')}
        ${Array.from({length:Math.max(0,stableCapacity-team)},()=>'<button class="phone-team-slot empty" data-action="openadoption" aria-label="Adopt a pup"><span>+</span></button>').join('')}
        ${team>6?`<button class="phone-team-slot" data-action="phoneopen" data-page="stable" aria-label="See all ${team} pets">+${team-6}</button>`:''}
      </div>
    </div>
    <nav class="phone-launcher" aria-label="Apps">${phoneApps.map(([id,name,icon,tint])=>{
      const count=phoneTaskType(id)?pending(phoneTaskType(id)):0;
      return `<button class="phone-app-icon" style="--app-color:${tint}" data-action="phoneopen" data-page="${id}" aria-label="${name}${count?', '+count+' due':''}">
        <span class="phone-icon-tile">${pixelIcon(icon)}${count?`<span class="phone-app-count">${Math.min(99,count)}</span>`:''}</span><span>${name}</span>
      </button>`;
    }).join('')}</nav>
  </section>`;
}
function syncActivityDock(){
  const dock=document.getElementById('nav');
  if(dock)dock.inert=!!(raceState?.running||trainingGame?.running);
}
function phoneDock(){
  return `<div class="navinner phone-dock">${[['home','Home','home'],['tasks','Tasks','check'],['stable','Stable','house'],['race','Race','flag']].map(([p,label,icon])=>`
    <button class="navbtn ${page===p?'active':''}" data-action="phoneopen" data-page="${p}" ${page===p?'aria-current="page"':''}><span>${pixelIcon(icon)}</span>${label}</button>`).join('')}</div>`;
}
