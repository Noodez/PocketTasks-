// Rendering goes off the UI thread; the game can still respond to buttons.
import {composeWholeModel,loadWholeAtlas} from './whole-model-renderer.js?v=02209';
import {wholeModelFor} from './wildblood-profiles.js?v=02209';
let queue=Promise.resolve();
self.onmessage=({data})=>{
 queue=queue.then(async()=>{
  const {id,horse,shade,points}=data;
  try{
   const atlas=await loadWholeAtlas(wholeModelFor(horse));
   const diagnostics={frames:{}};const canvas=composeWholeModel(atlas,horse,shade,points,{diagnostics});
   const blob=await canvas.convertToBlob({type:'image/webp',quality:.98});
   self.postMessage({id,blob,diagnostics});
  }catch(error){self.postMessage({id,error:String(error?.message||error)});}
 });
};
