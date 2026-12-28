import assert from 'node:assert/strict';
import {GAMES,GAME_MODES,makeGame,playMove,gameView,gameProgress,recordGameClear,recordGameMistake,gameStreak,gameClearXP,adjacent,sortPen} from './games.js';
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
    g.phase='play';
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
assert.equal(restored.settings.brainDifficulty,'hard');assert.deepEqual(restored.games,s.games);assert.equal(brainXP(restored.player),13);assert.equal(brainLevel(restored.player),1);
for(const key of ['memory','trail','maze','sort','match']){
  const modes=['easy','medium','hard'].map(m=>makeGame(key,1,Math.random,m));
  const count=g=>key==='memory'||key==='trail'?g.sequence.length:key==='maze'?g.size:g.cards.length;
  assert(count(modes[0])<count(modes[1])&&count(modes[1])<count(modes[2]),key+' grows across modes');
}
for(const [mode,expected] of [['easy',[1,1,1]],['medium',[4,3,3]],['hard',[7,6,5]]]){
 for(let misses=0;misses<3;misses++)assert.equal(gameClearXP({mode,misses}),expected[misses]);
}
console.log('PASS '+tested+' solvable games across all 18 game/mode combinations and ratings 1–1000; independent mode ratings, double-clear prevention, saved preference, tiered 1/3–4/5–7 XP and saved-game migration.');

// Each game owns its streak even when difficulty or other games change.
let streakSave=freshCreatureSave();
for(const key of Object.keys(GAMES)){
 assert.equal(gameStreak(streakSave,key),0);
 for(const [i,mode] of ['easy','medium','hard','hard'].entries()){
  const round=makeGame(key,gameProgress(streakSave,key,mode).rating,Math.random,mode);
  round.phase='play';
  assert(recordGameClear(streakSave,round));
  assert.equal(gameStreak(streakSave,key),i+1);
  assert.equal(round.earnedXP,[1,4,14,14][i]);
  assert.equal(recordGameClear(streakSave,round),false);
  recordBrainGame(streakSave,round.earnedXP);
  assert(gameView(round,streakSave).includes((i+1)+' win streak'));
  // Reload after each clear, and change difficulty.
  streakSave=loadCreatureSave(JSON.parse(JSON.stringify(streakSave)));
  assert.equal(gameStreak(streakSave,key),i+1);
 }
}
assert.equal(brainXP(streakSave.player),6*(1+4+14+14));
for(const key of Object.keys(GAMES)){
 const other=Object.keys(GAMES).find(x=>x!==key&&gameStreak(streakSave,x)>0);
 const oldOther=other?gameStreak(streakSave,other):null;
 const round=makeGame(key,1,Math.random,'hard');round.phase='play';
 // A single mistake breaks only this streak, immediately and persistently.
 assert(recordGameMistake(streakSave,round));
 assert.equal(gameStreak(streakSave,key),0);
 streakSave=loadCreatureSave(JSON.parse(JSON.stringify(streakSave)));
 assert.equal(gameStreak(streakSave,key),0);
 if(other)assert.equal(gameStreak(streakSave,other),oldOther);
 assert(recordGameClear(streakSave,round));assert.equal(round.earnedXP,6);assert.equal(gameStreak(streakSave,key),0);
 const retry=makeGame(key,1,Math.random,'hard');retry.phase='play';
 assert(recordGameClear(streakSave,retry));assert.equal(retry.earnedXP,7);assert.equal(gameStreak(streakSave,key),1);
}
console.log('PASS all six game streaks: third perfect clear doubles payouts; mode switches, persistence, immediate single-mistake reset, independent streaks, normal XP after mistake, no repeated rewards.');

