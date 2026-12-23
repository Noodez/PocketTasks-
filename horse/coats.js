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
  'Silver Dapple':   {body:[141,124,112], points:[221,213,199], weight:3, genes:['Ee','aa',0,'silver']},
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
const founders = Object.keys(coats).filter(coat => coats[coat].weight);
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
  return founders.find(coat => (roll -= coats[coat].weight) < 0) || 'Bay';
}
function inheritGene(a,b,rng) {
  return [a[Math.floor(rng()*2)], b[Math.floor(rng()*2)]].sort().join('');
}
function magicCoat(a,b,type,rng) {
  if (type === 'Pony') return;
  const alicorn = type === 'Alicorn';
  const both = group => group.includes(a) && group.includes(b);
  if (both(silverCoats)) return rng() < (alicorn ? .06 : .03) ? 'Russian Blue' : undefined;
  if (both(blueLine) && (a === 'Russian Blue' || b === 'Russian Blue'))
    return rng() < (alicorn ? .08 : .04) ? 'Blue' : 'Russian Blue';
  const first = coatPalette(a).hue, second = coatPalette(b).hue;
  if (Number.isFinite(first) && Number.isFinite(second)) {
    if (a === b) return a;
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
export function inheritCoat(a,b,type,rng = Math.random) {
  const x = a.genes || alleles(a.coat), y = b.genes || alleles(b.coat);
  const extension = inheritGene(x[0],y[0],rng);
  const agouti = inheritGene(x[1],y[1],rng);
  const cream = Number(rng() < x[2]/2) + Number(rng() < y[2]/2);
  const inherited = pattern => [x,y].some(parent => parent[3] === pattern && rng() < .5);
  const modifier = inherited('gray') ? 'gray' : inherited('roan') ? 'roan' : inherited('silver') ? 'silver' : undefined;
  const genes = [extension,agouti,cream,modifier];
  const base = extension === 'ee' ? 'Chestnut' : agouti === 'aa' ? 'Black' : 'Bay';
  const magical = magicCoat(a.coat,b.coat,type,rng);
  if (magical) return {coat:magical,genes};
  if (modifier === 'gray') return {coat:'Dapple Gray',genes};
  if (cream === 2) return {coat:'Cream',genes};
  if (cream === 1 && base !== 'Black') return {coat:base === 'Chestnut' ? 'Palomino' : 'Buckskin',genes};
  if (modifier === 'silver' && base !== 'Chestnut')
    return {coat:base === 'Black' ? 'Silver Dapple' : 'Silver Bay',genes};
  if (modifier === 'roan' && base !== 'Bay') return {coat:base === 'Black' ? 'Blue Roan' : 'Red Roan',genes};
  return {coat:base === 'Bay' && rng() < .2 ? 'Dark Bay' : base,genes};
}
export function createCoat(coat, rng = Math.random) {
  return {coat,shade:coatShade(coat,rng),genes:[...alleles(coat)]};
}
export function validGenes(genes) {
  return Array.isArray(genes) && ['EE','Ee','ee'].includes(genes[0]) &&
    ['AA','Aa','aa'].includes(genes[1]) && [0,1,2].includes(genes[2]) &&
    [null,undefined,'gray','roan','silver'].includes(genes[3]);
}
