const coats = {
  Bay:               {body:[153,94,60], points:[65,48,43], weight:25, genes:['Ee','Aa',0]},
  'Dark Bay':        {body:[111,72,55], points:[57,44,41], weight:10, genes:['Ee','Aa',0]},
  Chestnut:          {body:[176,96,56], points:[146,73,44], weight:23, genes:['ee','Aa',0]},
  Black:             {body:[77,74,72], points:[60,55,53], weight:13, genes:['Ee','aa',0]},
  'Dapple Gray':     {body:[201,199,192], points:[121,119,113], weight:8, genes:['Ee','Aa',0,'gray']},
  Buckskin:          {body:[202,163,109], points:[66,51,44], weight:6, genes:['Ee','Aa',1]},
  Palomino:          {body:[221,177,114], points:[245,227,193], weight:6, genes:['ee','Aa',1]},
  'Red Roan':        {body:[176,108,75], points:[148,80,54], weight:3, genes:['ee','Aa',0,'roan']},
  'Blue Roan':       {body:[110,113,116], points:[66,65,64], weight:1, genes:['Ee','aa',0,'roan']},
  Cream:             {body:[244,226,189], points:[244,235,212], weight:1, genes:['ee','Aa',2]},
  'Silver Dapple':   {body:[155,153,150], points:[224,220,214], weight:3, genes:['Ee','aa',0,'silver']},
  'Silver Bay':      {body:[155,101,76], points:[202,185,163], weight:1, genes:['Ee','Aa',0,'silver']},
  'Russian Blue':    {body:[126,153,181], points:[83,104,133], lineage:'Silver Dapple'},
  Scarlet:            {body:[229,57,44], points:[143,44,36], hue:0, lineage:'Bay'},
  Amber:              {body:[230,133,59], points:[163,84,38], hue:29, lineage:'Palomino'},
  'Sunshine Yellow':  {body:[250,213,64], points:[237,165,37], hue:56, lineage:'Palomino'},
  Chartreuse:         {body:[169,203,69], points:[107,137,45], hue:84, lineage:'Silver Bay'},
  Jade:               {body:[79,160,112], points:[47,111,82], hue:145, lineage:'Silver Bay'},
  Mint:               {body:[123,201,171], points:[65,133,113], hue:164, lineage:'Silver Dapple'},
  Turquoise:          {body:[76,181,186], points:[48,113,138], hue:187, lineage:'Silver Dapple'},
  Blue:               {body:[66,123,214], points:[39,77,152], hue:225, lineage:'Silver Dapple'},
  Violet:             {body:[134,89,192], points:[79,54,130], hue:270, lineage:'Silver Dapple'},
  Orchid:             {body:[184,108,183], points:[120,63,123], hue:300, lineage:'Silver Dapple'},
  Rose:               {body:[213,109,143], points:[148,62,94], hue:333, lineage:'Chestnut'},
};
export const NATURAL_COATS = Object.keys(coats).filter(coat => coats[coat].weight);
const spectrum = Object.entries(coats).filter(([,coat]) => Number.isFinite(coat.hue));
const silverCoats = ['Silver Bay','Silver Dapple'];
const blueLine = ['Russian Blue','Blue'];
const hueDelta = (from,to) => ((to-from+540)%360)-180;
const legacyCoats = {Snow:'Dapple Gray', Golden:'Palomino', Strawberry:'Red Roan'};
export const normalizeCoat = coat => Object.hasOwn(legacyCoats,coat) ? legacyCoats[coat] : coat;
export const validCoat = coat => typeof coat === 'string' && Object.hasOwn(coats,coat);
export const coatPalette = coat => coats[validCoat(coat) ? coat : 'Dapple Gray'];

