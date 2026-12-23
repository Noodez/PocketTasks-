import {coatShade, createCoat, inheritCoat, normalizeCoat, validCoat, validGenes, wildCoat} from './coats.js';

export const VERSION = 2;
export const STORE = 'pocket-stable-horses';
export const TYPES = ['Pony', 'Unicorn', 'Pegasus', 'Alicorn'];
export const BREEDS = ['Shetland', 'Arabian', 'Haflinger'];
export const STAT_NAMES = {
  speed: 'Run speed', endurance: 'Endurance', acceleration: 'Acceleration',
  power: 'Jump power', form: 'Jump form', swim: 'Swim speed',
};
export const STATS = Object.keys(STAT_NAMES);
export const CAPACITY = {pen: 12, stable: 6};
export const LOCATIONS = {
  Forest: [94, 5, 1],
  Meadow: [90, 3, 7],
  Lakeshore: [88, 8, 4],
};
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const randomInt = (low, high, rng = Math.random) => low + Math.floor(rng() * (high - low + 1));
export const pick = (items, rng = Math.random) => items[randomInt(0, items.length - 1, rng)];
export const uid = () => crypto.randomUUID?.() ||
  Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join('-');
export const dateKey = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-');
export const dayNumber = (key) => Date.parse(key + 'T00:00:00Z') / 86400000;
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);

export function newHorse(type = 'Pony', name, rng = Math.random) {
  const temperament = randomInt(0, 100, rng);
  const breed = pick(BREEDS, rng);
  const color = createCoat(wildCoat(rng),rng);
  return {
    id: uid(), type, name:name ?? breed, breed, foal:false, ...color, sex: rng() < .5 ? 'Mare' : 'Stallion',
    potential: Object.fromEntries(STATS.map(key => [key, randomInt(38, 74, rng)])),
    training: Object.fromEntries(STATS.map(key => [key, 0])),
    temperament, xp: 0, parents: [], place: 'pen',
  };
}
export function freshState() {
  const starter = {...newHorse(), ...createCoat('Dapple Gray'), name:'Haflinger', breed:'Haflinger', place:'stable'};
  return {
    version: VERSION, horses: [starter], active: starter.id, treats: 3, coins: 0, tasks: [],
    lists: {work: ['Shift', 'Closing'], personal: ['Personal', 'Goals']},
    games: {}, wins: 0, ranks: {}, discovered: [starter.type + '|' + starter.coat],
    settings: {name: '', motion: true, reminders: true},
  };
}
function migrateV1(raw) {
  if (!Array.isArray(raw.horses) || !Array.isArray(raw.discovered)) return raw;
  return {...raw, version:2,
    horses:raw.horses.map(h => ({...h,...createCoat(normalizeCoat(h.coat),() => .5)})),
    discovered:[...new Set(raw.discovered.map(entry => {
      if (typeof entry !== 'string') return entry;
      const [type,coat] = entry.split('|');
      return type + '|' + normalizeCoat(coat);
    }))],
  };
}
export function loadState(raw) {
  if (raw?.version === 1) raw = migrateV1(raw);
  if (!raw || raw.version !== VERSION) throw new Error('Unsupported horse save version.');
  if (!Array.isArray(raw.horses) || !raw.horses.length || !raw.horses.every(h =>
    TYPES.includes(h.type) && validCoat(h.coat) && validGenes(h.genes) && /^[a-z0-9-]+$/i.test(h.id) && CAPACITY[h.place] &&
    STATS.every(key => Number.isFinite(h.potential?.[key]) && Number.isFinite(h.training?.[key]))))
    throw new Error('This save is missing its horse records.');
  if (new Set(raw.horses.map(h => h.id)).size !== raw.horses.length ||
      !Array.isArray(raw.tasks) || !raw.tasks.every(t => /^[a-z0-9-]+$/i.test(t.id) && typeof t.title === 'string' &&
        ['work', 'personal'].includes(t.group) && Array.isArray(t.steps) && Array.isArray(t.weekdays) &&
        t.progress && typeof t.progress === 'object') ||
      !Array.isArray(raw.lists?.work) || !Array.isArray(raw.lists?.personal) ||
      !Array.isArray(raw.discovered) || !raw.discovered.every(entry => {
        if (typeof entry !== 'string') return false;
        const [type,coat] = entry.split('|');
        return TYPES.includes(type) && validCoat(coat);
      }) || !raw.games || !raw.settings ||
      ![raw.treats, raw.coins, raw.wins].every(value => Number.isFinite(value) && value >= 0))
    throw new Error('This save has incomplete progress records.');
  return {...raw, ranks: raw.ranks || {}, active: raw.horses.some(h => h.id === raw.active)
    ? raw.active : raw.horses[0].id};
}
export const statCap = (h) => 90 + Math.round(.3 * h.temperament);
export const statsOf = (h) => Object.fromEntries(STATS.map(key =>
  [key, Math.min(statCap(h), h.potential[key] + h.training[key])]));
