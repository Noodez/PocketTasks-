import {clamp, esc, pick, randomInt} from './model.js?v=02209';

export const GAMES = {
  memory: 'Memory Tiles', trail: 'Trail Echo', pattern: 'Pattern Patch',
  maze: 'Path Finder', sort: 'Stable Sort', match: 'Tack Match',
};
export const GAME_MODES={
  easy:{label:'Easy',ages:'Under 13',description:'1 XP'},
  medium:{label:'Medium',ages:'13–20',description:'3–4 XP'},
  hard:{label:'Hard',ages:'21+',description:'5–7 XP'}
};
export const gameMode=value=>Object.hasOwn(GAME_MODES,value)?value:'easy';
const ratingOf=v=>clamp(Math.floor(Number(v)||1),1,1000);
const clearsOf=v=>Math.max(0,Math.min(1e8,Math.floor(Number(v)||0)));
export const STREAK_TARGET=3;
// One saved streak per game, shared across its difficulty modes.
export function gameStreak(state,key){
  return Object.hasOwn(GAMES,key)?clearsOf(state.games?.[key]?.streak):0;
}
export function recordGameMistake(state,round){
  if(round?.phase!=='play'||!Object.hasOwn(GAMES,round.key))return false;
  round.misses=clearsOf(round.misses)+1;
  const base=state.games?.[round.key];
  if(base&&gameStreak(state,round.key)>0){base.streak=0;return true;}
  return false;
}
export function streakDisplay(streak){
  const active=streak>=STREAK_TARGET-1;
  return '<div class="game-streak'+(active?' streak-active':'')+'"><strong>✦ '+streak+' win streak</strong><small>'+(active?'2× XP on next qualifying clear':(STREAK_TARGET-streak)+' '+(STREAK_TARGET-streak===1?'clear':'clears')+' to 2× XP')+'</small></div>';
}
// Easy keeps the original record. New modes have their own independent ratings.
export function gameProgress(state,key,mode='easy'){
  const m=gameMode(mode),base=Object.hasOwn(GAMES,key)?state.games?.[key]:null,
    entry=m==='easy'?base:base?.modes?.[m];
  return {rating:ratingOf(entry?.rating),clears:clearsOf(entry?.clears)};
}
export function gameClearXP(round){
  const mode=gameMode(round.mode),misses=clearsOf(round.misses);
  return mode==='easy'?1:mode==='medium'?(misses===0?4:3):misses===0?7:misses===1?6:5;
}
export function recordGameClear(state,round){
  if(!Object.hasOwn(GAMES,round?.key)||round.phase!=='play')return false;
  const key=round.key,mode=gameMode(round.mode),prior=gameProgress(state,key,mode);
  const entry={rating:prior.rating,clears:prior.clears+1};
  if(round.rating===prior.rating)entry.rating=clamp(prior.rating+(entry.clears%4===0&&!round.misses?4:1),1,1000);
  const base=state.games[key]??={rating:1,clears:0};
  if(mode==='easy')Object.assign(base,entry);else (base.modes??={})[mode]=entry;
  const qualified=clearsOf(round.misses)===0;
  const streak=qualified?Math.min(1e8,gameStreak(state,key)+1):0;
  base.streak=streak;
  round.streak=streak;round.streakQualified=qualified;
  round.baseXP=gameClearXP(round);round.multiplier=streak>=STREAK_TARGET?2:1;
  round.earnedXP=round.baseXP*round.multiplier;round.phase='done';return true;
}
const SYMBOLS = ['●', '△', '■', '★', '◆', '✚', '☾', '☀', '♥', '♣', '✿', '⬟'];
export const shuffle = (items, rng = Math.random) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(0, i, rng);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};
export function makeMaze(size, rng = Math.random) {
  const grid = Array(size * size).fill(false);
  const stack = [0];
  grid[0] = true;
  while (stack.length) {
    const i = stack.at(-1), row = Math.floor(i / size), col = i % size;
    const next = [[row-2,col],[row+2,col],[row,col-2],[row,col+2]]
      .filter(([r,c]) => r >= 0 && c >= 0 && r < size && c < size && !grid[r*size+c]);
    if (!next.length) { stack.pop(); continue; }
    const [r,c] = pick(next, rng), j = r*size+c;
    grid[(i+j)/2] = grid[j] = true;
    stack.push(j);
  }
  return grid;
}
export function makeGame(key, rating, rng = Math.random, mode = 'easy') {
  mode=gameMode(mode);rating=ratingOf(rating);
  const medium=mode==='medium',hard=mode==='hard',challenging=medium||hard;
  const t = clamp((rating - 1) / 999, 0, 1);
  const round = {key, rating, mode, phase: 'play', moves: [], matched: [], misses: 0, correct: 0};
  if (key === 'memory' || key === 'trail') {
    round.size = hard?5+Math.floor(t*2):medium?4+Math.floor(t*2):3+Math.floor(t*3);
    round.sequence = shuffle(Array.from({length: round.size ** 2}, (_, i) => i), rng)
      .slice(0, (hard?8:medium?5:3) + Math.round(t * 7));
    round.phase = 'ready';
    round.flashMs = Math.round((hard?520:medium?590:650) - t * (hard?230:medium?290:380));
    round.reverse=hard&&key==='trail';
    round.recall=round.reverse?[...round.sequence].reverse():round.sequence;
    round.showMs=key==='trail'?round.sequence.length*round.flashMs:Math.round(round.flashMs*(hard?3:medium?3.1:3.2));
  }
  if (key === 'pattern') {
    const symbols=shuffle(SYMBOLS,rng);
    if(hard){
      // Two independently repeating streams interleave: A1 B1 A2 B2...
      const a=symbols.slice(0,3+Math.floor(t*2)),b=symbols.slice(5,9+Math.floor(t*2));
      const offset=Math.floor(rng()*4);
      const length=2*Math.max(a.length,b.length)*2+offset;
      round.sequence=Array.from({length:length+1},(_,i)=>i%2===0?a[Math.floor(i/2)%a.length]:b[Math.floor(i/2)%b.length]);
      round.patternKind='interleaved';
    }else if(medium){
      const cycle=symbols.slice(0,3+Math.floor(t*3)).flatMap((symbol,i)=>Array((i%3)+1).fill(symbol));
      const length=cycle.length*2+Math.floor(rng()*cycle.length);
      round.sequence=Array.from({length:length+1},(_,i)=>cycle[i%cycle.length]);
      round.patternKind='variable';
    }else{
      const cycle=symbols.slice(0,2+Math.floor(t*5)),group=1+Math.floor(t*3);
      round.sequence=Array.from({length:cycle.length*group*2+randomInt(1,cycle.length*group,rng)},(_,i)=>cycle[Math.floor(i/group)%cycle.length]);
      round.patternKind='basic';
    }
    round.answer=round.sequence.pop();
    round.options=shuffle([round.answer,...shuffle(SYMBOLS.filter(x=>x!==round.answer),rng).slice(0,hard?7:medium?5:2+Math.floor(t*4))],rng);
  }
  if (key === 'maze') {
    round.size = hard?11+2*Math.floor(t):medium?9+2*Math.floor(t):5+2*Math.floor(t*4);
    round.grid = makeMaze(round.size, rng);
    round.moves = [0];
    round.checkpoints=challenging?shuffle(round.grid.flatMap((open,i)=>open&&i!==0&&i!==round.grid.length-1?[i]:[]),rng).slice(0,hard?2:1):[];
    round.collected=[];round.direction=null;round.heading=null;
  }
  if (key === 'sort') {
    round.phase='ready';
    round.useTwoRules = rating >= 260;
    round.penCount=hard?4:medium?3:2;
    round.cards=Array.from({length:(hard?15:medium?10:5)+Math.floor(t*8)},()=>({
      shape:pick(['Star','Moon','Heart'],rng),color:pick(['Blue','Gold','Pink'],rng),
    }));
    // Every rule has at least one real example in each more advanced round.
    if(challenging){
      round.cards.splice(0,hard?4:3,{shape:'Star',color:'Gold'},{shape:'Star',color:'Blue'},{shape:'Moon',color:hard?'Gold':'Blue'},...(hard?[{shape:'Heart',color:'Pink'}]:[]));
      round.cards=shuffle(round.cards,rng);
    }
  }
  if (key === 'match') {
    const pool=hard?[...SYMBOLS,'☘','✦','◈','☁']:SYMBOLS;
    const pairs = (challenging?shuffle(pool,rng):pool).slice(0,hard?10+Math.floor(t*6):medium?6+Math.floor(t*6):3+Math.floor(t*9));
    round.cards = shuffle([...pairs, ...pairs], rng);
    round.size = hard?6:pairs.length < 7 ? 4 : 6;
  }
  return round;
}
const cell = (label, index, options = {}) =>
  '<button type="button" class="game-cell ' + (options.className || '') + '" data-move="' + index +
  '" aria-label="' + esc(options.label || 'Tile ' + (index + 1)) + '"' +
  (options.disabled ? ' disabled' : '') + '>' + label + '</button>';
