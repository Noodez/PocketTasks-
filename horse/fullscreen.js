// Site and focused playfield fullscreen are independent. Native fullscreen stays
// on the document so route changes and toggles never remount a running game.
const focusKinds=['race','maze','game'];
export function fullscreenButton(kind,placement='toggle'){
 const exit=placement==='exit';
 return '<button type="button" class="secondary small fullscreen-toggle'+(exit?' fullscreen-exit':'')+'" data-action="fullscreen-toggle" data-screen="'+kind+'" data-placement="'+placement+'" aria-pressed="false"'+(exit?' hidden aria-label="Exit full screen"':'')+'>'+(exit?'↙ Exit full screen':kind==='site'?'⛶ Full screen website':'⛶ Full screen')+'</button>';
}
export function createFullscreenController(doc){
 let site=false,focus='',native=false,serial=0,pending=false;
 const buttons=()=>Array.from(doc.querySelectorAll('[data-action="fullscreen-toggle"]'));
 const has=kind=>buttons().some(b=>b.dataset.screen===kind);
 const active=()=>site||!!focus;
 const repaint=()=>{
  doc.body.classList.toggle('site-fullscreen',site);
  doc.body.classList.toggle('game-immersive',!!focus);
  for(const kind of focusKinds)doc.body.classList.toggle('immersive-'+kind,focus===kind);
  for(const b of buttons()){
   const kind=b.dataset.screen,placement=b.dataset.placement,on=kind==='site'?site:focus===kind;
   b.setAttribute('aria-pressed',String(on));
   if(placement==='site-entry'){b.hidden=site;b.textContent='⛶'}
   else if(placement==='site-exit'){b.hidden=!site;b.textContent='↙'}
   else if(placement==='entry'){b.hidden=on;b.textContent='⛶ Full screen'}
   else if(placement==='exit'){
    b.hidden=!on;
    const label=site?'Exit game view':'Exit full screen';
    b.textContent='↙ '+label;b.setAttribute('aria-label',label);
   }else b.textContent=on?(kind==='site'?'↙ Exit website full screen':'↙ Exit full screen'):(kind==='site'?'⛶ Full screen website':'⛶ Full screen');
  }
 };
 function exitNative(){
  if(doc.fullscreenElement===doc.documentElement)try{Promise.resolve(doc.exitFullscreen?.()).catch(()=>{})}catch{}
 }
 function leave(){
  site=false;focus='';native=false;pending=false;++serial;repaint();exitNative();
 }
 function leaveFocus(){
  if(!site){leave();return}
  focus='';repaint(); // Stay native fullscreen and return to website chrome.
 }
 function sync(){
  if(focus&&!has(focus)){leaveFocus();return}
  repaint();
 }
 function enterNative(){
  if(doc.fullscreenElement===doc.documentElement){native=true;return}
  if(pending||!doc.documentElement.requestFullscreen)return;
  pending=true;const ticket=++serial;
  try{Promise.resolve(doc.documentElement.requestFullscreen()).then(()=>{
    if(ticket!==serial){if(!active())exitNative();return}
    pending=false;if(doc.fullscreenElement===doc.documentElement)native=true;
  }).catch(()=>{if(ticket===serial)pending=false;/* CSS immersive view is the fallback. */})}
  catch{pending=false}
 }
 function toggle(kind){
  if(!['site',...focusKinds].includes(kind)||!has(kind))return;
  if(kind==='site'){
    if(site){leave();return}
    site=true;focus='';
  }else{
    if(focus===kind){leaveFocus();return}
    focus=kind;
  }
  repaint();enterNative();
 }
 doc.addEventListener('fullscreenchange',()=>{
  if(active()&&doc.fullscreenElement===doc.documentElement)native=true;
  else if(active()&&native&&!doc.fullscreenElement){site=false;focus='';native=false;pending=false;++serial;repaint()}
 });
 doc.addEventListener('keydown',e=>{if(active()&&e.key==='Escape'){e.preventDefault();leave()}});
 return {toggle,sync,leave,get mode(){return focus||(site?'site':'')},get site(){return site}};
}