export function hiddenStats(h) {
  const s = statsOf(h);
  const agility = (s.acceleration + s.form) / 2;
  return {recovery: (agility + s.speed) / 2, waterEntry: (s.speed + s.swim) / 2};
}
export const horseLevel = (h) => 1 + Math.floor(Math.sqrt((h.xp || 0) / 30));
export const space = (state, place) => CAPACITY[place] - state.horses.filter(h => h.place === place).length;
export function addHorse(state, horse) {
  const place = ['pen', 'stable'].find(p => space(state, p) > 0);
  if (!place) return false;
  horse.place = place;
  state.horses.push(horse);
  const entry = horse.type + '|' + horse.coat;
  if (!state.discovered.includes(entry)) state.discovered.push(entry);
  return true;
}

export function foalType(a, b, rng = Math.random) {
  const pair = [a, b].sort().join('/');
  const roll = rng();
  if (pair === 'Pony/Pony') return roll < .02 ? 'Unicorn' : roll < .04 ? 'Pegasus' : 'Pony';
  if (pair === 'Pegasus/Unicorn') return roll < .04 ? 'Alicorn' : (roll < .52 ? 'Pegasus' : 'Unicorn');
  if (a === 'Alicorn' || b === 'Alicorn')
    return roll < .1 ? 'Alicorn' : (a === b || a === 'Pony' || b === 'Pony'
      ? pick(['Unicorn', 'Pegasus'], rng) : (a === 'Alicorn' ? b : a));
  return roll < .5 ? a : b;
}
export function breed(a, b, rng = Math.random) {
  if (!a || !b || a.id === b.id || a.sex === b.sex || a.parents.includes(b.id) || b.parents.includes(a.id) ||
      a.parents.some(id => b.parents.includes(id))) return null;
  const foal = newHorse(foalType(a.type, b.type, rng), undefined, rng);
  foal.parents = [a.id, b.id];
  foal.foal = true;
  foal.breed = pick([a.breed, b.breed], rng) || 'Haflinger';
  foal.name = foal.breed;
  Object.assign(foal,inheritCoat(a,b,foal.type,rng));
  foal.shade = coatShade(foal.coat, rng);
  for (const key of STATS) {
    const values = [a.potential[key], b.potential[key]].sort((x, y) => x - y);
    foal.potential[key] = clamp(randomInt(...values, rng) + randomInt(-2, 2, rng), 1, 120);
  }
  return foal;
}
export function visitLocation(location, rng = Math.random) {
  const weights = LOCATIONS[location];
  let roll = rng() * 100;
  const special = TYPES[weights.findIndex(weight => (roll -= weight) < 0)] || 'Pony';
  const herd = Array.from({length: randomInt(3, 5, rng)}, () => newHorse('Pony', undefined, rng));
  herd[0] = newHorse(special, undefined, rng);
  const index = randomInt(0, herd.length - 1, rng);
  [herd[0], herd[index]] = [herd[index], herd[0]];
  return herd;
}

export const rewardQuote = (difficulty, avoidance) => Math.round((4 + 3 * difficulty) * (1 + .12 * avoidance));
export const shiftHours = t => (t.to - t.from + 24) % 24 || 24;
export function taskBudget(t) {
  return Math.max(rewardQuote(t.difficulty,t.avoidance),t.target * (t.repeat === 'shift' ? shiftHours(t) : 1));
}
export function taskDue(t, date = new Date()) {
  const overnight = t.repeat === 'shift' && t.to < t.from && date.getHours() < t.to;
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() - Number(overnight));
  const today = dateKey(day);
  if (t.repeat === 'once') return true;
  const gap = dayNumber(today) - dayNumber(t.start);
  if (gap < 0) return false;
  if (t.repeat === 'weekdays' || t.repeat === 'shift') return t.weekdays.includes(day.getDay());
  return gap % (t.repeat === 'interval' ? t.every : 1) === 0;
}
export function taskPeriod(t, date = new Date()) {
  if (t.repeat === 'once') return 'once';
  if (t.repeat === 'shift') {
    const hour = date.getHours();
    const onShift = t.to > t.from ? hour >= t.from && hour < t.to : hour >= t.from || hour < t.to;
    if (!onShift) return null;
    return dateKey(date) + 'T' + hour;
  }
  return dateKey(date);
}
export const taskProgress = (t, date = new Date()) => t.progress[taskPeriod(t, date)] || {};
