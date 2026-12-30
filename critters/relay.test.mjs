import assert from 'node:assert/strict';
import * as M from './model.js';
import * as R from './racing2.js';
import {freshCreatureSave} from './save.js';

const s=freshCreatureSave(),d=s.critters;s.player.completed=500;
const party=['runner','swimmer','flier'].map(t=>M.addPet(d,M.founder(t,()=>.5)));
const seed=12892;
for(const p of party)p.xp=M.xpForLevel(30);
for(const size of [1,2,3]){
 const roster=party.slice(0,size),race=M.makeRace(d,roster.map(p=>p.id),'meadow',()=>.5,100,seed);
 assert.equal(race.teams.length,3);assert.equal(race.entries.length,size*3);
 assert.equal(race.plan.legs.length,size);
 assert.deepEqual(race.plan.legs.map(x=>x.habitat),R.relayTerrains('meadow',size,seed));
 assert.equal(race.plan.legs.length,new Set(race.plan.legs.map(x=>R.TERRAINS[x.habitat].domain)).size);
 assert.equal(race.plan.distance,race.plan.legs.reduce((sum,l)=>sum+l.plan.distance,0));
 assert.equal(race.level,M.averageLevel(roster.map(p=>M.level(p,100))));
 for(const team of race.teams){
   assert.equal(team.entries.length,size);
   assert.equal(team.finishMs,team.entries.reduce((sum,e)=>sum+e.finishMs+e.handoffMs,0));
   assert.equal(team.entries[0].startMs,0);
   assert.equal(team.entries.at(-1).endMs,team.finishMs);
   assert.equal(R.relayFrame(team,0).sample.distance,0);
   assert.equal(R.relayFrame(team,team.finishMs).sample.distance,race.plan.distance);
   assert(R.relayFrame(team,team.finishMs).finished);
   for(let i=0;i<size;i++){
     const e=team.entries[i],l=race.plan.legs[i];
     assert.equal(e.habitat,l.habitat);
     assert.equal(e.legFrom,l.from);
     assert(e.timeline.parts.every(p=>p.terrain===l.habitat&&p.from>=0&&p.to<=l.plan.distance));
     assert.equal(e.timeline.parts.at(-1).to,l.plan.distance);
     if(i){
       const last=team.entries[i-1];
       assert.equal(e.startMs-last.endMs,e.handoffMs);assert.equal(e.handoffMs,M.handoffTime(last.p,e.p));assert(e.handoffMs>=180&&e.handoffMs<=1100);
       const handoff=R.relayFrame(team,last.endMs+1);
       assert(handoff.handoff);assert.equal(handoff.entry,last);assert.equal(handoff.next,e);assert.equal(handoff.sample.distance,l.from);
       const start=R.relayFrame(team,e.startMs);
       assert(!start.handoff);assert.equal(start.entry,e);assert.equal(start.sample.distance,l.from);
     }
   }
   for(let t=0,prev=0;t<=team.finishMs;t+=113){
     const distance=R.relayFrame(team,t).sample.distance;assert(distance+1e-6>=prev);prev=distance;
   }
 }
 assert.equal(race.duration,Math.max(...race.teams.map(t=>t.finishMs)));
 assert.equal(race.playerMs,race.teams[0].finishMs);assert.equal(race.rivalMs,Math.min(...race.teams.slice(1).map(t=>t.finishMs)));
 assert.equal(race.outcome,race.playerMs===race.rivalMs?'draw':race.playerMs<race.rivalMs?'win':'loss');
 assert(M.completeRace(s,race));assert(!M.completeRace(s,race));
 assert(race.entries.filter(e=>e.team==='you').every(e=>e.earned));
}
console.log('PASS three teams, preview equality, unique terrain domains, cumulative relay clock, exact handoffs, monotonic progress, three-team results, individual payouts.');

