// Rank the revealed pool only. This never changes a preview or its genetic data.
export function rankStatBundles(previews,stats,by='overall'){
 const keys=Array.isArray(stats)?stats:[],field=keys.includes(by)?by:'overall';
 const rows=previews.map((p,index)=>{
  const values=Object.fromEntries(keys.map(k=>[k,Number.isFinite(p.potential?.[k])?p.potential[k]:null]));
  const total=keys.every(k=>values[k]!==null)?keys.reduce((n,k)=>n+values[k],0):null;
  return {p,index,values,total,score:field==='overall'?total:values[field]};
 });
 const highest=Object.fromEntries(keys.map(k=>[k,Math.max(-Infinity,...rows.map(r=>r.values[k]).filter(v=>v!==null))]));
 const lowest=Object.fromEntries(keys.map(k=>[k,Math.min(Infinity,...rows.map(r=>r.values[k]).filter(v=>v!==null))]));
 const sortable=v=>v??-Infinity;
 rows.sort((a,b)=>sortable(b.score)-sortable(a.score)||sortable(b.total)-sortable(a.total)||a.index-b.index);
 let lastScore,rank=0;
 return rows.map((r,i)=>{
  if(i===0||r.score!==lastScore)rank=i+1;
  lastScore=r.score;
  return {...r,rank:r.score===null?null:rank,best:keys.filter(k=>highest[k]>lowest[k]&&r.values[k]===highest[k])};
 });
}
