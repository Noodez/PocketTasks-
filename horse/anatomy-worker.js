// Rendering goes off the UI thread; the game can still respond to buttons.
import {composeWildblood,loadWildbloodAtlas} from './wildblood-renderer.js?v=02210';
import {appearanceFor} from './wildblood-profiles.js?v=02210';
let queue=Promise.resolve();
self.onmessage=({data})=>{
 queue=queue.then(async()=>{
  const {id,horse,shade,points}=data;
  try{
   const atlas=await loadWildbloodAtlas(appearanceFor(horse).body);
   const diagnostics={frames:{}};const canvas=composeWildblood(atlas,horse,shade,points,{diagnostics});
   const blob=await canvas.convertToBlob({type:'image/webp',quality:.94});
   self.postMessage({id,blob,diagnostics});
  }catch(error){self.postMessage({id,error:String(error?.message||error)});}
 });
};
