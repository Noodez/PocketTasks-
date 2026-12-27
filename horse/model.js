import {BREED_NAMES, SPAWN_BREEDS, founderAppearance, wholeInheritance, wholeModelFor, DOMESTIC_EQUINES, WILD_BREEDS, profileName, normalizedHorseAppearance, rollMorphology, inheritAppearance, inheritMorphology, inheritAnatomy, founderCoat} from './wildblood-profiles.js?v=02208';
import {blendCoats, createCoat, inheritCoat, normalizeCoat, validCoat, validCoatMix, validGenes, wildCoat} from './coats.js?v=02208';
import {rollMutationRates,inheritMutationRates,normalizeMutationData,applyMutations,hasMagicHorn,hasMagicWings,magicType} from './mutations.js?v=02208';

export const VERSION = 5;
export const STORE = 'pocket-stable-horses';
export const TYPES = ['Pony', 'Unicorn', 'Pegasus', 'Alicorn'];
export const BREEDS = BREED_NAMES;
export const STAT_NAMES = {
  speed: 'Run speed', endurance: 'Endurance', acceleration: 'Acceleration',
  power: 'Jump power', form: 'Jump form', swim: 'Swim speed',
};
export const STATS = Object.keys(STAT_NAMES);
export const CAPACITY = {pen: 6, stable: 12};
export const LOCATIONS = {
  Forest: [94, 5, 1],
  Meadow: [90, 3, 7],
  Lakeshore: [88, 8, 4],
  Paddock: [94, 3, 3],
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

export const breedName = profileName;
export const typeName = horse => horse.type !== 'Pony' ? horse.type :
  horse.breed==='Shetland'||horse.breed==='Icelandic'?'Pony':
  BREEDS.indexOf(horse.breed)<18?'Horse':BREEDS.indexOf(horse.breed)<22?'Equine':
  BREEDS.indexOf(horse.breed)<29?'Deer':BREEDS.indexOf(horse.breed)<38?'Antelope':
  BREEDS.indexOf(horse.breed)<43?'Camelid':'Giraffid';
export const activeHorse = state => state.horses.find(h => h.place === 'pen' && h.id === state.active) ||
  state.horses.find(h => h.place === 'pen') || null;

const horseNames = [
  'Ash', 'Aspen', 'Atlas', 'Birch', 'Bramble', 'Briar', 'Breeze', 'Brook', 'Cedar',
  'Comet', 'Copper', 'Dawn', 'Dove', 'Echo', 'Ember', 'Fern', 'Flint', 'Frost',
  'Hazel', 'Indigo', 'Ivory', 'Juniper', 'Lark', 'Laurel', 'Maple', 'Meadow', 'Mica',
  'Mist', 'Moss', 'Nova', 'Onyx', 'Opal', 'Pebble', 'Rain', 'Reed', 'Ridge',
  'River', 'Rowan', 'Sable', 'Sage', 'Sequoia', 'Solstice', 'Sorrel', 'Sparrow',
  'Storm', 'Tansy', 'Thistle', 'Vale', 'Wren', 'Yarrow',
];
export function randomHorseName(horses = [], rng = Math.random) {
  const used = new Set(horses.map(horse => horse.name.toLowerCase()));
  const available = horseNames.filter(name => !used.has(name.toLowerCase()));
  return pick(available,rng);
}

export function newHorse(type = 'Pony', name, rng = Math.random, selectedBreed) {
  const temperament = randomInt(0, 100, rng);
  const breed = BREEDS.includes(selectedBreed) ? selectedBreed : pick(SPAWN_BREEDS, rng);
  const color = createCoat(founderCoat(breed,rng)||wildCoat(rng),rng);
  return normalizeMutationData(normalizedHorseAppearance({
    id: uid(), type, name:name ?? randomHorseName([],rng), breed, carriedBreed:null, foal:false, ...color, sex: rng() < .5 ? 'Mare' : 'Stallion',
    potential: Object.fromEntries(STATS.map(key => [key, randomInt(38, 74, rng)])),
    training: Object.fromEntries(STATS.map(key => [key, 0])),
    temperament, xp: 0, parents: [], place: 'pen', appearance:founderAppearance(breed,rng),morphology:rollMorphology(rng),mutationRates:rollMutationRates(rng),
  }));
}
export function freshState() {
  const starter = {...newHorse('Pony',undefined,Math.random,'Haflinger'), ...createCoat('Dapple Gray'), place:'pen'};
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
function migrateV2(raw) {
  if (!Array.isArray(raw.horses)) return raw;
  const byId = new Map(raw.horses.map(h => [h.id,h]));
  return {...raw, version:3, horses:raw.horses.map(h => {
    const breeds = Array.isArray(h.parents) ? h.parents.map(id => byId.get(id)?.breed) : [];
    const carriedBreed = breeds.includes(h.breed) ? breeds.find(breed => BREEDS.includes(breed) && breed !== h.breed) : null;
    return {...h, carriedBreed:carriedBreed || null};
  })};
}
function migrateV3(raw) {
  if (!Array.isArray(raw.horses)) return raw;
  return {...raw, version:4, horses:raw.horses.map(h => ({
    ...h,
    place: h.place === 'stable' ? 'pen' : h.place === 'pen' ? 'stable' : h.place,
    name: h.name === 'Shetland' && h.breed === 'Shetland' ? breedName(h.breed) : h.name,
  }))};
}
function migrateV4(raw) {
  if (!Array.isArray(raw.horses)) return raw;
  const originals = raw.horses.map(horse => horse.coat === 'Silver Dapple'
    ? {...horse,shade:createCoat('Silver Dapple',() => .5).shade} : horse);
  const known = new Map(originals.map(horse => [horse.id,horse]));
  const gray = new Set(['Dapple Gray','Blue Roan','Silver Dapple','Russian Blue','Black']);
  const brown = new Set(['Bay','Dark Bay','Chestnut']);
  const horses = originals.map(horse => {
    if (!brown.has(horse.coat) || horse.parents?.length !== 2) return horse;
    const parents = horse.parents.map(id => known.get(id));
    return parents.every(parent => parent && gray.has(parent.coat)) ?
      {...horse,...blendCoats(...parents)} : horse;
  });
  const discovered = Array.isArray(raw.discovered) ?
    [...new Set([...raw.discovered,...horses.map(horse => horse.type + '|' + horse.coat)])] : raw.discovered;
  return {...raw,version:5,horses,discovered};
}
export function loadState(raw) {
  if (raw?.version === 1) raw = migrateV1(raw);
  if (raw?.version === 2) raw = migrateV2(raw);
  if (raw?.version === 3) raw = migrateV3(raw);
  if (raw?.version === 4) raw = migrateV4(raw);
  if (!raw || raw.version !== VERSION) throw new Error('Unsupported horse save version.');
  if (!Array.isArray(raw.horses) || !raw.horses.length || !raw.horses.every(h =>
    TYPES.includes(h.type) && validCoat(h.coat) && validCoatMix(h.coatMix) && validGenes(h.genes) &&
    (h.carriedBreed == null || (BREEDS.includes(h.carriedBreed) && h.carriedBreed !== h.breed)) &&
    /^[a-z0-9-]+$/i.test(h.id) && CAPACITY[h.place] &&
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
  const normalized={...raw,horses:raw.horses.map(h=>normalizeMutationData(normalizedHorseAppearance(h))),ranks:raw.ranks || {}};
  return {...normalized,active:activeHorse(normalized)?.id || null};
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
export const isFoal = horse => horse.foal === true && horseLevel(horse) < 3;
export const space = (state, place) => CAPACITY[place] - state.horses.filter(h => h.place === place).length;
export function addHorse(state, horse) {
  const place = ['pen', 'stable'].find(p => space(state, p) > 0);
  if (!place) return false;
  horse.place = place;
  if (state.horses.some(h => h.name.toLowerCase() === horse.name.toLowerCase()))
    horse.name = randomHorseName(state.horses);
  state.horses.push(horse);
  state.active = activeHorse(state)?.id || null;
  const entry = horse.type + '|' + horse.coat;
  if (!state.discovered.includes(entry)) state.discovered.push(entry);
  return true;
}

export function foalType(a,b,rng=Math.random) {
  // Each visible magical feature is transmitted independently. A feature absent
  // in both parents can only appear via the separately recorded mutation loci.
  const horns=Number(hasMagicHorn(a))+Number(hasMagicHorn(b));
  const wings=Number(hasMagicWings(a))+Number(hasMagicWings(b));
  let horn=horns===2||(horns===1&&rng()<.5);
  let wing=wings===2||(wings===1&&rng()<.5);
  // Restrict joint expression to preserve the rare Alicorn progression.
  // Different single-form parents: 25% joint transmission * 16% = 4%.
  // An Alicorn parent: 10% joint expression unless both parents are Alicorns.
  if(horn&&wing&&(horns!==2||wings!==2)){
    const cap=(a==='Alicorn'||b==='Alicorn') ? .10 : .04;
    const joint=(horns/2)*(wings/2);
    if(rng()>=cap/joint){
      if(horns===2)wing=false;
      else if(wings===2)horn=false;
      else if(rng()<.5)wing=false;else horn=false;
    }
  }
  return magicType(horn,wing);
}
export function inheritBreed(a,b,rng = Math.random) {
  const parent=rng()<.5?a:b,other=parent===a?b:a;
  return {breed:parent.breed||'Haflinger',carriedBreed:parent.breed!==other.breed?other.breed:null,modelId:wholeModelFor(parent)};
}
export function breed(a, b, rng = Math.random) {
  if (!a || !b || a.id === b.id || a.sex === b.sex || a.parents.includes(b.id) || b.parents.includes(a.id) ||
      a.parents.some(id => b.parents.includes(id))) return null;
  const foal = newHorse(foalType(a.type, b.type, rng), undefined, rng);
  foal.parents = [a.id, b.id];
  foal.foal = true;
  const bodyParent=rng()<.5?a:b, other=bodyParent===a?b:a;
  const colorParent=rng()<.5?a:b, headParent=rng()<.5?a:b;
  Object.assign(foal,{breed:bodyParent.breed,carriedBreed:bodyParent.breed!==other.breed?other.breed:null,
    bodyDonor:bodyParent.id,coatDonor:colorParent.id,headDonor:headParent.id},
    wholeInheritance(bodyParent,colorParent,headParent));
  Object.assign(foal,inheritCoat(a,b,foal.type,rng,{colorParent}));
  const sizes=inheritMorphology(a,b,rng);
  foal.morphology.wingSize=sizes.wingSize;
  foal.morphology.hornSize=sizes.hornSize;
  for (const key of STATS) {
    const values = [a.potential[key], b.potential[key]].sort((x, y) => x - y);
    foal.potential[key] = clamp(randomInt(...values, rng) + randomInt(-2, 2, rng), 1, 120);
  }
  foal.mutationRates=inheritMutationRates(a,b,rng);
  const child=applyMutations(normalizedHorseAppearance(foal),rng);
  // A unicorn horn normally suppresses the inherited natural horn set. Very
  // rarely both are expressed when both traits exist; never invent a horn.
  child.appearance.dualHorns=Boolean(hasMagicHorn(child.type)&&child.appearance.head&&rng()<.02);
  return child;
}
export function visitLocation(location, rng = Math.random) {
  const weights = LOCATIONS[location];
  let roll = rng() * 100;
  const special = TYPES[weights.findIndex(weight => (roll -= weight) < 0)] || 'Pony';
  const pool=location==='Paddock'?DOMESTIC_EQUINES:WILD_BREEDS;
  const herd = Array.from({length: randomInt(3, 5, rng)}, () => newHorse('Pony', undefined, rng,pick(pool,rng)));
  herd[0] = newHorse(special, undefined, rng,pick(pool,rng));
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

