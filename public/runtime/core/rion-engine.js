// Shared discovery and upgrade state machine.
function makeRionEngine(catalog){
 const DAY=86400, KST=32400000;
 const day=ms=>Math.floor((ms+KST)/86400000);
 const key=(id,level)=>id+":"+level;
 const definitions=new Map(catalog.map(d=>[key(d.id,d.level),d]));
 const definition=(id,level)=>definitions.get(key(id,level));
 const fresh=()=>({levels:{},analysis:{},jobs:[],lastDay:null});
 function valid(r){
  const n=x=>Number.isSafeInteger(x)&&x>=0;
  return !!r&&r.levels&&typeof r.levels==="object"&&!Array.isArray(r.levels)&&Object.values(r.levels).every(n)&&r.analysis&&typeof r.analysis==="object"&&!Array.isArray(r.analysis)&&Object.values(r.analysis).every(n)&&Array.isArray(r.jobs)&&r.jobs.every(j=>j&&typeof j.id==="string"&&n(j.level)&&(j.start===null||n(j.start)))&&(r.lastDay===null||n(r.lastDay));
 }
 function discover(r,t,epoch){
  if(Object.hasOwn(r.levels,"system")||!definition("system",0))return false;
  r.levels.system=0;r.analysis.system=t;r.lastDay=day(epoch+t*1000);return true;
 }
 function activeLevels(r,t){
  return Object.entries(r.levels).filter(([id])=>id!=='idle'||t>=r.analysis.idle+DAY).map(([id,level])=>({id,level,name:definition(id,level)?.name||id}));
 }
 function eligible(r,d,t=Infinity){
  if(!(d.requires||[]).every(q=>Object.hasOwn(r.levels,q.id)&&r.levels[q.id]>=q.level&&r.analysis[q.id]<=t))return false;
  if((d.id==="system"&&d.level===0)||d.id==="mission")return false;
  const has=Object.hasOwn(r.levels,d.id);
  return d.level===(has?r.levels[d.id]+1:0)&&!r.jobs.some(j=>j.id===d.id);
 }
 function advance(r,t,epoch,rng=Math.random){
  if(!Object.hasOwn(r.levels,"system"))return false;
  let changed=false;
  for(const j of [...r.jobs]){
   if(j.start===null||t<j.start+DAY||!definition(j.id,j.level))continue;
   const has=Object.hasOwn(r.levels,j.id);
   if(j.level!==(has?r.levels[j.id]+1:0))continue;
   r.levels[j.id]=j.level;r.analysis[j.id]=j.start+DAY;r.jobs.splice(r.jobs.indexOf(j),1);changed=true;
  }
  const ready=r.analysis.system+DAY, nowDay=day(epoch+t*1000);
  if(t<ready)return changed;
  const first=Math.max((r.lastDay??day(epoch+ready*1000))+1,day(epoch+ready*1000)+(day(epoch+ready*1000)*86400000-KST<epoch+ready*1000?1:0));
  // A new build cannot retroactively offer content before its publication date.
  for(let d=first;d<=nowDay;d++){
   const options=catalog.filter(x=>eligible(r,x,(d*86400000-KST-epoch)/1000)&&(!x.publishedAt||day(Date.parse(x.publishedAt))<=d));
   if(!options.length){if(!catalog.some(x=>eligible(r,x)))break;continue}
   const pick=options[Math.min(options.length-1,Math.floor(rng()*options.length))];
   r.jobs.push({id:pick.id,level:pick.level,start:null});changed=true;
  }
  if(r.lastDay!==nowDay){r.lastDay=nowDay;changed=true}
  return changed;
 }
 function accept(r,id,level,t){
  const j=r.jobs.find(x=>x.id===id&&x.level===level&&x.start===null);
  if(!j||!definition(id,level))return false;j.start=t;return true;
 }
 return {fresh,valid,discover,advance,accept,definition,day,activeLevels};
}
const Rion=makeRionEngine(RION_CATALOG);
