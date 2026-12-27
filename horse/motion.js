// Canonical atlas order. The original eight game slots stay in the same order
// so old art can be displayed while the extended atlas is loading.
export const POSE_ORDER=['forward','stand','walk','run','stride','jump','strokeA','strokeB','walkB','walkC','strideB','runB','jumpB','landing','idle','runC'];
export const POSE_CELLS=Object.freeze(Object.fromEntries(POSE_ORDER.map((id,i)=>[id,[i%4,Math.floor(i/4)]])));
export const LEGACY_POSE={walkB:'stand',walkC:'walk',strideB:'stand',runB:'jump',jumpB:'jump',landing:'stride',idle:'forward',runC:'stride'};
export const MOTIONS=Object.freeze({
 stand:{frames:['stand'],ms:1000},
 idle:{frames:['stand','stand','stand','stand','stand','stand','stand','walkB','stand'],ms:420},
 walk:{frames:['walk','walkB','walkC','walkB'],ms:190},
 stride:{frames:['stride','strideB'],ms:145},
 run:{frames:['run','stride','runB','runC'],ms:105},
 jump:{frames:['stand','jump','jumpB','landing','stand'],ms:175},
 strokeA:{frames:['strokeA','strokeB'],ms:265},
});
export function frameForMotion(motion,timeMs){const seq=MOTIONS[motion]||MOTIONS.stand;return seq.frames[Math.floor(Math.max(0,timeMs)/seq.ms)%seq.frames.length];}
export function posePosition(pose,rows=4){
 const key=rows===2?(LEGACY_POSE[pose]||pose):pose;
 const [x,y]=POSE_CELLS[key]||POSE_CELLS.stand;
 return [(x/3)*100,(y/Math.max(1,rows-1))*100];
}
export function setSpritePose(node,pose){
 if(!node)return;const rows=Number(node.dataset.atlasRows)||2,[x,y]=posePosition(pose,rows);
 node.dataset.spritePose=pose;node.style.setProperty('--pose-x',x+'%');node.style.setProperty('--pose-y',y+'%');
}
