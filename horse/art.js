import {coatPalette, validCoat, validShade} from './coats.js?v=02201';
import {appearanceFor,morphologyFor} from './wildblood-profiles.js?v=02201';
import {composeWildblood,loadWildbloodAtlas,stableHash} from './wildblood-renderer.js?v=02201';

const cache=new Map();
const legacyFamilies={'standard-equine':'arabian','stocky-equine':'clydesdale','miniature-pony':'shetland','refined-equine':'arabian','slender-hoofed':'arabian','heavy-hoofed':'clydesdale',camelid:'haflinger','large-camel':'haflinger',okapi:'arabian'};
export function artStyle(horse){
  const coat=validCoat(horse.coat)?horse.coat:'Dapple Gray',palette=coatPalette(coat);
  const shade=validShade(horse.shade)?horse.shade:palette.body,points=horse.coatMix?.points??palette.points;
  const p=appearanceFor(horse);
  const seed=Number.isInteger(horse.appearance?.patternSeed)?horse.appearance.patternSeed:stableHash(horse.id||horse.breed||'Pocket Stable');
  const descriptor=JSON.stringify([horse.type,coat,shade,points,p,seed,morphologyFor(horse)]);
  const key='wb-'+stableHash(descriptor).toString(36)+'-'+stableHash(descriptor.split('').reverse().join('')).toString(36);
  const safeType=['Pony','Unicorn','Pegasus','Alicorn'].includes(horse.type)?horse.type.toLowerCase():'pony';
  const fallback='url(horse/sprites/'+(legacyFamilies[p.body]||'haflinger')+'-'+safeType+'-adult.webp)';
  if(!cache.has(key)){
    if(cache.size>=128)cache.delete(cache.keys().next().value);
    cache.set(key,fallback);
    loadWildbloodAtlas().then(atlas=>{
      const canvas=composeWildblood(atlas,horse,shade,points);
      const url='url('+canvas.toDataURL('image/png')+')';
      if(cache.has(key))cache.set(key,url);
      for(const node of document.querySelectorAll('[data-pony-art="'+key+'"]'))node.style.setProperty('--pony-image',url);
    }).catch(error=>console.error('Wild Bloodlines sprite:',error));
  }
  return {key,image:cache.get(key)||fallback};
}
