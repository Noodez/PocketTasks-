function newPet(a,i){
  const rarity=collectibleSpecies.includes(i)?rollPetRarity():speciesTier[i];
  return {id:i,name:a[0],rarity,xp:0,hp:100,equipped:null,items:[],owned:[],
    training:{speed:0,swim:0,climb:0,endure:0,recover:0},energy:100,lastEnergy:Date.now(),
    genetics:rollGenetics(i,rarity),trainingXP:{},skillXP:{},skillLevels:{}};
}
function freshProfile(){return {id:id(),name:'Trainer',username:'',gender:'',bio:'',avatar:'🌟',created:Date.now()}}
const defaultState=()=>({tasks:[],pets:animals.map((a,i)=>newPet(a,i)),races:{wins:0,entered:0},active:0,coins:150,globalXP:0,counters:{tasks:0,daily:0,repeat:0,once:0,subtasks:0},loginDates:[],quests:{daily:[],bonus:[],dailyPeriod:'',bonusPeriod:''},settings:{bg:'#f4eef9',card:'#fffaff',ink:'#322b43',accent:'#9a6ad8',compact:false,confirmDelete:true},history:[],lastSeen:localDate(),started:false,unlockOrder:[],profile:freshProfile(),version:CURRENT_VERSION,starterReintro:false,starterChoices:[],adoptionChoices:[],area:1,medals:{},rivalRatings:{}});
const CURRENT_VERSION=18;
// Migrations are incremental: future releases add migrateV3, migrateV4, etc.
function migrateV2(data){let d=defaultState();data.settings={...d.settings,...(data.settings||{})};data.profile={name:'Trainer',bio:'',...(data.profile||{})};data.shopPrefs={large:true,...(data.shopPrefs||{})};data.pets=animals.map((a,i)=>({...d.pets[i],...(Array.isArray(data.pets)?data.pets[i]:{}) ,owned:Array.isArray(data.pets?.[i]?.owned)?data.pets[i].owned:[]}));data.version=2;return data}
function migrateV3(data){let hasProgress=!!(data.tasks?.length||data.globalXP||data.history?.length||data.loginDates?.length>1||data.pets?.some(p=>p.xp||p.owned?.length));data.started=hasProgress;data.unlockOrder=hasProgress?animals.slice(0,legacySpeciesCount).map((_,i)=>i).filter(i=>level(Number(data.globalXP)||0)>=animals[i][3]):[];if(hasProgress&&!data.unlockOrder.includes(data.active||0))data.unlockOrder.unshift(data.active||0);data.version=3;return data}
function migrateV4(data){data.pets=(data.pets||[]).map(p=>({...p,training:p.training||{speed:0,swim:0,climb:0,endure:0,recover:0},energy:typeof p.energy==='number'?p.energy:100,lastEnergy:Date.now()}));data.races=data.races||{wins:0,entered:0};data.version=4;return data}
function migrateV5(data){data.version=5;return data}
function migrateV6(data){(data.pets||[]).forEach(p=>p.trainingXP=p.trainingXP||{});data.version=6;return data}
function migrateV7(data){(data.pets||[]).forEach((p,i)=>{p.genetics=p.genetics||rollGenetics(i);p.skillXP=p.skillXP||{};p.skillLevels=p.skillLevels||{}});data.version=7;return data}
function migrateV8(data){data.starterChoices=Array.isArray(data.starterChoices)?data.starterChoices:[];data.version=8;return data}
function migrateV9(data){data.area=Math.max(1,Number(data.area)||1);data.medals=data.medals||{};data.version=9;return data}
function migrateV12(data){data.version=12;return data}
function migrateV11(data){data.rivalRatings=data.rivalRatings||{};data.version=11;return data}
function migrateV10(data){for(let t of data.tasks||[]){t.mode=t.mode||'check';t.counts=t.counts||{}}data.version=10;return data}
function migrateV13(data){data.profile={...freshProfile(),...(data.profile||{})};data.version=13;return data}
function migrateV14(data){data.profile={...freshProfile(),...(data.profile||{})};data.profile.username=String(data.profile.username|| (data.profile.name!=='Trainer'?data.profile.name:'') || '').trim().slice(0,40);data.version=14;return data}
function migrateV15(data){data.version=15;return data}
function migrateV16(data){for(let p of data.pets||[])p.items=p.items||[];for(let t of data.tasks||[])t.difficulty=t.difficulty??2;data.version=16;return data}
function migrateV17(data){
  data.starterReintro=!!data.started;
  if(data.starterReintro)data.starterChoices=[];
  data.version=17;
  return data;
}
function migrateV18(data){
  const kept=new Set([...(Array.isArray(data.unlockOrder)?data.unlockOrder:[]),...(data.started?[data.active]:[])]);
  for(const [i,pet] of (Array.isArray(data.pets)?data.pets:[]).entries()){
    if(!pet)continue;
    const experienced=kept.has(i)||pet.xp>0||pet.owned?.length;
    if(experienced||!collectibleSpecies.includes(i)){
      pet.rarity=speciesTier[i]??0;
    }else{
      pet.rarity=rollPetRarity();
      pet.genetics=rollGenetics(i,pet.rarity);
    }
  }
  data.version=18;
  return data;
}
const migrations={18:migrateV18,17:migrateV17,16:migrateV16,15:migrateV15,14:migrateV14,13:migrateV13,12:migrateV12,11:migrateV11,10:migrateV10,9:migrateV9,2:migrateV2,3:migrateV3,4:migrateV4,5:migrateV5,6:migrateV6,7:migrateV7,8:migrateV8};
function upgradeSave(raw){let data=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};let v=Number(data.version)||1;if(v>CURRENT_VERSION)throw Error('This save is from a newer version of Pocket Stable.');while(v<CURRENT_VERSION){if(!migrations[v+1])throw Error('Missing save migration '+(v+1));data=migrations[++v](data)}let d=defaultState();data={...d,...data};data.settings={...d.settings,...data.settings};data.coins=Number.isFinite(Number(data.coins))?Math.max(0,Number(data.coins)):150;data.profile={...d.profile,...data.profile};data.profile.username=String(data.profile.username||(data.profile.name!=='Trainer'?data.profile.name:'')||'').trim().slice(0,40);data.profile.name=data.profile.username||'Trainer';data.shopPrefs={large:true,...data.shopPrefs};data.pets=animals.map((a,i)=>({...d.pets[i],...(data.pets?.[i]||{}),owned:Array.isArray(data.pets?.[i]?.owned)?data.pets[i].owned:[]}));data.counters={...d.counters,...data.counters};data.races={...d.races,...data.races};data.pets.forEach(p=>{p.training={speed:0,swim:0,climb:0,endure:0,recover:0,...p.training};p.trainingXP={speed:0,swim:0,climb:0,endure:0,recover:0,...p.trainingXP};p.rarity=petRarity(p.id,data.pets);p.genetics=p.genetics||rollGenetics(p.id,p.rarity);p.skillXP={speed:0,swim:0,climb:0,endure:0,recover:0,...p.skillXP};p.skillLevels={speed:1,swim:1,climb:1,endure:1,recover:1,...p.skillLevels};p.energy=Number.isFinite(p.energy)?Math.min(maxEnergy(p),Math.max(0,p.energy)):maxEnergy(p);p.lastEnergy=Number(p.lastEnergy)||Date.now()});data.quests={...d.quests,...data.quests};for(let k of ['tasks','loginDates','history'])if(!Array.isArray(data[k]))data[k]=[];data.active=Math.max(0,Math.min(animals.length-1,Number(data.active)||0));data.started=!!data.started;data.starterChoices=Array.isArray(data.starterChoices)?data.starterChoices:[];data.starterReintro=data.started&&data.starterReintro===true;data.unlockOrder=Array.isArray(data.unlockOrder)?[...new Set(data.unlockOrder.filter(i=>Number.isInteger(i)&&i>=0&&i<animals.length))]:[];if(data.starterReintro)data.starterChoices=returningStarterRoll(data.starterChoices,data.unlockOrder);else if(!data.started)data.starterChoices=starterRoll(data.starterChoices,data.pets);data.adoptionChoices=Array.isArray(data.adoptionChoices)?data.adoptionChoices:[];data.rivalRatings=data.rivalRatings||{};data.area=Math.max(1,Number(data.area)||1);data.medals=data.medals&&typeof data.medals==='object'?data.medals:{};data.version=CURRENT_VERSION;return data}
function save(){try{localStorage.setItem(STORE,JSON.stringify(s))}catch{toast('Storage is full — export a backup')}}
function importSave(file){if(!file)return;let reader=new FileReader();reader.onload=()=>{try{let raw=JSON.parse(String(reader.result));if(!Array.isArray(raw.tasks)||!Array.isArray(raw.pets))throw Error('Invalid save format');let upgraded=upgradeSave(raw);if(!confirm('Replace your current progress with this saved file?'))return;s=upgraded;save();page=s.started?'tasks':'start';tryOn=null;render();toast('Save imported and updated to v'+CURRENT_VERSION+'!')}catch(e){alert('Could not import this file: '+e.message)}};reader.readAsText(file)}
function exportSave(){let blob=new Blob([JSON.stringify(s,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='pocket-stable-'+localDate()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),500);toast('Backup downloaded')}