const grid = (size, cells) => '<div class="game-grid" style="--cols:' + size + '">' + cells.join('') + '</div>';

export const sortPen=(g,card)=>{
  const star=card.shape==='Star',gold=card.color==='Gold';
  if(g.mode==='hard')return star?(gold?0:1):(gold?2:3);
  if(g.mode==='medium')return gold?0:star?1:2;
  return star||(g.useTwoRules&&gold)?0:1;
};
const SORT_SHAPES={Star:'★',Moon:'☾',Heart:'♥'};
const SORT_COLORS=['Gold','Blue','Pink'];
const SORT_OTHERS=['Moon','Heart'];
const sortExamples=(colors,shapes)=>colors.flatMap(color=>shapes.map(shape=>({color,shape})));
const sortIcon=card=>'<span class="sort-symbol sort-'+card.color.toLowerCase()+'" aria-hidden="true">'+SORT_SHAPES[card.shape]+'</span>';
export function sortRules(g){
 const all=['Star',...SORT_OTHERS],otherColors=['Blue','Pink'];
 const rule=(label,examples)=>({label,examples});
 const gold=()=>rule('Gold · any shape',sortExamples(['Gold'],all));
 const otherStars=()=>rule('Blue or pink stars',sortExamples(otherColors,['Star']));
 const otherShapes=()=>rule('Blue or pink moons & hearts',sortExamples(otherColors,SORT_OTHERS));
 if(g.mode==='hard')return [
   rule('Gold stars',sortExamples(['Gold'],['Star'])),otherStars(),
   rule('Gold moons & hearts',sortExamples(['Gold'],SORT_OTHERS)),otherShapes()
 ];
 if(g.mode==='medium')return [gold(),otherStars(),otherShapes()];
 if(g.useTwoRules)return [
   rule('Stars or anything gold',sortExamples(SORT_COLORS,['Star']).concat(sortExamples(['Gold'],SORT_OTHERS))),otherShapes()
 ];
 return [rule('Stars · any color',sortExamples(SORT_COLORS,['Star'])),
   rule('Moons & hearts · any color',sortExamples(['Gold','Blue','Pink'],SORT_OTHERS))];
}
export function sortPhase(g,action){
 if(g?.key!=='sort')return false;
 if(action==='start'&&['ready','review'].includes(g.phase)){g.phase='play';return true;}
 if(action==='review'&&g.phase==='play'){g.phase='review';return true;}
 return false;
}
export function gameView(g,state) {
  const title = GAMES[g.key],mode=gameMode(g.mode),caption=GAME_MODES[mode].label+' · Rating '+g.rating+' / 1,000';
  const streak=state?gameStreak(state,g.key):clearsOf(g.streak);
  const status=streakDisplay(streak);
  const meta='<div class="game-meta"><h2>'+title+'</h2><p class="detail">'+caption+'</p>'+status+'</div>';
  if (g.phase === 'done') return meta+'<div class="game-content"><p role="status">Round complete! +'+(g.earnedXP??gameClearXP(g))+' keeper XP · +1 treat'+(g.multiplier===2?' · 2× streak bonus!':'')+'.</p>' +
    (g.streakQualified===false?'<p class="detail">You still earned XP! Your next qualifying clear starts a new streak.</p>':'')+
    '<button data-action="game" data-key="' + g.key + '" data-mode="'+mode+'">Play again</button></div>';
  let view = '';
  if (g.key === 'memory' || g.key === 'trail') {
    const trail = g.key === 'trail';
    view = '<p>' + (trail ? (g.reverse?'Remember the glowing tiles, then tap them in reverse order.':'Copy the glowing tiles in order.') : 'Tap all the tiles that lit up.') + '</p>';
    if (g.phase === 'ready') view += '<button data-action="game-start">Show the tiles</button>';
    else view += grid(g.size, Array.from({length:g.size ** 2}, (_, i) => {
      const lit = g.phase === 'show' && (trail ? g.lit === i : g.sequence.includes(i));
      const chosen = (trail && g.moves.at(-1) === i) || (!trail && g.moves.includes(i));
      return cell(lit || chosen ? '●' : '', i, {disabled:g.phase !== 'play', className:lit || chosen ? 'lit' : ''});
    }));
    if (trail && g.phase==='play')view+='<p class="detail">'+g.moves.length+' / '+g.sequence.length+' tiles'+(g.reverse?' · Reverse order':'')+'</p>';
    if (!trail && g.phase === 'play') view += '<button data-action="game-check">Check tiles (' + g.moves.length + '/' + g.sequence.length + ')</button>';
  }
  if (g.key === 'pattern') view = '<p>'+(g.patternKind==='interleaved'?'Two repeating patterns alternate. Which symbol comes next?':'Which symbol comes next?')+'</p><p class="symbols pattern-sequence">' + g.sequence.join(' ') +
    ' <b>?</b></p>' + grid(4, g.options.map((symbol, i) => cell(symbol, i, {label:symbol})));
  if (g.key === 'maze') view = mazeView(g);
  if (g.key === 'sort') {
    const rules=sortRules(g),review=g.phase==='review';
    const examples=rule=>'<span class="sort-example" aria-hidden="true">'+rule.examples.map(sortIcon).join('')+'</span>';
    if(g.phase==='ready'||review){
      view='<p class="sort-instructions">'+(review?'Paused · Review the groups, then resume where you left off.':'Learn which group each colored shape belongs to.')+'</p>'+
        '<div class="sort-rule-preview">'+rules.map(rule=>'<div class="sort-rule-example">'+examples(rule)+'<strong>'+esc(rule.label)+'</strong></div>').join('')+'</div>'+
        (review?'<p class="detail">Sorted '+g.correct+' / '+g.cards.length+' · Your progress and streak are unchanged.</p>':'')+
        '<button class="sort-begin" data-action="sort-start">'+(review?'Resume sorting':'Start sorting')+'</button>';
    }else{
      const card=g.cards[g.correct];
      view='<div class="sort-play-head"><span class="detail">Sorted '+g.correct+' / '+g.cards.length+'</span><button class="secondary small" data-action="sort-review">⏸ Check rules</button></div>'+
        '<p class="sort-instructions">Choose the group that matches the card'+(mode==='easy'&&!g.useTwoRules?'’s shape.':'’s color and shape.')+'</p>'+
        '<div class="sort-card" aria-label="'+card.color+' '+card.shape+'">'+sortIcon(card)+'<strong>'+card.color+' '+card.shape+'</strong></div>'+
        '<div class="sort-pens">'+rules.map((rule,i)=>'<button type="button" class="secondary sort-pen" data-move="'+i+'">'+esc(rule.label)+'</button>').join('')+'</div>'+
        (g.sortWrong?'<p class="detail sort-progress" role="status">Not quite — try another group.</p>':'');
    }
  }
  if (g.key === 'match') view = '<p>Find every matching pair.</p>' + grid(g.size, g.cards.map((symbol, i) => {
    const open = g.matched.includes(i) || g.moves.includes(i);
    return cell(open ? symbol : '•', i, {disabled:open || g.moves.length === 2, className:open ? 'lit' : '',
      label:open ? symbol : 'Hidden card ' + (i + 1)});
  }));
  return meta+'<div class="game-content">'+
    (g.misses>0?'<p class="detail">Streak ended. Finish for normal XP; a new streak can start next round.</p>':'')+view+'</div>';
}

