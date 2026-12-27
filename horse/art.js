import {setSpritePose} from './motion.js?v=02209';
import {coatPalette, validCoat, validShade} from './coats.js?v=02209';
import {appearanceFor,morphologyFor,wholeModelFor,ACTIVE_MORPH} from './wildblood-profiles.js?v=02209';
import {stableHash} from './wildblood-renderer.js?v=02209';

import {composeWholeModel,loadWholeAtlas} from './whole-model-renderer.js?v=02209';
const cache=new Map();
let worker,workerDisabled=false,jobId=0;
const jobs=new Map();
function failWorker(error){
 workerDisabled=true;worker?.terminate();worker=null;
 for(const job of jobs.values())job.reject(error);jobs.clear();
}
function renderWorker(horse,shade,points){
 if(workerDisabled||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')return Promise.reject(Error('Background rendering unavailable'));
 try{
  if(!worker){
   worker=new Worker(new URL('./anatomy-worker.js?v=02209',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>{const j=jobs.get(data.id);if(!j)return;jobs.delete(data.id);if(data.error)j.reject(Error(data.error));else j.resolve(data);};
   worker.onerror=e=>failWorker(Error(e.message||'Background rendering failed'));
  }
  const id=++jobId;return new Promise((resolve,reject)=>{jobs.set(id,{resolve,reject});try{worker.postMessage({id,horse,shade,points});}catch(e){jobs.delete(id);reject(e);}});
 }catch(e){failWorker(e);return Promise.reject(e);}
}
async function renderImage(horse,shade,points,body){
 try{const {blob,diagnostics}=await renderWorker(horse,shade,points);return {url:'url('+URL.createObjectURL(blob)+')',blob:true,diagnostics};}
 catch(error){const atlas=await loadWholeAtlas(body),diagnostics={frames:{}},canvas=composeWholeModel(atlas,horse,shade,points,{diagnostics});return {url:'url('+canvas.toDataURL('image/webp',.98)+')',blob:false,diagnostics};}
}
function pruneCache(){
 if(cache.size<32)return;
 for(const [key,value] of cache){
  // Don't revoke an image that is still displayed or in flight.
  if(value.pending||document.querySelector('[data-pony-art="'+key+'"]'))continue;
  if(value.blob)URL.revokeObjectURL(value.image.slice(4,-1));
  cache.delete(key);if(cache.size<32)return;
 }
}
const legacyFamilies={'standard-equine':'arabian','stocky-equine':'clydesdale','miniature-pony':'shetland','refined-equine':'arabian','slender-hoofed':'arabian','heavy-hoofed':'clydesdale',camelid:'haflinger','large-camel':'haflinger',okapi:'arabian'};
export function artStyle(horse){
  const coat=validCoat(horse.coat)?horse.coat:'Dapple Gray',palette=coatPalette(coat);
  const shade=validShade(horse.shade)?horse.shade:palette.body,points=horse.coatMix?.points??palette.points;
  const p=appearanceFor(horse);
  const seed=Number.isInteger(horse.appearance?.patternSeed)?horse.appearance.patternSeed:stableHash(horse.id||horse.breed||'Pocket Stable');
  const modelId=wholeModelFor(horse),m=morphologyFor(horse);
  const descriptor=JSON.stringify([modelId,horse.type,coat,shade,points,p.head,p.dualHorns,p.pattern,seed,ACTIVE_MORPH.map(k=>m[k])]);
  const key='wb-'+stableHash(descriptor).toString(36)+'-'+stableHash(descriptor.split('').reverse().join('')).toString(36);
  const safeType=['Pony','Unicorn','Pegasus','Alicorn'].includes(horse.type)?horse.type.toLowerCase():'pony';
  const fallback='none';
  if(!cache.has(key)){
    pruneCache();
    cache.set(key,{image:fallback,rows:2,pending:true});
    renderImage(horse,shade,points,modelId).then(({url,blob,diagnostics})=>{
      cache.set(key,{image:url,rows:4,blob,diagnostics,pending:false});
      for(const node of document.querySelectorAll('[data-pony-art="'+key+'"]')){
        node.dataset.atlasRows='4';node.dataset.artLoading='false';node.style.setProperty('--atlas-size','400% 400%');node.style.setProperty('--pony-image',url);setSpritePose(node,node.dataset.spritePose||'stand');
      }
    }).catch(error=>{cache.delete(key);console.error('Whole model sprite:',error);for(const node of document.querySelectorAll('[data-pony-art="'+key+'"]'))node.dataset.artLoading='error';});
  }
  return {key,...(cache.get(key)||{image:fallback,rows:2})};
}

export function artDiagnostic(horse,pose='stand'){const a=artStyle(horse),d=a.diagnostics;if(!d)return {status:'Rendering'};return {assetVersion:d.assetVersion,rendererVersion:d.rendererVersion,bodyFamily:d.family,fit:d.fit,frame:d.frames[pose]||d.frames.stand};}
