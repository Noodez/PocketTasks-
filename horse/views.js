import {fullscreenButton} from './fullscreen.js?v=023014';
import {POSE_CELLS,posePosition} from './motion.js?v=02209';
import {coatLabel, createCoat} from './coats.js?v=02209';
import {MUTATION_RATE_SCHEMA,mutationRatesFor,anyMutationChance,mutationChanceLabel} from './mutations.js?v=02209';
import {BREEDS, CAPACITY, LOCATIONS, STAT_NAMES, TYPES, breedName, dateKey, esc, typeName, horseLevel, isFoal, taskBudget,
  space, statsOf, taskDue, taskPeriod, taskProgress} from './model.js?v=02209';
import {RANKS, TRAINING} from './course.js?v=02209';
import {GAMES,GAME_MODES,gameMode,gameProgress,gameView,gameStreak,streakDisplay} from './games.js?v=023014';

import {SPAWN_GROUPS,SPAWN_BREEDS,wholeModelFor,MODEL_BREEDS, founderCoat} from './wildblood-profiles.js?v=02209';
import {artStyle} from './art.js?v=02209';

export const poseCells=POSE_CELLS;
export function sprite(horse,pose='forward'){
 const foal=isFoal(horse),{image,key,rows,pending}=artStyle(horse),[x,y]=posePosition(pose,rows);
 return '<span class="pony'+(foal?' foal':'')+'" data-pony-art="'+key+'" data-art-loading="'+Boolean(pending)+'" data-atlas-rows="'+rows+'" data-sprite-pose="'+pose+'" style="--pony-image:'+image+';--atlas-size:400% '+rows*100+'%;--pose-x:'+x+'%;--pose-y:'+y+'%" aria-hidden="true"></span>';
}
export function appCard(route, icon, title, description) {
  return '<a class="app-card" href="#' + route + '"><span class="app-icon" aria-hidden="true">' + icon +
    '</span><strong>' + title + '</strong><small>' + description + '</small></a>';
}
export const back = (route, label) => '<a class="back" href="#' + route + '">‹ ' + label + '</a>';
export const choice = (value, label, selected) => '<option value="' + esc(value) + '"' +
  (String(value) === String(selected) ? ' selected' : '') + '>' + esc(label) + '</option>';

export const breedChoices = selected => SPAWN_GROUPS.map(group=>'<optgroup label="'+esc(group.label)+'">'+group.breeds.map(b=>choice(b,breedName(b),selected)).join('')+'</optgroup>').join('');
export function breedGuideView(){
  return back('collection','Collection')+'<h1>Breed guide</h1><p class="detail">13 collectible models. A hybrid inherits an entire model and a separate coat and markings. Existing breeds keep their saved identities.</p>'+SPAWN_GROUPS.slice(0,2).map(group=>'<section class="panel breed-guide"><h2>'+esc(group.label)+'</h2><div class="whole-model-guide">'+group.breeds.map(breed=>'<div>'+sprite({id:'guide-'+breed,type:'Pony',breed,...createCoat(founderCoat(breed,()=>.2)||'Chestnut',()=>.5)},'stand')+'<small>'+esc(breedName(breed))+'</small></div>').join('')+'</div></section>').join('');
}
export function statsView(horse) {
  const stats = statsOf(horse);
  return '<div class="stat-grid">' + Object.entries(STAT_NAMES).map(([key,label]) =>
    '<div><span>' + label + '</span><strong>' + stats[key] + '</strong></div>').join('') + '</div>';
}
export function stableHome(state, horse) {
  return (horse ? '<section class="hero"><div><p class="eyebrow">Active in the Pen</p><h1>' + esc(horse.name) +
    '</h1><p>' + esc(breedName(horse.breed)) + ' · ' + typeName(horse) + ' · Level ' + horseLevel(horse) + '</p><a class="button secondary" href="#horse/' + horse.id +
    '">View horse</a></div><div class="hero-pony">' + sprite(horse,'stand') + '</div></section>' :
    '<section class="panel"><h1>Your Pen</h1><p>Bring a horse into the Pen to set your active racer.</p><a href="#herd">Open herd</a></section>') + '<div class="app-grid">' +
    appCard('catch','♧','Catch-a-Creature','Explore the wild') + appCard('herd','⌂','Herd','Pen party and Stable storage') +
    appCard('breed','♡','Breeding','Pair creatures and raise foals') + appCard('fun','⚑','Training & races','Practice and compete') + appCard('hybrids','✧','Hybrids','Generate and flag random hybrids') + '</div>';
}
export const tasksHome = state => '<h1>Tasks</h1><div class="app-grid">' +
  appCard('work','▤','Work Tasks','Shift checklists and routines') +
  appCard('personal','✓','Personal Tasks & Goals','Habits, projects and milestones') +
  appCard('rewards','✦','Rewards','Brain games, breaks and movement') + '</div>' + dailyQuest(state);
