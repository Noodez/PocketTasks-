import assert from 'node:assert/strict';
import {freshCreatureSave,loadCreatureSave} from '../critters/save.js';
import {founder,addPet,trainingKeyFor,trainingRound,setTrainingRound,saveTrainingPreferences,trainingPreferences} from '../critters/model.js';
import {racePlaybackRate} from '../critters/racing2.js';
globalThis.window={};globalThis.location={hash:'#training'};
globalThis.confirm=()=>true;
const listeners={};const canvas={};
globalThis.document={
 addEventListener:(name,fn)=>{listeners[name]=fn;},
 getElementById:id=>id==='race'?canvas:null,
 querySelector:()=>null,
 hidden:false
};
const {createCritterUI}=await import('../critters/ui.js');
const state=freshCreatureSave();state.coins=10000;
const a=addPet(state.critters,founder('runner')),b=addPet(state.critters,founder('jumper'));
a.stage=b.stage='adult';a.stageEnd=b.stageEnd=0;
let ui,html='',route='training',sceneOpts,notice='';
const app={querySelector:()=>null,querySelectorAll:()=>[],scrollTop:0};
const render=()=>{const [page,arg]=route.split('/');html=ui.view(page,arg);};
const open=r=>{route=r;location.hash='#'+r;render();};
ui=createCritterUI({app,getState:()=>state,save:()=>{},render,open,tell:m=>{notice=m},scene:(_c,_p,opts)=>{sceneOpts=opts;return ()=>{}}});
const click=(action,dataset={})=>listeners.click({target:{closest:()=>({disabled:false,setAttribute:()=>{},dataset:{critterAction:action,...dataset}})}});
const change=(field,value,checked)=>listeners.change({target:{dataset:{critterField:field},value,checked}});
render();assert.match(html,/race-menu-open/);
click('race-menu-open');assert.match(html,/id="race-menu"/);assert.match(html,/Wallet: 10000 coins/);
click('race-tier',{tier:'circuit2'});click('set-stake',{stake:'5'});assert.match(html,/Entry: 25 coins/);
let coins=state.coins;
click('race-start');assert.equal(route,'race',notice);assert.equal(state.coins,coins-25);assert.match(html,/race-minimap/);assert.match(html,/--lane-color:hsl/);assert.match(html,/Wallet: 9975 coins/);assert.match(html,/Next entry: <strong>5 coins/);click('race-playback');assert.equal(state.critters.raceSettings.playback,2);assert.equal(state.critters.raceSession.playback,2);render();assert(html.includes(racePlaybackRate(state.critters.raceSession)+'× speed'));
click('race-cancel');assert.equal(state.coins,coins);assert.equal(route,'training');
click('race-menu-open');click('race-tier',{tier:'circuit2'});click('race-start');assert.equal(state.critters.raceSession.playback,2);
ui.mount('race');assert(sceneOpts?.done);sceneOpts.done();assert.match(html,/Race again/);assert.match(html,/Net: /);assert.match(html,/Wallet: /);click('full-stats');assert.equal((html.match(/class="trainee-stats"/g)||[]).length,1);assert(!html.split('Rival team 1</h3>')[1].includes('trainee-stats'));const first=state.critters.raceSession.id;
click('race-again');assert.notEqual(state.critters.raceSession.id,first);assert.equal(state.critters.raceSession.stake,1);assert.equal(state.critters.raceSession.playback,2);
state.critters.raceSession.elapsed=4000;coins=state.coins;click('race-cancel');assert.equal(state.coins,coins);
click('race-menu-open');click('race-size',{size:'all'});click('race-tier',{tier:'circuit3'});coins=state.coins;click('race-start');assert.equal(state.coins,coins-15);assert.match(html,/Next entry: <strong>5 coins \(prepaid\)/);ui.mount('race');sceneOpts.done();assert.match(html,/Next creature/);click('batch-next');assert.equal(state.critters.raceSession.playback,2);ui.mount('race');sceneOpts.done();assert.equal(state.critters.raceBatch.results.length,2);assert(state.critters.raceBatch.finished);assert.match(html,/Next party entry: <strong>15 coins/);assert.equal(loadCreatureSave(JSON.parse(JSON.stringify(state))).critters.raceSettings.playback,2);
a.raceQualifications=['1'];b.raceQualifications=['1'];
open('training');click('race-menu-open');click('race-size',{size:'all'});click('race-tier',{tier:'championship1'});assert.match(html,/twice the normal course length/);
coins=state.coins;click('race-start');assert.equal(state.coins,coins-15);const firstChamp=state.critters.raceSession;ui.mount('race');sceneOpts.done();
assert.equal(state.coins,coins-15+firstChamp.reward.coins);assert(!html.includes('Next heat'));assert.match(html,/Next creature/);
click('batch-next');ui.mount('race');sceneOpts.done();assert(state.critters.raceBatch.finished);assert.match(html,/Race again/);assert(!html.includes('Next heat'));
open('breed');change('preview-mode','on',true);assert.match(html,/Select stats/);
const pup=state.critters.breedingPreview.previews[0];click('inspect-pup',{source:'preview',id:pup.id});assert.match(html,/Take original stats/);
click('close-pup');change('select-stats','on',true);click('inspect-pup',{source:'preview',id:pup.id});click('lock-look',{id:pup.id});assert.match(html,/Choose inherited stats/);click('choose-stat',{id:state.critters.breedingPreview.previews[1].id});click('buy-custom',{id:pup.id});assert.equal(state.critters.eggs.length,1,notice);
console.log('UI race menu, betting, wallet, prepaid fee, private full stats, persistent playback, repeat race, refunds, Race All, and breeding passed.');

