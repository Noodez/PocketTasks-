import {clamp, esc, pick, randomInt} from './model.js?v=02204';

export const GAMES = {
  memory: 'Memory Tiles', trail: 'Trail Echo', pattern: 'Pattern Patch',
  maze: 'Path Finder', sort: 'Stable Sort', match: 'Tack Match',
};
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
export function makeGame(key, rating, rng = Math.random) {
  const t = clamp((rating - 1) / 999, 0, 1);
  const round = {key, rating, phase: 'play', moves: [], matched: [], misses: 0, correct: 0};
  if (key === 'memory' || key === 'trail') {
    round.size = 3 + Math.floor(t * 3);
    round.sequence = shuffle(Array.from({length: round.size ** 2}, (_, i) => i), rng)
      .slice(0, 3 + Math.round(t * 7));
    round.phase = 'ready';
    round.flashMs = Math.round(650 - t * 380);
  }
  if (key === 'pattern') {
    const cycle = shuffle(SYMBOLS, rng).slice(0, 2 + Math.floor(t * 5));
    const group = 1 + Math.floor(t * 3);
    const sequence = Array.from({length: cycle.length * group * 2 + randomInt(1, cycle.length * group, rng)},
      (_, i) => cycle[Math.floor(i / group) % cycle.length]);
    round.answer = sequence.pop();
    round.sequence = sequence;
    round.options = shuffle([round.answer, ...shuffle(SYMBOLS.filter(x => x !== round.answer), rng).slice(0, 2 + Math.floor(t * 4))], rng);
  }
  if (key === 'maze') {
    round.size = 5 + 2 * Math.floor(t * 4);
    round.grid = makeMaze(round.size, rng);
    round.moves = [0];
  }
  if (key === 'sort') {
    round.useTwoRules = rating >= 260;
    round.cards = Array.from({length: 5 + Math.floor(t * 8)}, () => ({
      shape: pick(['Star','Moon','Heart'], rng), color: pick(['Blue','Gold','Pink'], rng),
    }));
  }
  if (key === 'match') {
    const pairs = SYMBOLS.slice(0, 3 + Math.floor(t * 9));
    round.cards = shuffle([...pairs, ...pairs], rng);
    round.size = pairs.length < 7 ? 4 : 6;
  }
  return round;
}
const cell = (label, index, options = {}) =>
  '<button type="button" class="game-cell ' + (options.className || '') + '" data-move="' + index +
  '" aria-label="' + esc(options.label || 'Tile ' + (index + 1)) + '"' +
  (options.disabled ? ' disabled' : '') + '>' + label + '</button>';
const grid = (size, cells) => '<div class="game-grid" style="--cols:' + size + '">' + cells.join('') + '</div>';

export function gameView(g) {
  const title = GAMES[g.key];
  if (g.phase === 'done') return '<h2>' + title + '</h2><p role="status">Round complete. Your ponies earned a treat.</p>' +
    '<button data-action="game" data-key="' + g.key + '">Play again</button>';
  let view = '';
  if (g.key === 'memory' || g.key === 'trail') {
    const trail = g.key === 'trail';
    view = '<p>' + (trail ? 'Copy the glowing tiles in order.' : 'Tap all the tiles that lit up.') + '</p>';
    if (g.phase === 'ready') view += '<button data-action="game-start">Show the tiles</button>';
    else view += grid(g.size, Array.from({length:g.size ** 2}, (_, i) => {
      const lit = g.phase === 'show' && (trail ? g.lit === i : g.sequence.includes(i));
      const chosen = (trail && g.moves.at(-1) === i) || (!trail && g.moves.includes(i));
      return cell(lit || chosen ? '●' : '', i, {disabled:g.phase !== 'play', className:lit || chosen ? 'lit' : ''});
    }));
    if (!trail && g.phase === 'play') view += '<button data-action="game-check">Check tiles (' + g.moves.length + '/' + g.sequence.length + ')</button>';
  }
  if (g.key === 'pattern') view = '<p>Which symbol comes next?</p><p class="symbols">' + g.sequence.join(' ') +
    ' <b>?</b></p>' + grid(4, g.options.map((symbol, i) => cell(symbol, i, {label:symbol})));
  if (g.key === 'maze') view = '<p>Follow the trail from the pony to the stable. Tap an adjacent tile to move.</p>' +
    grid(g.size, g.grid.map((open, i) => {
      const path = g.moves.includes(i);
      const label = i === g.grid.length - 1 ? '⌂' : i === g.moves.at(-1) ? '♞' : path ? '•' : '';
      return cell(label, i, {disabled:!open, className:path ? 'lit' : open ? '' : 'wall',
        label:i === g.grid.length - 1 ? 'Stable' : 'Trail tile ' + (i + 1)});
    }));
  if (g.key === 'sort') {
    const card = g.cards[g.correct];
    view = '<p>' + (g.useTwoRules ? 'Stars and gold cards go in Pen A. All others go in Pen B.' :
      'Stars go in Pen A. All others go in Pen B.') + '</p><p class="symbols">' + card.color + ' ' + card.shape +
      '</p><div class="row"><button data-move="0">Pen A</button><button data-move="1">Pen B</button></div>' +
      '<p>' + g.correct + ' / ' + g.cards.length + '</p>';
  }
  if (g.key === 'match') view = '<p>Find every matching pair.</p>' + grid(g.size, g.cards.map((symbol, i) => {
    const open = g.matched.includes(i) || g.moves.includes(i);
    return cell(open ? symbol : '•', i, {disabled:open || g.moves.length === 2, className:open ? 'lit' : '',
      label:open ? symbol : 'Hidden card ' + (i + 1)});
  }));
  return '<h2>' + title + '</h2><p class="detail">Difficulty ' + g.rating + ' / 1,000</p>' + view;
}

export function adjacent(a, b, size) {
  return Math.abs(Math.floor(a/size) - Math.floor(b/size)) + Math.abs(a%size - b%size) === 1;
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
      if (index === g.sequence[g.moves.length]) {
        g.moves.push(index);
        if (g.moves.length === g.sequence.length) return 'win';
      } else { g.moves = []; return 'show-again'; }
      break;
    case 'pattern':
      if (g.options[index] === g.answer) return 'win';
      return 'wrong';
    case 'maze':
      if (!g.grid[index] || !adjacent(g.moves.at(-1), index, g.size)) return;
      if (index === g.grid.length - 1) return 'win';
      if (g.moves.includes(index)) g.moves = g.moves.slice(0, g.moves.indexOf(index) + 1);
      else g.moves.push(index);
      break;
    case 'sort': {
      const card = g.cards[g.correct];
      const pen = (card.shape === 'Star' || (g.useTwoRules && card.color === 'Gold')) ? 0 : 1;
      if (index !== pen) return 'wrong';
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

