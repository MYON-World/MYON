'use strict';
// Persistent management state. No direct dependency between individual mission definitions.
const BUILD_STEP=7200,BUILD_TOTAL=86400,GRANT_TOTAL=10000000,GRANT_DURATION=86400;
const OFFER_LIFE=3600,ACCEPT_DELAY=600,GENERATE_DELAY=5,TRANSFER_EFFECT=5,PURGE_EFFECT=5;
const moneyText=n=>Math.floor(n).toLocaleString('ko-KR')+' M';
function makeManagement(start=null){
  return {constructionStart:start,grantPaid:0,balance:0,rank:1000,rankDelta:0,nextRank:null,slots:Array(10).fill(null),active:[],nextId:1};
}
function initManagement(s,elapsed){
  if(s.management===undefined){const r=s.research&&s.research[0];s.management=makeManagement(r&&elapsed>=r.end?elapsed:null)}
}
function grantAt(m,t){return m.constructionStart===null?0:Math.floor(GRANT_TOTAL*clamp((t-m.constructionStart-BUILD_STEP)/GRANT_DURATION))}
function fundAt(m,t){return m.balance+grantAt(m,t)-m.grantPaid}
function creditGrant(m,t){const n=grantAt(m,t);m.balance+=n-m.grantPaid;m.grantPaid=n}
function rankStep(m,rng=randomInt,roll=Math.random){
  const before=m.rank,up=.35+.25*before/1000,hold=.25,choice=roll(),rare=roll()<.01;
  let delta=0;
  if(choice<up&&before>1){
    const max=Math.min(100,Math.max(1,Math.floor((before-1)*.45)));
    delta=-(rare&&before>600?300:rng(1,max));
  }else if(choice>=up+hold&&before<1000)delta=rare?300:rng(1,100);
  m.rank=Math.max(1,Math.min(1000,before+delta));m.rankDelta=before-m.rank;
}
function nextHour(s,t){const origin=Math.floor(s.epoch/1000);return (Math.floor((origin+t)/3600)+1)*3600-origin}
function eligibleDefinitions(s,t){return MISSION_LOGIC_LIST.filter(d=>s.research[d.researchIndex]&&s.research[d.researchIndex].end<=t)}
function generateOffer(s,t,rng,roll){
  const defs=eligibleDefinitions(s,t);
  if(!defs.length)return {phase:'calculate',start:t,end:t+ACCEPT_DELAY};
  const d=defs[rng(0,defs.length-1)],spec=d.create(rng,roll);
  return {phase:'offer',start:t,end:t+OFFER_LIFE,mission:{logic:d.id,duration:spec.duration,cost:spec.cost}};
}
function advanceManagement(s,t,rng=randomInt,roll=Math.random){
  const m=s.management;if(!m)return false;
  let changed=false;
  if(m.constructionStart===null){
    const r=s.research[0];if(!r||r.end>t)return false;
    m.constructionStart=r.end;changed=true;
  }
  const origin=m.constructionStart,rankReady=origin+2*BUILD_STEP;
  if(m.nextRank===null&&t>=rankReady){m.nextRank=nextHour(s,rankReady);changed=true}
  // Replay event deadlines chronologically, including offline completions and hourly ranking.
  for(;;){
    let at=Infinity,kind='',index=-1;
    const consider=(when,k,i=-1)=>{if(when<=t&&when<at){at=when;kind=k;index=i}};
    if(m.nextRank!==null)consider(m.nextRank,'rank');
    m.active.forEach((a,i)=>consider(a.end,'complete',i));
    m.slots.forEach((v,i)=>consider(v?v.end:origin+(i+3)*BUILD_STEP,'slot',i));
    if(!kind)break;
    creditGrant(m,at);
    if(kind==='rank'){rankStep(m,rng,roll);m.nextRank+=3600}
    else if(kind==='complete'){
      const a=m.active[index],d=missionDefinition(a.logic);if(d)m.balance+=d.settlement(a);
      m.active.splice(index,1);
    }else{
      const v=m.slots[index];
      if(!v)m.slots[index]={phase:'calculate',start:at,end:at+GENERATE_DELAY};
      else if(v.phase==='calculate')m.slots[index]=generateOffer(s,at,rng,roll);
      else if(v.phase==='offer')m.slots[index]={phase:'purge',start:at,end:at+PURGE_EFFECT,mission:v.mission};
      else if(v.phase==='purge')m.slots[index]={phase:'calculate',start:at,end:at+GENERATE_DELAY};
      else if(v.phase==='transfer')m.slots[index]={phase:'calculate',start:at,end:v.next};
    }
    changed=true;
  }
  // Credit only at an event or the current tick, never double-pay the initial grant.
  creditGrant(m,t);return changed;
}
function acceptManagement(s,i,t=s.tick){
  const m=s.management,v=m&&m.slots[i];
  if(!v||v.phase!=='offer'||t>=v.end||!missionDefinition(v.mission.logic))return false;
  creditGrant(m,t);
  if(m.balance<v.mission.cost)return false;
  m.balance-=v.mission.cost;
  m.active.push({...v.mission,id:m.nextId++,start:t,end:t+v.mission.duration});
  m.slots[i]={phase:'transfer',start:t,end:t+TRANSFER_EFFECT,next:t+ACCEPT_DELAY,mission:v.mission};
  return true;
}
function validManagement(s){
  const m=s.management;if(m===undefined)return true;
  const n=v=>Number.isSafeInteger(v)&&v>=0, time=v=>n(v)&&v<=s.tick;
  if(!m||!(m.constructionStart===null||time(m.constructionStart))||!n(m.grantPaid)||m.grantPaid>GRANT_TOTAL||!n(m.balance)||!n(m.rank)||m.rank<1||m.rank>1000||!Number.isSafeInteger(m.rankDelta)||Math.abs(m.rankDelta)>300||!(m.nextRank===null||n(m.nextRank)&&m.nextRank>s.tick)||!n(m.nextId)||m.nextId<1||!Array.isArray(m.slots)||m.slots.length!==10||!Array.isArray(m.active))return false;
  const validMission=v=>v&&!!missionDefinition(v.logic)&&n(v.duration)&&v.duration>0&&n(v.cost);
  return m.slots.every(v=>v===null||(v&&['offer','calculate','purge','transfer'].includes(v.phase)&&time(v.start)&&n(v.end)&&v.end>s.tick&&v.end>v.start&&(v.phase==='calculate'||validMission(v.mission))&&(v.phase!=='transfer'||n(v.next)&&v.next>v.end)))&&m.active.every(v=>validMission(v)&&n(v.id)&&v.id<m.nextId&&time(v.start)&&v.end===v.start+v.duration&&v.end>s.tick)&&new Set(m.active.map(v=>v.id)).size===m.active.length;
}