function dailyQuest(state) {
  const daily = state.daily?.date === dateKey() ? state.daily : {count:0, claimed:false};
  const count = Math.min(daily.count,3);
  return '<section class="panel daily-quest"><h2>Daily quest</h2><p>Complete three tasks today · ' +
    count + ' / 3</p><button class="secondary" data-action="daily-quest"' +
    (count < 3 || daily.claimed ? ' disabled' : '') + '>' + (daily.claimed ? 'Claimed' : 'Claim 3 treats') + '</button></section>';
}
export const utilitiesHome = () => '<h1>Utilities</h1><div class="app-grid">' +
  appCard('settings','⚙','Settings','Display and reminders') +
  appCard('collection','▦','Collection','Discovered creatures and coats') +
  appCard('save','⇅','Save data','Export or import progress') + '</div>';

export function taskList(state, group, currentList) {
  const label = group === 'work' ? 'Work Tasks' : 'Personal Tasks & Goals';
  const tasks = state.tasks.filter(t => t.group === group && (!currentList || t.list === currentList));
  const now = new Date();
  const cards = tasks.map(t => ({t, progress:taskProgress(t, now)}))
    .sort((a,b) => (Number((a.progress.count || 0) >= a.t.target) - Number((b.progress.count || 0) >= b.t.target)))
    .map(({t,progress}) => {
      const enabled = taskDue(t, now) && taskPeriod(t, now) !== null, count = progress.count || 0;
      const details = [t.list, t.kind === 'goal' ? 'Goal' : '', t.repeat === 'once' ? '' :
        ({daily:'Daily', weekdays:'Selected days', interval:'Every ' + t.every + ' days', shift:'Hourly during shift'})[t.repeat],
        t.dueDate ? 'Due ' + t.dueDate : '', t.reminder ? 'Reminder ' + t.reminder : ''].filter(Boolean);
      return '<article class="panel"><div class="row spread"><h2>' + esc(t.title) + '</h2><button class="secondary small" data-action="task-edit" data-id="' +
        t.id + '">Edit</button></div><p class="detail">' + esc(details.join(' · ')) + '</p>' +
        (t.notes ? '<p class="notes">' + esc(t.notes) + '</p>' : '') +
        (t.steps.length ? '<ul class="checks">' + t.steps.map((step,i) => '<li><label><input type="checkbox" data-step="' + i +
          '" data-id="' + t.id + '"' + ((progress.steps || []).includes(i) ? ' checked' : '') + (!enabled ? ' disabled' : '') +
          '> ' + esc(step) + '</label></li>').join('') + '</ul>' : '') +
        '<div class="row"><button data-action="task-done" data-id="' + t.id + '"' + (!enabled || count >= t.target ? ' disabled' : '') +
        '>' + (count >= t.target ? 'Completed' : t.target === 1 ? 'Complete' : 'Log one · ' + count + '/' + t.target) +
        '</button>' + (t.target === 1 && !progress.started && count === 0 ? '<button class="secondary" data-action="task-start" data-id="' +
        t.id + '"' + (!enabled ? ' disabled' : '') + '>Start small</button>' : '') +
        '<span class="detail">' + taskBudget(t) + ' treats ' + (t.repeat === 'shift' ? 'per shift' : 'total') + '</span></div></article>';
    });
  return back('tasks','Tasks') + '<h1>' + label + '</h1><div class="row">' +
    '<label>List <select id="list-filter">' + choice('', 'All lists', currentList) +
    state.lists[group].map(l => choice(l,l,currentList)).join('') + '</select></label>' +
    '<button data-action="task-edit">New task</button></div><form id="list-form" class="list-entry">' +
    '<label>New list <input name="name" required maxlength="35"></label><button class="secondary">Add list</button></form>' +
    (cards.join('') || '<p class="empty">This list is ready for its first task.</p>');
}
export function taskEditor(state, group, task, currentList) {
  const t = task || {title:'', kind:'task', notes:'', steps:[], difficulty:2, avoidance:0, repeat:'once',
    target:1, start:dateKey(), dueDate:'', reminder:'', from:16, to:23, every:7, weekdays:[1,2,3,4,5],
    list:currentList || state.lists[group][0]};
  const ratings = ['Very easy','Easy','Normal','Hard','Very hard'].map((l,i) => choice(i,l,t.difficulty)).join('');
  const avoidance = ['Ready','A little','Putting it off','Really avoiding it','Stuck on it']
    .map((l,i) => choice(i,l,t.avoidance)).join('');
  return '<dialog open class="task-editor"><form id="task-form"><h2>' + (task ? 'Edit task' : 'New task') + '</h2>' +
    '<label>Task name<input name="title" required maxlength="100" value="' + esc(t.title) + '"></label>' +
    '<div class="form-grid"><label>List<select name="list">' + state.lists[group].map(l => choice(l,l,t.list)).join('') +
    '</select></label><label>Type<select name="kind">' + choice('task','Task',t.kind) + choice('goal','Goal',t.kind) +
    '</select></label><label>Difficulty<select name="difficulty">' + ratings + '</select></label>' +
    '<label>How much are you putting it off?<select name="avoidance">' + avoidance + '</select></label>' +
    '<label>Repeats<select name="repeat">' + Object.entries({once:'Never',daily:'Daily', weekdays:'Selected weekdays',
      interval:'Every N days',shift:'Every hour during shift'}).map(([k,l]) => choice(k,l,t.repeat)).join('') + '</select></label>' +
    '<label>Completions per period<input name="target" type="number" min="1" max="100" value="' + t.target + '"></label>' +
    '<label>Start date<input name="start" type="date" value="' + esc(t.start) + '"></label>' +
    '<label>Due date<input name="dueDate" type="date" value="' + esc(t.dueDate) + '"></label>' +
    '<label>Reminder time<input name="reminder" type="time" value="' + esc(t.reminder) + '"></label>' +
    '<label data-schedule="interval">Repeat every (days)<input name="every" type="number" min="1" max="365" value="' + t.every + '"></label>' +
    '<label data-schedule="shift">Shift starts (hour)<input name="from" type="number" min="0" max="23" value="' + t.from + '"></label>' +
    '<label data-schedule="shift">Shift ends (hour, 24 = midnight)<input name="to" type="number" min="1" max="24" value="' + t.to + '"></label></div>' +
    '<fieldset data-schedule="shift weekdays"><legend>Days</legend>' +
    ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day,i) => '<label><input name="weekdays" value="' + i + '" type="checkbox"' +
      (t.weekdays.includes(i) ? ' checked' : '') + '> ' + day + '</label>').join('') + '</fieldset>' +
    '<label>Notes<textarea name="notes" maxlength="800">' + esc(t.notes) + '</textarea></label>' +
    '<label>Subtasks or milestones (one per line)<textarea name="steps" maxlength="1000">' + esc(t.steps.join('\n')) + '</textarea></label>' +
    '<output id="reward-quote"></output><div class="row"><button>Save task</button><button type="button" class="secondary" data-action="task-close">Cancel</button>' +
    (task ? '<button type="button" class="secondary" data-action="task-delete" data-id="' + task.id + '">Delete</button>' : '') +
    '</div></form></dialog>';
}

