import {coatPalette, validCoat} from './coats.js';

const cache = new Map();
const sourceCache = new Map();
const validShade = shade => Array.isArray(shade) && shade.length === 3 &&
  shade.every(n => Number.isFinite(n) && n >= 0 && n <= 255);
function loadImage(path) {
  if (!sourceCache.has(path)) {
    sourceCache.set(path,new Promise((resolve,reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = path;
    }));
  }
  return sourceCache.get(path);
}
function tint(image, coat, shade, feathered) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image,0,0);
  const {width,height} = canvas;
  const pixels = ctx.getImageData(0,0,width,height);
  const data = pixels.data;
  const palette = coatPalette(coat);
  const frameWidth = width/4, frameHeight = height/2;
  const bottoms = Array(8).fill(0);
  for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
    if (data[(y*width+x)*4+3] < 128) continue;
    const frame = Math.floor(y/frameHeight)*4 + Math.floor(x/frameWidth);
    bottoms[frame] = y%frameHeight;
  }
  for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
    const i = (y*width+x)*4;
    const red = data[i], green = data[i+1], blue = data[i+2];
    const light = .22*red + .65*green + .13*blue;
    if (!data[i+3] || light < 56) continue;
    const localX = x%frameWidth, localY = y%frameHeight;
    const frame = Math.floor(y/frameHeight)*4 + Math.floor(x/frameWidth);
    if (red > blue + 31 && localY < frameHeight*.38) continue; // Golden horn.
    const hair = Math.max(0,Math.min(1,(blue-red-4)/28));
    const legs = Math.max(0,Math.min(1,(localY-bottoms[frame]+7)/7));
    const points = Math.max(hair*.78,legs*.9);
    const feather = feathered && light > 154 ? legs*.82 : 0;
    const torso = localX > 8 && localX < 35 && localY > 12 && localY < bottoms[frame]-7;
    const speckle = (localX*17 + localY*23 + localX*localY*13)%37;
    const roan = coat.endsWith('Roan') && torso && speckle < 13 ? .68 : 0;
    const dapple = coat === 'Dapple Gray' && torso && speckle < 6 ? .38 : 0;
    const detail = Math.min(1,(light-56)/50);
    for (let channel=0; channel<3; channel++) {
      const base = shade[channel] * (1-points) + palette.points[channel]*points;
      const fleck = Math.max(roan,dapple,feather);
      const lit = (base*(1-fleck) + 232*fleck)*(light/246);
      data[i+channel] = Math.round(Math.max(0,Math.min(255,data[i+channel]*(1-detail) + lit*detail)));
    }
  }
  ctx.putImageData(pixels,0,0);
  return 'url(' + canvas.toDataURL() + ')';
}
export function artStyle(art, coat, shade) {
  coat = validCoat(coat) ? coat : 'Dapple Gray';
  shade = validShade(shade) ? shade : coatPalette(coat).body;
  const path = 'horse/sprites/' + art + '.webp';
  const key = art + '-' + coat.replaceAll(' ','-') + '-' + shade.join('-');
  const fallback = 'url(' + path + ')';
  if (!cache.has(key)) {
    if (cache.size >= 96) cache.delete(cache.keys().next().value);
    cache.set(key,fallback);
    loadImage(path).then(image => {
      const colored = tint(image,coat,shade,art.startsWith('clydesdale-'));
      if (cache.has(key)) cache.set(key,colored);
      for (const node of document.querySelectorAll('[data-pony-art="' + key + '"]'))
        node.style.setProperty('--pony-image',colored);
    }).catch(() => {});
  }
  return {key, image:cache.get(key) || fallback};
}
