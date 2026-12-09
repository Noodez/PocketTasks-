const pupPoses=['idle','stand','run','swim','stride','jump'];
const pupTileWidth=56, pupTileHeight=48;

function pupViewBox(pose,rarity){
  return `${Math.max(0,pupPoses.indexOf(pose))*pupTileWidth} ${rarity*pupTileHeight} ${pupTileWidth} ${pupTileHeight}`;
}
function petArt(species,pose='idle',animated=false,rarity=petRarity(species)){
  if(!collectibleSpecies.includes(species))return animals[species]?.[1]||'🐾';
  const name=animals[species][2];
  return `<svg class="pup-sprite" role="img" aria-label="${attr(name)}" viewBox="${pupViewBox(pose,rarity)}"${animated?' data-animated-pet':''}><image href="artwork/pups/${species}.webp?v=0218a1" width="${pupTileWidth*6}" height="${pupTileHeight*6}"/></svg>`;
}
function setPetPose(node,species,pose,rarity=petRarity(species)){
  const image=node?.querySelector('[data-animated-pet]');
  const crop=pupViewBox(pose,rarity);
  if(image&&image.getAttribute('viewBox')!==crop)image.setAttribute('viewBox',crop);
}
function animationPose(terrain,elapsed,jumping=false){
  if(jumping)return 'jump';
  const alternate=Math.floor(elapsed/135)%2;
  return terrain==='swim'?(alternate?'stride':'swim'):(alternate?'run':'stand');
}