export function rewardsView(state, game) {
  if (game){
    const kind=game.key==='maze'?'maze':'game';
    return '<div class="game-toolbar"><button class="link" data-action="games-back">‹ Rewards</button></div><section class="panel game '+(game.key==='maze'?'maze-game':'game-'+game.key)+'">'+gameView(game,state)+'<div class="game-fullscreen-actions">'+fullscreenButton(kind,'entry')+'</div></section>'+fullscreenButton(kind,'exit');
  }
  const mode=gameMode(state.settings?.brainDifficulty);
  return back('tasks','Tasks') + '<h1>Rewards</h1><h2>Brain games</h2>'+
    '<section class="panel brain-game-difficulty"><p class="detail">Choose your challenge · suggested age ranges</p><div class="game-mode-picker" role="group" aria-label="Brain game difficulty">'+Object.entries(GAME_MODES).map(([key,info])=>'<button class="'+(mode===key?'':'secondary')+'" data-action="game-mode" data-mode="'+key+'" aria-pressed="'+(mode===key)+'"><strong>'+info.label+'</strong><small>'+info.ages+'</small><small>'+info.description+'</small></button>').join('')+'</div><p class="detail">All modes are available to everyone. Ratings are saved separately. Clear a game for one treat. Three consecutive mistake-free clears in a game unlock 2× XP. One mistake breaks only that game’s streak. Streaks are saved and never expire.</p></section><div class="game-list">' +
    Object.entries(GAMES).map(([key,label]) => {
      const tier=gameProgress(state,key,mode).rating;
      return '<article class="panel"><h3>'+label+'</h3><p class="detail">Rating '+tier+' / 1,000</p>'+streakDisplay(gameStreak(state,key))+'<div class="row"><button data-action="game" data-key="'+key+'" data-mode="'+mode+'">Play</button>'+
        (tier>1?'<button class="secondary" data-action="game" data-key="'+key+'" data-mode="'+mode+'" data-easy="yes">Practice</button>':'')+
        '</div></article>';
    }).join('') + '</div><h2>Reset & movement</h2><div class="game-list">' +
    [['reset','Take a quiet minute','Set your work down and take a minute to pause.'],
      ['stretch','Stretch break','Try a brief stretch or walk that feels comfortable.'],
      ['reflect','One good thing','Think of one thing that went okay today.']].map(([id,title,copy]) =>
      '<article class="panel"><h3>' + title + '</h3><p>' + copy + '</p><button class="secondary" data-action="break-done" data-id="' + id +
      '"' + (state.activity?.[id] === dateKey() ? ' disabled' : '') + '>' +
      (state.activity?.[id] === dateKey() ? 'Completed today' : 'Done · 1 treat') + '</button></article>').join('') + '</div>';
}

