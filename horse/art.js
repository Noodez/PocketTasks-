import {coatPalette, validCoat, validShade} from './coats.js?v=02195';

const cache = new Map();
const sourceCache = new Map();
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
function tint(image, coat, shade, mix, feathered) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image,0,0);
  const {width,height} = canvas;
  const pixels = ctx.getImageData(0,0,width,height);
  const data = pixels.data;
  const pointShade = mix?.points ?? coatPalette(coat).points;
  const patternedCoats = [coat,mix?.with || coat];
  const roanStrength = .18*patternedCoats.filter(name => name.endsWith('Roan')).length;
  const dappleStrength = .115*patternedCoats.filter(name => name === 'Dapple Gray').length;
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
    if (!data[i+3] || light < 40) continue;
    const localX = x%frameWidth, localY = y%frameHeight;
    const frame = Math.floor(y/frameHeight)*4 + Math.floor(x/frameWidth);
    if (red > blue + 31 && localY < frameHeight*.38) continue; // Golden horn.
    const offside = localX < frameWidth*.35 || localY < frameHeight*.43;
    const hair = Math.max(0,Math.min(1,(blue-red-7)/25)) * (offside ? .9 : .32);
    const legs = Math.max(0,Math.min(1,(localY-bottoms[frame]+7)/7));
    const points = Math.max(hair,legs*.86);
    const feather = feathered && light > 151 ? legs*.87 : 0;
    const torso = localX > 8 && localX < 35 && localY > 12 && localY < bottoms[frame]-7;
    const speckle = (localX*17 + localY*23 + localX*localY*13)%37;
    const roan = torso && speckle < 12 ? roanStrength : 0;
    const dapple = torso && speckle < 8 ? dappleStrength : 0;
    const value = Math.max(0,Math.min(1,(light-35)/212));
    const tone = value**.86;
    const shadow = [38,32,30];
    for (let channel=0; channel<3; channel++) {
      const base = shade[channel] * (1-points) + pointShade[channel]*points;
      const fleck = Math.max(roan,dapple,feather);
      const lit = base*(1-fleck) + 235*fleck;
      data[i+channel] = Math.round(shadow[channel]*(1-tone) + lit*tone);
    }
  }
  ctx.putImageData(pixels,0,0);
  return 'url(' + canvas.toDataURL() + ')';
}
export function artStyle(art, coat, shade, mix) {
  coat = validCoat(coat) ? coat : 'Dapple Gray';
  shade = validShade(shade) ? shade : coatPalette(coat).body;
  const path = 'horse/sprites/' + art + '.webp';
  const key = art + '-' + coat.replaceAll(' ','-') + '-' + shade.join('-') + (mix ? '-' + mix.with.replaceAll(' ','-') + '-' + mix.points.join('-') : '');
  const fallback = 'url(' + path + ')';
  if (!cache.has(key)) {
    if (cache.size >= 96) cache.delete(cache.keys().next().value);
    cache.set(key,fallback);
    loadImage(path).then(image => {
      const colored = tint(image,coat,shade,mix,art.startsWith('clydesdale-'));
      if (cache.has(key)) cache.set(key,colored);
      for (const node of document.querySelectorAll('[data-pony-art="' + key + '"]'))
        node.style.setProperty('--pony-image',colored);
    }).catch(() => {});
  }
  return {key, image:cache.get(key) || fallback};
}