export function coatShade(coat, rng = Math.random) {
  const variation = Math.floor(rng()*15) - 7;
  return coatPalette(coat).body.map(value => Math.max(0,Math.min(255,value + variation)));
}
function alleles(coat) {
  const palette = coatPalette(coat);
  return palette.genes || coatPalette(palette.lineage).genes;
}
export function wildCoat(rng = Math.random) {
  let roll = rng()*100;
  return NATURAL_COATS.find(coat => (roll -= coats[coat].weight) < 0) || 'Bay';
}
function inheritGene(a,b,rng) {
  return [a[Math.floor(rng()*2)], b[Math.floor(rng()*2)]].sort().join('');
}
function magicCoat(firstParent,secondParent,type,rng) {
  if (type === 'Pony') return;
  const alicorn = type === 'Alicorn';
  const a = firstParent.coat, b = secondParent.coat;
  const both = group => [firstParent,secondParent].every(parent =>
    group.includes(parent.coat) && (!parent.coatMix || group.includes(parent.coatMix.with)));
  if (both(silverCoats)) return rng() < (alicorn ? .06 : .03) ? 'Russian Blue' : undefined;
  if (both(blueLine) && (a === 'Russian Blue' || b === 'Russian Blue'))
    return rng() < (alicorn ? .08 : .04) ? 'Blue' : 'Russian Blue';
  const first = coatPalette(a).hue, second = coatPalette(b).hue;
  if (a !== b && Number.isFinite(first) && Number.isFinite(second) && !firstParent.coatMix && !secondParent.coatMix) {
    const original = () => rng() < .5 ? a : b;
    if (rng() >= (alicorn ? .5 : .3)) return original();
    const hue = (360 + first + hueDelta(first,second)*(.35 + rng()*.3))%360;
    const [mixed,palette] = spectrum.reduce((nearest,item) =>
      Math.abs(hueDelta(hue,item[1].hue)) < Math.abs(hueDelta(hue,nearest[1].hue)) ? item : nearest);
    return palette.hue >= 84 && palette.hue <= 164 && rng() >= .05 ? original() : mixed;
  }
  if (both(['Bay','Dark Bay','Scarlet']) && rng() < (alicorn ? .01 : .005)) return 'Scarlet';
  if (both(['Palomino','Buckskin','Cream','Sunshine Yellow']) && rng() < (alicorn ? .01 : .005)) return 'Sunshine Yellow';
}
export const validShade = shade => Array.isArray(shade) && shade.length === 3 &&
  shade.every(channel => Number.isFinite(channel) && channel >= 0 && channel <= 255);
export const validCoatMix = mix => mix == null || (validCoat(mix.with) && validShade(mix.points));
export const coatLabel = horse => horse.coatMix && horse.coatMix.with !== horse.coat ? horse.coat + ' × ' + horse.coatMix.with : horse.coat;

const bodyShade = horse => validShade(horse.shade) ? horse.shade : coatPalette(horse.coat).body;
const pointShade = horse => horse.coatMix?.points ?? coatPalette(horse.coat).points;

export function blendCoats(a,b,weight = .5,variation = 0) {
  const blend = (first,second) => first.map((value,i) =>
    Math.round(Math.max(0,Math.min(255,value*(1-weight) + second[i]*weight + variation))));
  const secondary = a.coat !== b.coat ? b.coat : a.coatMix?.with || b.coatMix?.with;
  const points = blend(pointShade(a),pointShade(b));
  return {
    coat:a.coat,
    shade:blend(bodyShade(a),bodyShade(b)),
    coatMix:secondary || variation ? {with:secondary || a.coat,points} : null,
  };
}

const copyCoat = parent => ({coat:parent.coat, shade:[...bodyShade(parent)], coatMix:parent.coatMix?{with:parent.coatMix.with,points:[...parent.coatMix.points]}:null});

function visibleParents(a,b,rng) {
  const roll = rng();
  if (roll < .8) return copyCoat(roll < .4 ? a : b);
  const weight = .35 + rng()*.3;
  const variation = roll >= .95 ? Math.floor(rng()*9)-4 : 0;
  return blendCoats(weight <= .5 ? a : b, weight <= .5 ? b : a, Math.min(weight,1-weight),variation);
}

export function inheritCoat(a,b,type,rng = Math.random,{colorParent=null}={}) {
  const x = a.genes || alleles(a.coat), y = b.genes || alleles(b.coat);
  const extension = inheritGene(x[0],y[0],rng);
  const agouti = inheritGene(x[1],y[1],rng);
  const cream = Number(rng() < x[2]/2) + Number(rng() < y[2]/2);
  const inherited = pattern => [x,y].some(parent => parent[3] === pattern && rng() < .5);
  const modifier = inherited('gray') ? 'gray' : inherited('roan') ? 'roan' : inherited('silver') ? 'silver' : undefined;
  const genes = [extension,agouti,cream,modifier];
  if(colorParent)return {...copyCoat(colorParent),genes};
  const magical = magicCoat(a,b,type,rng);
  if (magical) {
    const parent = [a,b].find(horse => horse.coat === magical && !horse.coatMix);
    return {...(parent ? copyCoat(parent) : {coat:magical,shade:coatShade(magical,rng),coatMix:null}),genes};
  }
  return {...visibleParents(a,b,rng),genes};
}
export function createCoat(coat, rng = Math.random) {
  return {coat,shade:coatShade(coat,rng),genes:[...alleles(coat)]};
}
export function validGenes(genes) {
  return Array.isArray(genes) && ['EE','Ee','ee'].includes(genes[0]) &&
    ['AA','Aa','aa'].includes(genes[1]) && [0,1,2].includes(genes[2]) &&
    [null,undefined,'gray','roan','silver'].includes(genes[3]);
}