export function adjacent(a, b, size) {
  return Math.abs(Math.floor(a/size) - Math.floor(b/size)) + Math.abs(a%size - b%size) === 1;
}
export const MAZE_DIRECTIONS=Object.freeze({
  up:{dr:-1,dc:0,symbol:'↑',label:'Up'},left:{dr:0,dc:-1,symbol:'←',label:'Left'},
  down:{dr:1,dc:0,symbol:'↓',label:'Down'},right:{dr:0,dc:1,symbol:'→',label:'Right'}
});
export const MAZE_STEP_MS=150;
export function mazeNeighbor(g,direction){
  const d=Object.hasOwn(MAZE_DIRECTIONS,direction)?MAZE_DIRECTIONS[direction]:null;
  if(!d||g?.key!=='maze'||g.phase!=='play')return -1;
  const pos=g.moves.at(-1),r=Math.floor(pos/g.size)+d.dr,c=pos%g.size+d.dc;
  if(r<0||c<0||r>=g.size||c>=g.size)return -1;
  const next=r*g.size+c;return g.grid[next]?next:-1;
}
export function mazeStep(g,direction){
  const next=mazeNeighbor(g,direction);
  if(next<0)return 'blocked';
  g.heading=direction;
  const result=playMove(g,next);
  if(result==='win')return 'win';
  // At a fork, stop so a turn isn't a reaction-time test.
  return mazeNeighbor(g,direction)<0||Object.keys(MAZE_DIRECTIONS).filter(dir=>mazeNeighbor(g,dir)>=0).length>2?'stop':'continue';
}
export function mazeCell(g,i){
  const open=g.grid[i],path=g.moves.includes(i),head=i===g.moves.at(-1);
  const checkpoint=g.checkpoints?.includes(i),got=g.collected?.includes(i);
  const cls=!open?'wall':head?'maze-head':checkpoint&&!got?'checkpoint':path?'lit':'';
  const text=head?(MAZE_DIRECTIONS[g.heading]?.symbol||'●'):i===g.grid.length-1?'⌂':checkpoint?(got?'✓':'◆'):path?'•':'';
  return {cls:'game-cell maze-cell '+cls,text};
}
export function mazeLabel(g){
  const pos=g.moves.at(-1);
  return 'Maze, row '+(Math.floor(pos/g.size)+1)+', column '+(pos%g.size+1)+
    (g.checkpoints?.length?', '+g.collected.length+' of '+g.checkpoints.length+' diamonds':'');
}
export function mazeView(g){
  const controls=Object.entries(MAZE_DIRECTIONS).map(([dir,d])=>'<button type="button" class="secondary maze-arrow maze-'+dir+'" data-action="maze-direction" data-direction="'+dir+'" aria-label="Move '+d.label.toLowerCase()+'" aria-pressed="'+(g.direction===dir)+'">'+d.symbol+'</button>').join('');
  return '<p class="maze-instructions">Use the arrows to glide through the maze. Stop at walls and forks.'+
    (g.checkpoints?.length?' Collect every diamond.':'')+'</p>'+
    (g.checkpoints?.length?'<p class="detail maze-diamonds" id="maze-diamonds">Diamonds '+g.collected.length+' / '+g.checkpoints.length+'</p>':'')+
    '<div class="maze-playfield"><div class="game-grid maze-grid" id="maze-grid" style="--cols:'+g.size+'" role="img" aria-label="'+esc(mazeLabel(g))+'">'+g.grid.map((_,i)=>{const cell=mazeCell(g,i);return '<div aria-hidden="true" class="'+cell.cls+'">'+cell.text+'</div>'}).join('')+'</div>'+
    '<div class="maze-commands"><div class="maze-pad" role="group" aria-label="Maze movement">'+controls+'<button type="button" class="secondary maze-stop" data-action="maze-stop" aria-label="Stop moving">■</button></div><p class="detail maze-status" id="maze-status">'+(g.direction?'Moving '+g.direction:'Choose a direction')+'</p></div></div>';
}
export function playMove(g, index) {
  if (g.phase !== 'play' || !Number.isInteger(index) || index < 0) return;
  switch (g.key) {
    case 'memory':
      if (index >= g.size ** 2) return;
      if (g.moves.includes(index)) g.moves = g.moves.filter(i => i !== index);
      else if (g.moves.length < g.sequence.length) g.moves.push(index);
      break;
    case 'trail':
      if (index === (g.recall||g.sequence)[g.moves.length]) {
        g.moves.push(index);
        if (g.moves.length === g.sequence.length) return 'win';
      } else { g.moves = []; return 'show-again'; }
      break;
    case 'pattern':
      if (g.options[index] === g.answer) return 'win';
      return 'wrong';
    case 'maze':
      if (!g.grid[index] || !adjacent(g.moves.at(-1), index, g.size)) return;
      if(g.checkpoints?.includes(index)&&!g.collected.includes(index))g.collected.push(index);
      if (g.moves.includes(index)) g.moves = g.moves.slice(0, g.moves.indexOf(index) + 1);
      else g.moves.push(index);
      if(index===g.grid.length-1&&(!g.checkpoints?.length||g.collected.length===g.checkpoints.length))return 'win';
      break;
    case 'sort': {
      const card = g.cards[g.correct];
      const pen=sortPen(g,card);
      if (index !== pen){g.sortWrong=true;return 'wrong';}
      g.sortWrong=false;
      if (++g.correct === g.cards.length) return 'win';
      break;
    }
    case 'match':
      if (!g.cards[index] || g.moves.length === 2 || g.moves.includes(index) || g.matched.includes(index)) return;
      g.moves.push(index);
      if (g.moves.length === 2) {
        if (g.cards[g.moves[0]] === g.cards[index]) {
          g.matched.push(...g.moves);
          g.moves = [];
          if (g.matched.length === g.cards.length) return 'win';
        } else return 'hide-pair';
      }
      break;
  }
}

