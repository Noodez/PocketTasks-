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
function tint(image, shade) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image,0,0);
  const pixels = ctx.getImageData(0,0,canvas.width,canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const [red,green,blue,alpha] = pixels.data.subarray(i,i+4);
    const light = Math.min(red,green,blue);
    if (!alpha || light < 113 || red > blue + 27) continue;
    // Tint the pale coat and mane. Leave deep outlines, eyes and golden horns intact.
    const strength = Math.min(1,(light-113)/70);
    for (const [c,value] of [red,green,blue].entries())
      pixels.data[i+c] = Math.round(value * (1 - strength * (1 - shade[c]/255)));
  }
  ctx.putImageData(pixels,0,0);
  return 'url(' + canvas.toDataURL() + ')';
}
export function artStyle(art, shade) {
  const path = 'horse/sprites/' + art + '.webp';
  const key = art + (validShade(shade) ? '-' + shade.join('-') : '');
  const fallback = 'url(' + path + ')';
  if (validShade(shade) && !cache.has(key)) {
    if (cache.size >= 96) cache.delete(cache.keys().next().value);
    cache.set(key,fallback);
    loadImage(path).then(image => {
      const colored = tint(image,shade);
      if (cache.has(key)) cache.set(key,colored);
      for (const node of document.querySelectorAll('[data-pony-art="' + key + '"]'))
        node.style.setProperty('--pony-image',colored);
    }).catch(() => {});
  }
  return {key, image:cache.get(key) || fallback};
}
