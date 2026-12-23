const coats = {
  Bay:               {body:[153,94,60], points:[65,48,43], weight:28, genes:['Ee','Aa',0]},
  'Dark Bay':        {body:[111,72,55], points:[57,44,41], weight:10, genes:['Ee','Aa',0]},
  Chestnut:          {body:[176,96,56], points:[146,73,44], weight:23, genes:['ee','Aa',0]},
  Black:             {body:[77,74,72], points:[60,55,53], weight:13, genes:['Ee','aa',0]},
  'Dapple Gray':     {body:[201,199,192], points:[121,119,113], weight:9, genes:['Ee','Aa',0,'gray']},
  Buckskin:          {body:[202,163,109], points:[66,51,44], weight:6, genes:['Ee','Aa',1]},
  Palomino:          {body:[221,177,114], points:[245,227,193], weight:6, genes:['ee','Aa',1]},
  'Red Roan':        {body:[176,108,75], points:[148,80,54], weight:3, genes:['ee','Aa',0,'roan']},
  'Blue Roan':       {body:[110,113,116], points:[66,65,64], weight:1, genes:['Ee','aa',0,'roan']},
  Cream:             {body:[244,226,189], points:[244,235,212], weight:1, genes:['ee','Aa',2]},
  Scarlet:           {body:[229,57,44], points:[143,44,36]},
  'Sunshine Yellow': {body:[250,213,64], points:[237,165,37]},
};
const founders = Object.keys(coats).filter(coat => coats[coat].weight);
const legacyCoats = {Snow:'Dapple Gray', Golden:'Palomino', Strawberry:'Red Roan'};
export const normalizeCoat = coat => Object.hasOwn(legacyCoats,coat) ? legacyCoats[coat] : coat;
export const validCoat = coat => typeof coat === 'string' && Object.hasOwn(coats,coat);
export const coatPalette = coat => coats[validCoat(coat) ? coat : 'Dapple Gray'];

export function coatShade(coat, rng = Math.random) {
  const variation = Math.floor(rng()*15) - 7;
  return coatPalette(coat).body.map(value => Math.max(0,Math.min(255,value + variation)));
}
function alleles(coat) {
  return coatPalette(validCoat(coat) && coatPalette(coat).genes ? coat :
    coat === 'Scarlet' ? 'Bay' : coat === 'Sunshine Yellow' ? 'Palomino' : 'Dapple Gray').genes;
}
export function wildCoat(rng = Math.random) {
  let roll = rng()*100;
  return founders.find(coat => (roll -= coats[coat].weight) < 0) || 'Bay';
}
function inheritGene(a,b,rng) {
  return [a[Math.floor(rng()*2)], b[Math.floor(rng()*2)]].sort().join('');
}
export function inheritCoat(a,b,type,rng = Math.random) {
  const x = a.genes || alleles(a.coat), y = b.genes || alleles(b.coat);
  const extension = inheritGene(x[0],y[0],rng);
  const agouti = inheritGene(x[1],y[1],rng);
  const cream = Number(rng() < x[2]/2) + Number(rng() < y[2]/2);
  const inherited = pattern => [x,y].some(parent => parent[3] === pattern && rng() < .5);
  const modifier = inherited('gray') ? 'gray' : inherited('roan') ? 'roan' : undefined;
  const genes = [extension,agouti,cream,modifier];
  const base = extension === 'ee' ? 'Chestnut' : agouti === 'aa' ? 'Black' : 'Bay';
  const mutation = type === 'Alicorn' ? .01 : type === 'Pony' ? 0 : .005;
  const both = group => group.includes(a.coat) && group.includes(b.coat);
  if (mutation && rng() < mutation) {
    if (both(['Bay','Dark Bay','Scarlet'])) return {coat:'Scarlet',genes};
    if (both(['Palomino','Buckskin','Cream','Sunshine Yellow'])) return {coat:'Sunshine Yellow',genes};
  }
  if (modifier === 'gray') return {coat:'Dapple Gray',genes};
  if (cream === 2) return {coat:'Cream',genes};
  if (cream === 1 && base !== 'Black') return {coat:base === 'Chestnut' ? 'Palomino' : 'Buckskin',genes};
  if (modifier === 'roan' && base !== 'Bay') return {coat:base === 'Black' ? 'Blue Roan' : 'Red Roan',genes};
  return {coat:base === 'Bay' && rng() < .2 ? 'Dark Bay' : base,genes};
}
export function createCoat(coat, rng = Math.random) {
  return {coat,shade:coatShade(coat,rng),genes:[...alleles(coat)]};
}
export function validGenes(genes) {
  return Array.isArray(genes) && ['EE','Ee','ee'].includes(genes[0]) &&
    ['AA','Aa','aa'].includes(genes[1]) && [0,1,2].includes(genes[2]) &&
    [null,undefined,'gray','roan'].includes(genes[3]);
}
