import assert from 'node:assert/strict';
import {GAMES,GAME_MODES,makeGame,playMove,gameView,gameProgress,recordGameClear,gameClearXP,adjacent,sortPen} from './games.js';
import {freshCreatureSave,loadCreatureSave} from '../critters/save.js';
import {recordBrainGame,brainXP,brainLevel} from '../critters/player.js';

function shortestPath(g,start,end){
  const queue=[start],prev=new Map([[start,-1]]);
  for(let i=0;i<queue.length;i++){
    const current=queue[i];if(current===end)break;
    for(const next of [current-1,current+1,current-g.size,current+g.size]){
      if(g.grid[next]&&adjacent(current,next,g.size)&&!prev.has(next)){prev.set(next,current);queue.push(next);}
    }
  }
  assert(prev.has(end),'Maze must be solvable');
  const path=[];for(let n=end;n!==start;n=prev.get(n))path.unshift(n);
  return path;
}
function periodicNext(seq){
 for(let n=1;n<=Math.floor(seq.length/2);n++)if(seq.every((x,i)=>x===seq[i%n]))return seq[seq.length%n];
 throw Error('Unsolvable pattern');
}
let tested=0;
for(const mode of Object.keys(GAME_MODES))for(const key of Object.keys(GAMES))for(const rating of [1,251,501,751,1000])for(let i=0;i<25;i++){
  const g=makeGame(key,rating,Math.random,mode);assert.equal(g.mode,mode);assert.equal(g.rating,rating);assert(gameView(g).includes(GAME_MODES[mode].label));
  g.phase='play';let result;
  if(key==='memory'){
    assert.equal(new Set(g.sequence).size,g.sequence.length);
    for(const tile of g.sequence)playMove(g,tile);
    assert(g.moves.length===g.sequence.length&&g.moves.every(i=>g.sequence.includes(i)));
  }
  if(key==='trail'){
    const recall=mode==='hard'?[...g.sequence].reverse():g.sequence;
    assert.deepEqual(g.recall,recall);
    for(const tile of recall)result=playMove(g,tile);
    assert.equal(result,'win');
  }
  if(key==='pattern'){
    assert.equal(new Set(g.options).size,g.options.length);
    const source=g.patternKind==='interleaved'?g.sequence.filter((_,i)=>i%2===g.sequence.length%2):g.sequence;
    // The clues always contain at least two periods except the original easy clue,
    // which still provides the generated answer among the choices.
    if(mode!=='easy')assert.equal(periodicNext(source),g.answer);
    assert.equal(playMove(g,g.options.indexOf(g.answer)),'win');
  }
  if(key==='maze'){
    assert.equal(g.checkpoints.length,mode==='easy'?0:mode==='medium'?1:2);
    const end=g.grid.length-1;
    if(g.checkpoints.length){
      // Arriving before the gems must not incorrectly complete the game.
      const initial=shortestPath(g,0,end);
      // Only if not all checkpoints are on the initial path.
      if(!g.checkpoints.every(x=>initial.includes(x))){
        for(const tile of initial)result=playMove(g,tile);
        assert.notEqual(result,'win');
      }
    }
    for(const target of [...g.checkpoints,end]){
      for(const tile of shortestPath(g,g.moves.at(-1),target))result=playMove(g,tile);
      if(result==='win')break;
    }
    assert.equal(result,'win');assert.equal(g.checkpoints.length,g.collected.length);
  }
  if(key==='sort'){
    if(mode!=='easy')assert.equal(new Set(g.cards.map(card=>sortPen(g,card))).size,g.penCount);
    for(const card of g.cards)result=playMove(g,sortPen(g,card));
    assert.equal(result,'win');
  }
  if(key==='match'){
    const symbols=new Set(g.cards);assert.equal(symbols.size*2,g.cards.length);
    for(const symbol of symbols){
      const indices=g.cards.flatMap((value,i)=>value===symbol?[i]:[]);
      playMove(g,indices[0]);result=playMove(g,indices[1]);
    }
    assert.equal(result,'win');
  }
  tested++;
}
const s=freshCreatureSave();s.games.memory={rating:22,clears:18};s.settings.brainDifficulty='hard';
for(const mode of ['medium','hard']){
 const g=makeGame('memory',1,Math.random,mode);g.phase='play';
 assert(recordGameClear(s,g));assert(!recordGameClear(s,g));recordBrainGame(s,g.earnedXP);
 assert.equal(gameProgress(s,'memory',mode).rating,2);
 assert.equal(gameProgress(s,'memory','easy').rating,22);
}
const easy=makeGame('memory',22,Math.random,'easy');easy.phase='play';assert(recordGameClear(s,easy));recordBrainGame(s,easy.earnedXP);
assert.equal(gameProgress(s,'memory','easy').rating,23);assert.equal(gameProgress(s,'memory','hard').rating,2);
const restored=loadCreatureSave(JSON.parse(JSON.stringify(s)));
assert.equal(restored.settings.brainDifficulty,'hard');assert.deepEqual(restored.games,s.games);assert.equal(brainXP(restored.player),12);assert.equal(brainLevel(restored.player),1);
for(const key of ['memory','trail','maze','sort','match']){
  const modes=['easy','medium','hard'].map(m=>makeGame(key,1,Math.random,m));
  const count=g=>key==='memory'||key==='trail'?g.sequence.length:key==='maze'?g.size:g.cards.length;
  assert(count(modes[0])<count(modes[1])&&count(modes[1])<count(modes[2]),key+' grows across modes');
}
for(const [mode,expected] of [['easy',[1,1,1]],['medium',[4,3,3]],['hard',[7,6,5]]]){
 for(let misses=0;misses<3;misses++)assert.equal(gameClearXP({mode,misses}),expected[misses]);
}
console.log('PASS '+tested+' solvable games across all 18 game/mode combinations and ratings 1–1000; independent mode ratings, double-clear prevention, saved preference, tiered 1/3–4/5–7 XP and saved-game migration.');
