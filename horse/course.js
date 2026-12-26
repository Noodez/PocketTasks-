import {frameForMotion} from './motion.js?v=02207';
import {clamp, hiddenStats, horseLevel, newHorse, pick, randomInt, statsOf} from './model.js?v=02207';

export const RANKS = ['Training', 'Rookie', 'Challenger', 'Elite'];
export const TRAINING = ['speed', 'endurance', 'acceleration', 'power', 'form', 'swim'];
const TERRAIN = ['grass', 'water', 'rough'];
const HURDLES = {grass:'Rail hurdle', rough:'Brush fence', water:'Floating pole'};

export function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ seed >>> 15, seed | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}
export function makeCourse(horse, rank, focus, seed = Math.floor(Math.random() * 2**32)) {
  const rng = seeded(seed ^ (rank ? 0x45bbc9 : 0x754f77));
  const terrain = rank ? ['grass', pick(TERRAIN, rng), 'water', 'rough'].slice(0, rank + 2) :
    focus === 'swim' ? ['grass','water'] : ['grass', focus === 'endurance' ? 'rough' : pick(['grass','rough'], rng)];
  let total = 0;
  const sections = terrain.map((type, i) => {
    const length = randomInt(38, 55, rng) + Math.min(50, 3*(horseLevel(horse)-1)) + rank*6;
    const section = {type, start:total, end:total + length,
      hurdle: total + Math.round(length * (.56 + rng()*.22)), name:HURDLES[type],
      power: 32 + rank*8 + i*2, form: 32 + rank*7 + i*3};
    total += length;
    return section;
  });
  const opponents = rank ? Array.from({length:3}, (_, i) => {
    const opponent = newHorse(pick(['Pony','Unicorn','Pegasus'], rng), ['Juniper','Sunny','Thistle'][i], rng);
    for (const key of Object.keys(opponent.potential)) opponent.potential[key] = 37 + rank*7 + randomInt(0, 22, rng);
    return opponent;
  }) : [];
  const racers = [horse, ...opponents].map(h => ({
    horse:h, stats:statsOf(h), hidden:hiddenStats(h), pace:0, distance:0,
    terrain:'grass', section:0, cleared:new Set(), jump:0, stumble:0, finish:null,
  }));
  return {rank, focus, seed, total, sections, racers, time:0, speed:1, rng, events:[], done:false};
}
export function tickCourse(course, wallTime) {
  let remaining = Math.min(.1, wallTime) * course.speed;
  while (remaining > 0 && !course.done) {
    const dt = Math.min(.03, remaining);
    remaining -= dt;
    course.time += dt;
    for (const [i, racer] of course.racers.entries()) {
      if (racer.finish !== null) continue;
      advanceRacer(course, racer, i, dt);
    }
    if (course.racers[0].finish !== null) course.done = true;
  }
}
function advanceRacer(course, r, lane, dt) {
  const section = course.sections.find(s => r.distance < s.end) || course.sections.at(-1);
  const index = course.sections.indexOf(section);
  if (section.type !== r.terrain) {
    if (section.type === 'water' || r.terrain === 'water')
      r.pace *= clamp(.38 + r.hidden.waterEntry / 160, .38, .94);
    else r.pace *= .88;
    r.terrain = section.type;
  }
  r.section = index;
  r.jump = Math.max(0, r.jump - dt);
  r.stumble = Math.max(0, r.stumble - dt);
  const stamina = Math.max(.62, 1 - Math.max(0, course.time - (8 + r.stats.endurance / 2)) * .012);
  const top = section.type === 'water' ? (2 + r.stats.swim / 15) :
    (3 + r.stats.speed / 9) * stamina * (section.type === 'rough' ? .81 : 1);
  const recovering = r.stumble > 0;
  const acceleration = (1.2 + r.stats.acceleration / 16) * (recovering ? .45 + r.hidden.recovery / 100 : 1);
  r.pace += clamp(top - r.pace, -8 * dt, acceleration * dt);
  const next = Math.min(course.total, r.distance + r.pace*dt);
  if (next >= section.hurdle && !r.cleared.has(index)) {
    r.cleared.add(index);
    const momentum = clamp((r.pace / top - .75) * 25, -15, 7);
    const odds = clamp(75 + (r.stats.power - section.power)*.7 + (r.stats.form - section.form)*.65 + momentum, 12, 98);
    const success = course.rng()*100 < odds;
    if (success) r.jump = .55;
    else { r.pace = 0; r.stumble = 1.4; }
    if (!lane) course.events.unshift(success ? 'Cleared the ' + section.name.toLowerCase() :
      'Missed the ' + section.name.toLowerCase() + ' · building momentum again');
    if (!success) { r.distance = section.hurdle; return; }
  }
  r.distance = next;
  if (next >= course.total) r.finish = course.time;
}
export function racePose(r,time){
 if(r.jump)return r.jump>.38?'jump':r.jump>.14?'jumpB':'landing';
 if(r.terrain==='water')return frameForMotion('strokeA',time*1000);
 if(r.pace<1)return 'stand';
 if(r.pace<3)return frameForMotion('walk',time*1000);
 return frameForMotion(r.pace<4.5?'stride':'run',time*1000);
}
export function courseResult(course) {
  const player = course.racers[0];
  return {
    place: 1 + course.racers.slice(1).filter(r => r.finish !== null && (player.finish === null || r.finish < player.finish)).length,
    distance: Math.round(player.distance),
  };
}

