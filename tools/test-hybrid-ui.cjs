const assert=require('node:assert/strict');
const nodes={},events={},timers=[];
function stub(){return {innerHTML:'',textContent:'',dataset:{},style:{setProperty(){}},classList:{toggle(){},add(){},remove(){}},querySelectorAll:()=>[],setAttribute(){},addEventListener() {}};}
globalThis.document={querySelector:s=>nodes[s]??=stub(),body:stub(),querySelectorAll:()=>[],addEventListener:(k,v)=>events[k]=v};
globalThis.localStorage={getItem:()=>null,setItem(){}};
globalThis.location={hash:'#hybrids'};globalThis.window={addEventListener(){},scrollTo(){},matchMedia:()=>({matches:false})};
globalThis.setInterval=(fn)=>{timers.push(fn);return 0};globalThis.fetch=()=>new Promise(()=>{});
(async()=>{
 await import('../horse/app.js');
 const app=nodes['#app'];assert(app.innerHTML.includes('Hybrids'));assert(app.innerHTML.includes('data-preview-motion="stand"'));
 const getKey=()=>app.innerHTML.match(/hybrid-sprite[^>]*>.*?data-pony-art="([^"]+)"/)?.[1];
 const key=getKey();assert(key);

 for(const pose of ['walk','run','jump','strokeA','stride','stand']){
  events.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:'hybrid-pose',pose},disabled:false}:null}});
  assert(app.innerHTML.includes('data-preview-motion="'+pose+'"'));assert.equal(getKey(),key);
 }
 events.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:'hybrid-flag'},disabled:false}:null}});
 assert(app.innerHTML.includes('anatomyGenes'));assert(app.innerHTML.includes('spriteAttachmentDebug'));
 for(const [breed,group] of [['Moose','Cervid'],['Llama','Camelid'],['Arabian','Equine']]){
  events.change({target:{dataset:{hybridParent:'0'},value:breed,hasAttribute:()=>false}});
  events.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:'hybrid-flag'},disabled:false}:null}});
  assert(app.innerHTML.includes('&quot;group&quot;: &quot;'+group+'&quot;'));
 }

 console.log('Hybrid UI: all movement switches preserve art/genetics; flag exposes anatomy and attachment info.');
})().catch(e=>{console.error(e);process.exit(1)});
