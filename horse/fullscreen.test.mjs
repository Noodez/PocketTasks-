import assert from 'node:assert/strict';
import {createFullscreenController,fullscreenButton} from './fullscreen.js';
function mock(native){
 const listeners={},classes=new Set(),attrs={},button={dataset:{screen:'race'},textContent:'',setAttribute:(k,v)=>attrs[k]=v};
 let visible=true,natives=0,exits=0;
 const doc={body:{classList:{toggle:(k,b)=>b?classes.add(k):classes.delete(k)}},documentElement:{},fullscreenElement:null,
 querySelectorAll:()=>visible?[button]:[],querySelector:()=>visible?button:null,addEventListener:(k,v)=>{listeners[k]=v}};
 if(native){doc.documentElement.requestFullscreen=async()=>{natives++;doc.fullscreenElement=doc.documentElement;listeners.fullscreenchange()};
 doc.exitFullscreen=async()=>{exits++;doc.fullscreenElement=null;listeners.fullscreenchange()};}
 return {doc,classes,button,attrs,listeners,hide:()=>visible=false,natives:()=>natives,exits:()=>exits};
}
assert(fullscreenButton('maze').includes('data-screen="maze"'));
for(const native of [true,false]){
 const m=mock(native),screen=createFullscreenController(m.doc);
 screen.toggle('race');await Promise.resolve();
 assert.equal(screen.mode,'race');assert(m.classes.has('immersive-race'));assert.equal(m.attrs['aria-pressed'],'true');
 if(native){assert.equal(m.natives(),1);assert.equal(m.doc.fullscreenElement,m.doc.documentElement)}
 // Re-render and route-stable results preserve fullscreen mode.
 screen.sync();assert.equal(screen.mode,'race');assert.equal(m.natives(),native?1:0);
 screen.toggle('race');assert.equal(screen.mode,'');assert(!m.classes.has('game-immersive'));assert.equal(m.attrs['aria-pressed'],'false');
 assert.equal(m.exits(),native?1:0);
 screen.toggle('race');await Promise.resolve();m.hide();screen.sync();assert.equal(screen.mode,'');
}
const m=mock(true),screen=createFullscreenController(m.doc);screen.toggle('race');await Promise.resolve();
m.doc.fullscreenElement=null;m.listeners.fullscreenchange();assert.equal(screen.mode,'');assert(!m.classes.has('game-immersive'));
console.log('PASS native and CSS-only fullscreen toggles, rerender persistence, exit and navigation cleanup.');

// Separate race entry and exit buttons, including the fixed footer exit on rerender.
assert(fullscreenButton('race','exit').includes('hidden'));
assert(fullscreenButton('race','exit').includes('fullscreen-exit'));
const footer={dataset:{screen:'race',placement:'exit'},textContent:'',hidden:true,setAttribute(){}};
const entry={dataset:{screen:'race',placement:'entry'},textContent:'',hidden:false,setAttribute(){}};
const n=mock(false);n.doc.querySelectorAll=()=>[entry,footer];const separate=createFullscreenController(n.doc);
separate.sync();assert(!entry.hidden&&footer.hidden);
separate.toggle('race');assert(entry.hidden&&!footer.hidden);
separate.sync();assert(entry.hidden&&!footer.hidden);
separate.toggle('race');assert(!entry.hidden&&footer.hidden);
console.log('PASS separate race entry and always-reachable exit controls.');

// Site mode survives navigation and independent focused playfields, with one native request.
for(const native of [true,false]){
 const m=mock(native),make=(screen,placement)=>({dataset:{screen,placement},hidden:false,textContent:'',setAttribute(){}});
 const siteEntry=make('site','site-entry'),siteExit=make('site','site-exit');
 let routeButtons=[];
 m.doc.querySelectorAll=()=>[siteEntry,siteExit,...routeButtons];
 const s=createFullscreenController(m.doc);
 s.sync();assert(!siteEntry.hidden&&siteExit.hidden);
 s.toggle('site');await Promise.resolve();
 assert.equal(s.mode,'site');assert(s.site);assert(m.classes.has('site-fullscreen'));assert(!m.classes.has('game-immersive'));assert(siteEntry.hidden&&!siteExit.hidden);
 for(const kind of ['race','maze','game']){
  const entry=make(kind,'entry'),exit=make(kind,'exit');
  routeButtons=[entry,exit];s.sync();assert(!entry.hidden&&exit.hidden);
  s.toggle(kind);assert.equal(s.mode,kind);assert(s.site);assert(m.classes.has('site-fullscreen')&&m.classes.has('game-immersive'));assert(entry.hidden&&!exit.hidden);
  s.sync();assert.equal(m.natives(),native?1:0);
  s.toggle(kind);assert.equal(s.mode,'site');assert(!m.classes.has('game-immersive'));assert(!entry.hidden&&exit.hidden);assert.equal(m.exits(),0);
  s.toggle(kind);routeButtons=[];s.sync();assert.equal(s.mode,'site');assert(!m.classes.has('game-immersive'));
 }
 s.toggle('site');assert(!s.site);assert.equal(s.mode,'');assert.equal(m.exits(),native?1:0);
 routeButtons=[make('game','entry'),make('game','exit')];s.toggle('game');await Promise.resolve();assert(!s.site&&s.mode==='game');
 s.toggle('game');assert.equal(s.mode,'');assert(!m.classes.has('game-immersive'));
}
console.log('PASS independent site fullscreen, focused race/maze/game modes, route persistence, nested exits and native/CSS fallback.');