// Directional movement must always use adjacent open tiles and preserve goals.
const {MAZE_DIRECTIONS,mazeNeighbor,mazeStep,mazeCell}=await import('./games.js');
const directionBetween=(a,b,size)=>b===a-size?'up':b===a+size?'down':b===a-1?'left':'right';
const corridor={key:'maze',phase:'play',size:5,grid:Array(25).fill(false),moves:[0],checkpoints:[2,8],collected:[]};
for(const x of [0,1,2,3,4,8,13,18,19,24])corridor.grid[x]=true;
assert.equal(mazeNeighbor(corridor,'left'),-1);assert.equal(mazeStep(corridor,'up'),'blocked');assert.deepEqual(corridor.moves,[0]);
assert.equal(mazeStep(corridor,'right'),'continue');assert.equal(corridor.moves.at(-1),1);
assert.equal(mazeStep(corridor,'right'),'continue');assert.deepEqual(corridor.collected,[2]);
assert.equal(mazeStep(corridor,'right'),'stop');assert.equal(corridor.moves.at(-1),3); // fork at tile 3
assert(mazeCell(corridor,3).cls.includes('maze-head'));
assert.equal(mazeStep(corridor,'right'),'stop');assert.equal(mazeStep(corridor,'right'),'blocked'); // no row wrap
assert.equal(mazeStep(corridor,'left'),'stop');assert.equal(corridor.moves.at(-1),3); // reverse to fork
assert(mazeStep(corridor,'down')!=='blocked');assert.deepEqual(corridor.collected,[2,8]);
let directionalRounds=0;
for(const mode of Object.keys(GAME_MODES))for(const rating of [1,1000])for(let j=0;j<40;j++){
 const g=makeGame('maze',rating,Math.random,mode);
 assert(gameView(g).includes('Maze movement'));assert(!gameView(g).includes('data-move='));
 let result;
 for(const goal of [...g.checkpoints,g.grid.length-1]){
  for(const next of shortestPath(g,g.moves.at(-1),goal)){
   const prev=g.moves.at(-1),dir=directionBetween(prev,next,g.size);
   assert(Object.hasOwn(MAZE_DIRECTIONS,dir));assert.equal(mazeNeighbor(g,dir),next);
   result=mazeStep(g,dir);assert.notEqual(result,'blocked');assert.equal(g.moves.at(-1),next);
   if(result==='win')break;
  }
  if(result==='win')break;
 }
 assert.equal(result,'win');assert.equal(g.collected.length,g.checkpoints.length);
 assert.equal(g.misses,0);directionalRounds++;
}
console.log('PASS '+directionalRounds+' directional mazes, corridor auto-glide, wall/boundary stops, fork stops, reversals and diamond collection.');

// The examples on each visible sorting button enumerate exactly the legal cards.
const {sortRules,sortPhase}=await import('./games.js');
for(const mode of ['easy','medium','hard'])for(const rating of [1,259,260,1000]){
 const game=makeGame('sort',rating,Math.random,mode),rules=sortRules(game);
 assert.equal(rules.length,game.penCount);
 for(const color of ['Gold','Blue','Pink'])for(const shape of ['Star','Moon','Heart']){
  const card={color,shape},matching=rules.flatMap((rule,i)=>rule.examples.some(c=>c.color===color&&c.shape===shape)?[i]:[]);
  assert.deepEqual(matching,[sortPen(game,card)]);
 }
 const preview=gameView(game);assert(preview.includes('sort-rule-example'));assert(preview.includes('sort-symbol'));assert(!preview.includes('data-move='));
 assert(sortPhase(game,'start'));
 const markup=gameView(game);assert(markup.includes('sort-symbol'));assert(markup.includes('sort-pen'));assert(!markup.includes('Pen A'));assert(!markup.includes('sort-example'));
 assert(sortPhase(game,'review'));assert(gameView(game).includes('Resume sorting'));assert(!gameView(game).includes('sort-card'));assert.equal(playMove(game,0),undefined);assert.equal(game.correct,0);assert.equal(game.misses,0);assert(sortPhase(game,'start'));
 const answer=sortPen(game,game.cards[0]);
 assert.equal(playMove(game,(answer+1)%game.penCount),'wrong');assert(game.sortWrong);assert.equal(game.correct,0);
 playMove(game,answer);assert(!game.sortWrong);assert.equal(game.correct,1);
 const savedCard=game.cards[game.correct];assert(sortPhase(game,'review'));assert(sortPhase(game,'start'));assert.equal(game.correct,1);assert.equal(game.cards[game.correct],savedCard);assert.equal(game.misses,0);
}
console.log('PASS sorting: all nine cards mapped to exactly one visibly labelled group at every rule tier; wrong-card retry and advance.');

// Each brain game exposes a bottom-right entry and independent exit on its play panel.
const {rewardsView}=await import('./views.js');
for(const key of Object.keys(GAMES)){
 const g=makeGame(key,1,Math.random,'medium'),kind=key==='maze'?'maze':'game';
 for(const phase of [g.phase,'play','done']){
  g.phase=phase;
  const markup=rewardsView(freshCreatureSave(),g);
  assert(markup.includes('data-screen="'+kind+'" data-placement="entry"'));
  assert(markup.includes('data-screen="'+kind+'" data-placement="exit"'));
  assert(markup.indexOf('class="game-content"')<markup.indexOf('class="game-fullscreen-actions"'));
  assert(markup.indexOf('class="game-fullscreen-actions"')>0);
 }
}
console.log('PASS bottom-right fullscreen entry and exit on all six brain games.');