state.critters.party=state.critters.party.filter(id=>id!==a.id);state.critters.active=b.id;a.stage='baby';a.stageEnd=Date.now()+7*3600000;a.fedUntil=Date.now()+2*3600000;
open('hatchery');assert.match(html,/Nursery · 1 growing/);assert.match(html,/Adult in/);open('critter/'+a.id);assert.match(html,/Grow faster/);assert.match(html,/Use boost/);assert(!html.includes('Move to party'));click('party',{id:a.id});assert(!state.critters.party.includes(a.id));
coins=state.coins;click('buy-boost',{item:'crystal'});assert.equal(state.coins,coins-12);
const end=a.stageEnd;click('use-growth-boost',{item:'crystal',id:a.id});assert.equal(a.stageEnd,end-6*3600000);assert.equal(a.stage,'baby');
click('buy-boost',{item:'sunstone'});click('use-growth-boost',{item:'sunstone',id:a.id});assert.equal(a.stage,'adult');assert(!html.includes('Grow faster'));assert.match(html,/Move to party/);click('party',{id:a.id});assert(state.critters.party.includes(a.id));open('hatchery');assert.match(html,/Nursery · 0 growing/);
console.log('Baby care growth boosts, full snack meter, purchases, and instant maturation passed.');

for(const [sections,rate] of [[0,2],[1,2],[4,2],[5,3],[9,3],[10,4],[14,4],[15,5],[50,12]]){assert.equal(racePlaybackRate({playback:2,plan:{sections}}),rate);assert.equal(racePlaybackRate({playback:1,plan:{sections}}),1);}
assert.equal(racePlaybackRate(),1);
console.log('Course-length playback multiplier boundaries and normal-speed toggle passed.');

// Ordered training slots progressively reveal the next available place.
const d=state.critters;
const friends=Array.from({length:4},()=>addPet(d,founder('runner')));
d.trainingRoster=[a.id];open('training');assert.match(html,/training-slot-0/);assert.match(html,/training-slot-1/);assert(!html.includes('training-slot-2'));
setTrainingRound(d,a.id,8);render();assert.match(html,/Training round 8/);
click('train');assert.equal(route,'race',notice);assert.equal(d.raceSession.entries.length,1);
const soloRatio=Number(html.match(/--track-ratio:([0-9.]+)/)[1]);
ui.mount('race');sceneOpts.done();assert.equal(trainingRound(d,a.id),9);
open('training');change('training-slot-1',b.id);assert.deepEqual(d.trainingRoster,[a.id,b.id]);assert.match(html,/training-slot-2/);
const groupKey=trainingKeyFor(d,d.trainingRoster);setTrainingRound(d,groupKey,4);saveTrainingPreferences(d,groupKey,{skill:'speed',auto:false,stopAtCap:true});
click('training-move-up',{slot:'1'});assert.deepEqual(d.trainingRoster,[b.id,a.id]);assert.equal(trainingKeyFor(d,d.trainingRoster),groupKey);assert.equal(trainingRound(d,groupKey),4);
click('train');assert.equal(route,'race',notice);assert.deepEqual(d.raceSession.entries.map(e=>e.p.id),[b.id,a.id]);assert.equal(d.raceSession.round,4);
const duoRatio=Number(html.match(/--track-ratio:([0-9.]+)/)[1]);assert(duoRatio<soloRatio);assert.equal(720/duoRatio,2*(720/soloRatio)-8);
ui.mount('race');sceneOpts.done();assert.equal(trainingRound(d,groupKey),5);assert.match(html,/SPD|END|FOC/);
open('training');change('training-slot-2',friends[0].id);assert.equal(d.trainingRoster.length,3);assert.match(html,/training-slot-3/);
click('train');assert.equal(d.raceSession.entries.length,3);assert(Number(html.match(/--track-ratio:([0-9.]+)/)[1])>duoRatio);ui.mount('race');sceneOpts.done();
open('training');for(let i=3;i<6;i++)change('training-slot-'+i,friends[i-2].id);
assert.equal(d.trainingRoster.length,6);assert(!html.includes('training-slot-6'));assert.equal(trainingKeyFor(d,d.trainingRoster),'all');
const restored=loadCreatureSave(JSON.parse(JSON.stringify(state)));assert.deepEqual(restored.critters.trainingRoster,d.trainingRoster);assert.equal(trainingRound(restored.critters,groupKey),5);
change('training-slot-0','');assert.equal(d.trainingRoster.length,5);assert.match(html,/training-slot-5/);
console.log('Progressive six slots, ordered lanes, saved cohort rounds and double-height solo/duo lanes passed.');