const foalBadge = horse => isFoal(horse) ? '<span class="foal-badge">Foal</span>' : '';

export function herdView(state, sort) {
  const horseCard = (h) => '<a class="horse-card" href="#horse/' + h.id + '">' + sprite(h,'stand') + foalBadge(h) + '<strong>' + esc(h.name) +
    '</strong><small>' + esc(breedName(h.breed)) + (h.type === 'Pony' ? '' : ' · ' + h.type) + ' · Lv ' + horseLevel(h) + (h.id === state.active ? ' · Active' : '') + '</small><small>' + esc(coatLabel(h)) + '</small></a>';
  return back('stable','Creatures') + '<h1>Your herd</h1>' + (state.shetlandAdopted ? '' :
    '<section class="panel pony-adoption"><div><h2>Shetland Pony</h2><p>One pony is available to join your herd.</p></div><button data-action="adopt-shetland">Adopt pony</button></section>') + '<label>Sort <select id="herd-sort">' +
    choice('arrival','Arrival',sort) + choice('level','Level',sort) + choice('name','Name',sort) + '</select></label>' +
    ['pen','stable'].map(place => {
      const horses = state.horses.filter(h => h.place === place);
      if (sort === 'level') horses.sort((a,b) => b.xp - a.xp);
      if (sort === 'name') horses.sort((a,b) => a.name.localeCompare(b.name));
      return '<h2>' + (place === 'stable' ? 'Stable storage' : 'Pen party') + ' <small>' + horses.length + ' / ' + CAPACITY[place] +
        '</small></h2><div class="horse-grid">' + (horses.map(horseCard).join('') || '<p class="empty">There’s room for a horse here.</p>') + '</div>';
    }).join('');
}
export function horseView(state, horse) {
  if (!horse) return herdView(state, 'arrival');
  const parents = horse.parents.map(id => state.horses.find(h => h.id === id) || state.ancestors?.[id]).filter(Boolean);
  const children = state.horses.filter(h => h.parents.includes(horse.id));
  const related = (h) => state.horses.some(p => p.id === h.id) ? '<a href="#horse/' + h.id + '">' + esc(h.name) + '</a>' : esc(h.name);
  const mutationName=k=>k.replaceAll('.',' · ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
  const mutationPanel='<details class="panel"><summary>Genetic mutation rates</summary><p>Chance of at least one spontaneous mutation in a birth with these gene rates: '+mutationChanceLabel(anyMutationChance(horse))+'. Individual gene rates are inherited and range from '+MUTATION_RATE_SCHEMA.min+'% to '+MUTATION_RATE_SCHEMA.max+'%.</p>'+
    (horse.mutations?.length?'<h3>Mutations at birth</h3>'+horse.mutations.map(e=>'<p>'+esc(mutationName(e.gene))+': '+esc(e.before??'None')+' → '+esc(e.after??'None')+'</p>').join(''):'<p>No recorded mutations at birth.</p>')+
    '<div class="mutation-rate-list">'+Object.entries(mutationRatesFor(horse)).map(([k,p])=>'<div><span>'+esc(mutationName(k))+'</span><strong>'+mutationChanceLabel(p)+'</strong></div>').join('')+'</div></details>';
  return back('herd','Herd') + '<section class="hero"><div>' + foalBadge(horse) + '<h1>' + esc(horse.name) + '</h1><p>' + esc(breedName(horse.breed)) + ' · ' + typeName(horse) + ' · ' +
    horse.sex + ' · ' + esc(coatLabel(horse)) + '</p><p>Level ' + horseLevel(horse) + ' · ' + Math.floor(horse.xp) + ' XP</p></div>' +
    '<div class="hero-pony">' + sprite(horse,'stand') + '</div></section>' + statsView(horse) +
    '<section class="panel"><h2>Family record</h2><p>Parents · ' + (parents.map(related).join(', ') || 'Unknown') +
    '</p><p>Foals · ' + (children.map(related).join(', ') || 'None yet') + '</p>' +
    (horse.carriedBreed ? '<p>Breed genes · ' + esc(breedName(horse.breed)) + ' / ' + esc(breedName(horse.carriedBreed)) + '</p>' : '') + '</section>' + mutationPanel +
    '<form id="rename-form" class="panel row"><label>Name <input name="name" maxlength="25" required value="' +
    esc(horse.name) + '"></label><button>Rename</button><button type="button" class="secondary" data-action="suggest-name">Suggest a name</button></form><div class="row"><button data-action="feed-horse">Feed a treat</button>' +
    (horse.place === 'pen' ? '<button data-action="activate" ' + (state.active === horse.id ? 'disabled' : '') +
    '>Set active</button>' : '') + '<button class="secondary" data-action="move-horse">' +
    (horse.place === 'stable' ? 'Move to Pen' : 'Move to Stable storage') + '</button>' +
    (state.horses.length > 1 ? '<button class="secondary danger" data-action="release">Set free</button>' : '') + '</div>';
}
export function breedingView(state) {
  const mares = state.horses.filter(h => h.sex === 'Mare'), stallions = state.horses.filter(h => h.sex === 'Stallion');
  const option = h => choice(h.id, h.name + ' · ' + breedName(h.breed) + ' · ' + typeName(h) + ' · ' + coatLabel(h));
  const guide = '<details class="panel"><summary>Breed and coat inheritance</summary>' +
    '<p>Pair Silver Bay or Silver Dapple parents for a chance at Russian Blue in a magical foal. Pair two Russian Blues, or Russian Blue with Blue, for a chance at Blue.</p>' +
    '<p>Foals usually copy a parent’s visible coat or blend the two. Small shade variations and magical colors can still appear. Green mixes are especially rare.</p>' +
    '<p>Different breeds produce one parent’s visible breed and carry the other. In a same-breed pairing, a carried breed has one 25% chance to show, and a throwback keeps the original breed as its second gene.</p><p>Each inherited mutation rate gives its gene a small independent chance of spontaneous change. These rates are separate from normal inherited variation and existing magical lineage rules.</p></details>';
  return back('stable','Creatures') + '<h1>Breeding</h1><section class="panel"><p>Pair a mare and a stallion to inherit stats and discover new lineages.</p>' +
    '<p>' + (space(state,'pen') + space(state,'stable')) + ' available herd spaces</p>' +
    (mares.length && stallions.length ? '<form id="breed-form"><div class="form-grid"><label>Mare<select name="mare">' +
      mares.map(option).join('') + '</select></label><label>Stallion<select name="stallion">' + stallions.map(option).join('') +
      '</select></label></div><button>Breed pair</button></form>' : '<p>Find a mare and a stallion to start a pairing.</p>') + '</section>' + guide;
}
export function catchView(location, herd, selected, state) {
  if (!location) return back('stable','Creatures') + '<h1>Catch-a-Creature</h1><div class="app-grid">' +
    Object.keys(LOCATIONS).map((name,i) => appCard('catch/' + name, ['♣','✿','≈','⌂'][i],name,
      ['Quiet woodland clearing','Open grasslands','Reeds and shallow water','Meet domestic horse breeds'][i])).join('') + '</div>';
  return back('catch','Locations') + '<h1>' + esc(location) + '</h1><div class="clearing ' + location.toLowerCase() +
    '" aria-label="Creatures wandering in ' + esc(location) + '">' + herd.map((horse,i) =>
    '<button class="wild-horse" data-action="approach" data-id="' + horse.id + '" aria-label="Approach ' + esc(breedName(horse.breed)) + (horse.type === 'Pony' ? '' : ' ' + horse.type) +
    '" style="--wild-x:' + (5 + (i%3)*30) + '%;--wild-y:' + (21 + Math.floor(i/3)*34 + i%2*6) + '%;--wild-delay:' + (-i*1.17) +
    's">' + sprite(horse,'stand') + '<small>' + esc(breedName(horse.breed)) + (horse.type === 'Pony' ? '' : ' · ' + horse.type) + '</small></button>').join('') +
    '</div><div class="row"><button class="secondary" data-action="visit-again">Visit again</button></div>' +
    (selected ? '<section class="panel"><h2>' + esc(breedName(selected.breed)) + ' · ' + esc(coatLabel(selected)) + '</h2><p>' + selected.sex + ' · ' + typeName(selected) +
    '</p><div class="row"><button data-action="catch-horse">Offer a treat</button><span>' + state.treats + ' treats available</span></div></section>' :
    '<p class="detail">Tap a creature to approach it.</p>');
}
export const funView = (state, horse) => !horse ? back('stable','Creatures') +
  '<h1>Training & races</h1><p>Move a horse from Stable storage into the Pen to race.</p><a class="button" href="#herd">Open herd</a>' : back('stable','Creatures') + '<h1>Training & races</h1><p>Active horse · ' +
  esc(horse.name) + '</p>' + statsView(horse) + '<section class="panel"><h2>Level 0 · Training</h2><form id="train-form">' +
  '<label>Focus<select name="focus">' + TRAINING.map(key => choice(key,STAT_NAMES[key])).join('') +
  '</select></label><button>Start training</button></form></section><section class="panel"><h2>Races</h2><div class="row">' +
  RANKS.slice(1).map((name,i) => '<button data-action="start-race" data-rank="' + (i+1) + '"' +
  (i > 0 && !(state.ranks[i] >= 1) ? ' disabled' : '') + '>' + name + '</button>').join('') +
  '</div><p class="detail">Win a rank to unlock the next one.</p></section>';

export const trackLength = course => course.total + 24;
export const trackPosition = (course, distance) => 100*(12 + distance)/trackLength(course);

export function courseView(course) {
  const terrain = course.sections.map(s => '<span class="' + s.type + '" style="flex:' + (s.end-s.start) +
    '" title="' + s.type + '"></span>').join('');
  const post = (kind, distance, label) => '<span class="course-post ' + kind + '" style="left:' +
    trackPosition(course,distance) + '%" title="' + label + '"></span>';
  const landscape = '<div class="terrain"><span class="grass" style="flex:12"></span>' + terrain +
    '<span class="' + course.sections.at(-1).type + '" style="flex:12"></span></div>' +
    post('start-post',0,'Start') + post('finish-post',course.total,'Finish') +
    course.sections.map(s => '<span class="hurdle ' + s.type + '" style="left:' +
      trackPosition(course,s.hurdle) + '%" title="' + esc(s.name) + '"><i></i></span>').join('');
  const map = '<div class="course-map" aria-hidden="true">' + terrain + course.racers.map((_,i) =>
    '<i class="map-racer" data-lane="' + i + '" id="map-' + i + '"></i>').join('') + '</div>';
  return '<div class="course-heading"><div><p class="eyebrow">' + (course.rank ? 'Pocket Stable Derby' : 'Practice course') +
    '</p><h1>' + RANKS[course.rank] + '</h1></div><span class="course-distance" id="course-distance">0 / ' +
    course.total + ' m</span></div>' + map +
    '<div class="course" id="course-scene">' +
    course.racers.map((r,i) => '<section class="lane" data-lane="' + i + '"><div class="lane-name"><b>' + (i+1) +
    '</b><strong>' + esc(r.horse.name) + '</strong>' + (i === 0 ? '<small>YOU</small>' : '') +
    '<span class="lane-gap" id="lane-gap-' + i + '"></span></div>' +
    '<div class="lane-track"><div class="track-world" aria-hidden="true">' + landscape +
    '<span class="runner" id="lane-' + i + '" style="left:' + trackPosition(course,0) + '%">' +
    sprite(r.horse,'stand') + '</span></div></div></section>').join('') +
    '</div><p id="course-status" class="detail course-status">Ready</p>' +
    '<div class="row playback" aria-label="Playback speed">' + [1,2,3,5].map(speed =>
    '<button data-action="pace" data-speed="' + speed + '" aria-pressed="' + (speed === course.speed) + '">' + speed + '×</button>').join('') +
    '<button class="secondary" data-action="finish-course">' + (course.rank ? 'Leave race' : 'Finish training') +
    '</button></div><details class="panel"><summary>Horse stats</summary>' + statsView(course.racers[0].horse) + '</details>';
}
export function resultView(result) {
  return back('fun','Training & races') + '<section class="panel"><h1>' +
    (result.rank ? 'Finished #' + result.place : 'Training finished') + '</h1><p>' +
    result.distance + ' m · +' + result.xp + ' horse XP · +' + result.coins + ' coins</p>' +
    (result.gain ? '<p>+' + result.gain + ' ' + STAT_NAMES[result.focus] + '</p>' : '') +
    '<p>' + esc(result.events.slice(0, 8).reverse().join(' · ')) + '</p><div class="row">' +
    '<a class="button" href="#fun">Continue</a><button class="secondary" data-action="feed-result"' +
    (result.fed ? ' disabled' : '') + '>Feed ' + esc(result.horse.name) + ' a treat</button></div></section>';
}