for(const round of [1,16,31,46,61,100]){
 const plan=R.coursePlan('highlands',{training:true,round,raceLevel:50,skill:'jump',rng:()=>.5});
 const visible=R.visibleObstacles(plan,0,plan.distance,10000);
 assert(visible.length>=8);
 const e=R.buildTimeline(party[0],M.stats(party[0]),plan,1,0,'jump',50);
 const jumps=e.parts.filter(p=>R.isJump(p.kind));
 assert.equal(jumps.length,visible.length);
 assert(jumps.every(p=>p.from===p.obstacle.position-R.jumpHalf(p.obstacle)&&p.to===p.obstacle.position+R.jumpHalf(p.obstacle)));
 for(const p of jumps){
   const o=p.obstacle;
   assert(Math.abs(R.jumpLift(o,0))<1e-7&&Math.abs(R.jumpLift(o,1))<1e-7);
   if(o.type==='combination'){
     assert(R.jumpLift(o,.25)>o.height&&R.jumpLift(o,.75)>o.height);
     assert(Math.abs(R.jumpLift(o,.5))<1e-7);
   }else assert(R.jumpLift(o,.5)>(o.height||0));
 }
}
console.log('PASS jump geometry: full takeoff and landing on both sides, two separate combination peaks, larger obstacle spacing and ground-level endpoints.');

// UI preview and roster swapping: no real saves.
globalThis.window=globalThis;globalThis.location={hash:'#training'};
const listeners={};
globalThis.document={addEventListener:(t,f)=>listeners[t]=f,getElementById:id=>id==='race'?{id}:null,querySelectorAll:()=>[],hidden:false};
const {createCritterUI}=await import('./ui.js');
let ui,route='training',html='',scene,pets;
const render=()=>{html=ui.view(route);ui.mount(route)};
ui=createCritterUI({app:{querySelectorAll:()=>[]},getState:()=>s,save(){},render,open:r=>{route=r;render()},tell:m=>{throw Error(m)},scene:(c,p,o)=>{scene=o;pets=p;return()=>{}}});
const click=(action,data={})=>listeners.click({target:{closest:()=>({disabled:false,dataset:{critterAction:action,...data}})}});
render();click('race-size',{size:'3'});assert(html.includes('Leg 1')&&html.includes('Leg 2')&&html.includes('Leg 3'));
listeners.change({target:{dataset:{critterField:'racer-0'},value:party[1].id}});
click('race-start');
assert.equal(pets.length,3);assert.equal(scene.session.teams[0].entries[0].p.id,party[1].id);
assert.equal((html.match(/data-race-marker=/g)||[]).length,3);
assert(html.includes('3 teams')&&html.includes('Trio relay'));
scene.done();assert(html.includes('Rival team 1')&&html.includes('Rival team 2')&&html.includes('relay-results'));
console.log('PASS terrain/obstacle lineup preview, swap assigned racers, three lanes and markers, relay results UI.');
// Dense non-jump courses also preserve each obstacle's complete arc, including
// high-round sections that would previously split jumps at a terrain boundary.
for(const round of [1,9,31,61,100])for(let seed=0;seed<20;seed++){
 const plan=R.coursePlan('meadow',{training:true,round,raceLevel:5,skill:'acceleration',rng:()=>seed/20});
 const tl=R.buildTimeline(party[0],M.stats(party[0]),plan,1,0,'acceleration',5);
 for(const p of tl.parts.filter(x=>R.isJump(x.kind))){
   assert(Math.abs(p.from-p.obstacle.position+R.jumpHalf(p.obstacle))<1e-6);
   assert(Math.abs(p.to-p.obstacle.position-R.jumpHalf(p.obstacle))<1e-6);
 }
}
const {raceLaneHeight}=await import('./scene.js');
assert(raceLaneHeight([{p:{stage:'ascended'}}],{raceLevel:100})>raceLaneHeight([{p:{stage:'adult'}}],{raceLevel:5}));
console.log('PASS dense late-round obstacle alignment and extra lane clearance for evolved racers.');
