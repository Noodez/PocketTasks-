// The document stays fullscreen across innerHTML updates. No race or game is remounted by a toggle.
export function fullscreenButton(kind){
 return '<button type="button" class="secondary small fullscreen-toggle" data-action="fullscreen-toggle" data-screen="'+kind+'" aria-pressed="false">⛶ Full screen</button>';
}
export function createFullscreenController(doc){
 let mode='',native=false,serial=0;
 const repaint=()=>{
  doc.body.classList.toggle('game-immersive',!!mode);
  for(const kind of ['maze','race'])doc.body.classList.toggle('immersive-'+kind,mode===kind);
  doc.querySelectorAll('[data-action="fullscreen-toggle"]').forEach(b=>{
   const on=b.dataset.screen===mode;b.setAttribute('aria-pressed',String(on));b.textContent=on?'↙ Exit full screen':'⛶ Full screen';
  });
 };
 function leave(){
  const wasNative=native;mode='';native=false;++serial;repaint();
  if(wasNative&&doc.fullscreenElement===doc.documentElement)try{Promise.resolve(doc.exitFullscreen?.()).catch(()=>{})}catch{}
 }
 function sync(){
  if(mode&&!doc.querySelector('[data-action="fullscreen-toggle"][data-screen="'+mode+'"]'))leave();
  else repaint();
 }
 function toggle(kind){
  if(!['race','maze'].includes(kind)||!doc.querySelector('[data-action="fullscreen-toggle"][data-screen="'+kind+'"]'))return;
  if(mode===kind){leave();return}
  mode=kind;native=false;const ticket=++serial;repaint();
  if(doc.fullscreenElement===doc.documentElement){native=true;return}
  if(doc.documentElement.requestFullscreen){
   try{Promise.resolve(doc.documentElement.requestFullscreen()).then(()=>{
    if(ticket!==serial){if(!mode&&doc.fullscreenElement===doc.documentElement)Promise.resolve(doc.exitFullscreen?.()).catch(()=>{});return}
    if(doc.fullscreenElement===doc.documentElement)native=true;
   }).catch(()=>{/* CSS immersive view remains available. */})}catch{}
  }
 }
 doc.addEventListener('fullscreenchange',()=>{
  if(mode&&doc.fullscreenElement===doc.documentElement)native=true;
  else if(mode&&native&&!doc.fullscreenElement){mode='';native=false;++serial;repaint()}
 });
 doc.addEventListener('keydown',e=>{if(mode&&e.key==='Escape'){e.preventDefault();leave()}});
 return {toggle,sync,leave,get mode(){return mode}};
}
