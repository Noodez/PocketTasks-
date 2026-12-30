import assert from 'node:assert/strict';
import {freshCreatureSave,loadCreatureSave,SAVE_VERSION} from '../critters/save.js';
import {founder,addPet,makeTierRace,completeRace,racePayout,STATS,xpForLevel} from '../critters/model.js';
import {relayPlan} from '../critters/racing2.js';
const rng=()=>.5;
for(const count of [1,2,3])for(const difficulty of [1,2,3]){
 const circuit=relayPlan('meadow',count,42,20,'land',difficulty);
 const championship=relayPlan('meadow',count,42,20,'land',difficulty,2);
 assert.equal(championship.distance,circuit.distance*2);
 assert.equal(championship.legs.length,count);
 for(let i=0;i<count;i++)assert.equal(championship.legs[i].plan.distance,circuit.legs[i].plan.distance*2);
}
function legacy({finished=false,completeHeat=true,mult=2,all=false}={}){
 const s=freshCreatureSave();s.version=6;s.coins=100;for(let i=0;i<2;i++){const p=addPet(s.critters,founder('runner'));p.stage='adult';p.stageEnd=0;p.raceQualifications=['1'];}
 const d=s.critters,id=d.party[0],race=makeTierRace(d,[id],'championship1',1,mult,1,rng,10*mult);
 race.placement=1;race.outcome='win';race.reward.coins=0;race.tournamentId='legacy';race.heatIndex=0;race.finished=completeHeat;
 const bonus=finished?racePayout('championship1',1,mult):0;
 d.tournament={id:'legacy',roster:[id],habitat:'meadow',kind:'mixed',seed:1,heat:finished?3:completeHeat?1:0,points:{you:5,rival:3,rival2:1},times:{you:10,rival:11,rival2:12},opponents:[],history:completeHeat?[{heat:1,placement:1}]:[],finished,placement:finished?1:0,bonus,tier:'championship1',stake:mult,factor:1,entryFee:10*mult};
 if(completeHeat)race.tournamentResult={heat:finished?3:1,finished,placement:finished?1:0,bonus,points:d.tournament.points};
 d.raceSession=race;d.raceLedger.fees=10*mult;d.raceLedger.payouts=bonus;
 if(completeHeat)d.raceHistory.push({id:race.id,tier:'championship1',placement:1,fee:10*mult,payout:bonus,ids:[id]});
 if(all)d.raceBatch={id:'batch',roster:d.party,tier:'championship1',stake:mult,index:0,results:[],finished:false,paid:15*mult,scored:[race.id],xp:20};
 return s;
}
let old=legacy({all:true}),converted=loadCreatureSave(JSON.parse(JSON.stringify(old)));
assert.equal(converted.version,SAVE_VERSION);assert.equal(converted.coins,260);assert.equal(converted.critters.tournament,null);assert.equal(converted.critters.raceSession.reward.coins,160);
assert.equal(converted.critters.raceBatch.results.length,1);assert.equal(converted.critters.raceBatch.results[0].payout,160);
assert.equal(converted.critters.pets[0].records.championships,1);assert(converted.critters.pets[0].championshipTitles.includes('1'));
assert.equal(loadCreatureSave(JSON.parse(JSON.stringify(converted))).coins,260,'migration must not pay again');
assert.equal(converted.critters.raceSession.tournamentId,undefined);
old=legacy({completeHeat:false});converted=loadCreatureSave(JSON.parse(JSON.stringify(old)));
assert.equal(converted.coins,100);assert.equal(converted.critters.raceSession.reward.coins,160);assert(!converted.critters.raceSession.finished);
assert(completeRace(converted,converted.critters.raceSession));assert.equal(converted.coins,260);
assert(!completeRace(converted,converted.critters.raceSession));
old=legacy({finished:true,mult:10});converted=loadCreatureSave(JSON.parse(JSON.stringify(old)));assert.equal(converted.coins,100);assert.equal(converted.critters.raceSession.reward.coins,800);
console.log('Double-length single championships, immediate settlement, legacy finished and active race migration, and no duplicate payout passed.');
