'use strict';
// Persistent management state. No direct dependency between individual mission definitions.
const GRANT_TOTAL=10000000; // Historical grant limit, for save validation only.
const OFFER_LIFE=3600,ACCEPT_DELAY=600,GENERATE_DELAY=5,TRANSFER_EFFECT=5,PURGE_EFFECT=5;
// Keep ordinary saves numeric; store larger integers as decimal strings for JSON compatibility.
const MAX_MONEY=BigInt(Number.MAX_SAFE_INTEGER);
const moneyBig=n=>BigInt(n);
const packMoney=n=>n<=MAX_MONEY&&n>=-MAX_MONEY?Number(n):n.toString();
const addMoney=(a,b)=>packMoney(moneyBig(a)+moneyBig(b));
const subMoney=(a,b)=>packMoney(moneyBig(a)-moneyBig(b));
const geMoney=(a,b)=>moneyBig(a)>=moneyBig(b);
const validMoney=n=>typeof n==='number'?Number.isSafeInteger(n)&&n>=0:typeof n==='string'&&/^(0|[1-9]\d*)$/.test(n);
const moneyText=n=>moneyBig(n).toLocaleString('ko-KR')+' M';
const idleRate=level=>2n**BigInt(level);
// 10 seconds of transfer + generation animation, separate from the reducible cooldown.
const refreshDelay=m=>ACCEPT_DELAY-(m.upgrades?.refresh??0)*60;
function makeManagement(start=null){
  return {constructionStart:start,grantPaid:0,grantLumpAt:null,balance:0,rank:1000,rankDelta:0,nextRank:null,slots:Array(10).fill(null),slotBuildEnds:Array(10).fill(null),upgrades:{auto:0,autoEnabled:false,expansion:0,rate:0,refresh:0,availableAt:start},active:[],nextId:1};
}
// Retire expansion without resetting the save or touching accepted ordinary contracts.
function migrateFixedSlots(s){
  const m=s?.management;
  if(!m||!Array.isArray(m.slots)||!Array.isArray(m.active))return s;
  const removed='slot-expansion-research';
  const cancelled=m.active.filter(a=>a?.logic===removed);
  if(cancelled.length){
    // Only unfinished, paid expansion research is cancelled and refunded once.
    if(!validMoney(m.balance)||cancelled.some(a=>!validMoney(a.cost)))throw Error('Invalid retired research');
    const balance=cancelled.reduce((n,a)=>addMoney(n,a.cost),m.balance);
    m.balance=balance;
    m.active=m.active.filter(a=>a?.logic!==removed);
  }
  m.slots=m.slots.slice(0,10).map(v=>v?.mission?.logic===removed
    ?{phase:'calculate',start:s.tick,end:v.phase==='transfer'?Math.max(s.tick+1,v.next):s.tick+GENERATE_DELAY}
    :v);
  if(Array.isArray(m.slotBuildEnds))m.slotBuildEnds=m.slotBuildEnds.slice(0,10);
  if(m.upgrades)m.upgrades.expansion=0; // Retain the old field for compatibility only.
  return s;
}
function initManagement(s,elapsed){
  if(s.management===undefined)s.management=makeManagement(elapsed);
  const m=s.management;
  if(m.constructionStart===null)m.constructionStart=elapsed;
  if(m.processedAt===undefined)m.processedAt=s.tick;
  // Preserve already credited historical grants; no further grant payments are made.
  // Additive migration: preserve all existing management data and begin new research at update.
  if(m.upgrades===undefined)m.upgrades={auto:0,autoEnabled:false,expansion:0,rate:0,refresh:0,availableAt:elapsed};
  if(m.slotBuildEnds===undefined)m.slotBuildEnds=Array(10).fill(null);
  if(m.upgrades.availableAt===null)m.upgrades.availableAt=elapsed;
  if(m.upgrades.rate===undefined)m.upgrades.rate=0;
  if(m.upgrades.refresh===undefined)m.upgrades.refresh=0;
  if(m.missionMixAt===undefined)m.missionMixAt=elapsed;
  if(m.commerceAvailableAt===undefined)m.commerceAvailableAt=elapsed;
  // Old active contracts have received no installments; preserve their full unpaid entitlement.
  for(const a of m.active)if(a.paid===undefined)a.paid=0;
  // Move unaccepted legacy research offers out of the mission board. Keep accepted research and transfer deadlines.
  m.slots=m.slots.map(v=>v?.phase==='offer'&&missionDefinition(v.mission.logic)?.kind==='research'?{phase:'calculate',start:s.tick,end:s.tick+GENERATE_DELAY}:v);
}
// Pay at each remaining-time minute boundary (00 seconds), not at acceptance.
const missionRunStart=a=>missionDefinition(a.logic).scheduled?a.departure:a.start;
const missionTotal=a=>missionDefinition(a.logic).settlement(a);
function missionMinuteIncome(a){
  if(a.duration<60)return 0;
  if(a.logic==='idle-income')return packMoney(idleRate(a.rateLevel));
  return packMoney(moneyBig(missionTotal(a))*60n/BigInt(a.duration));
}
function missionEarned(a,t){
  if(t>=a.end)return missionTotal(a);
  if(t<=missionRunStart(a))return 0;
  const remaining=Math.max(0,a.end-t);
  const minutes=Math.max(0,Math.ceil(a.duration/60)-Math.ceil(remaining/60));
  const earned=moneyBig(missionMinuteIncome(a))*BigInt(minutes),total=moneyBig(missionTotal(a));
  return packMoney(earned<total?earned:total);
}
function nonnegativeDifference(a,b){const d=moneyBig(a)-moneyBig(b);return packMoney(d>0n?d:0n)}
function missionRemaining(a){return nonnegativeDifference(missionTotal(a),a.paid??0)}
function missionIncomeDue(a,t){return nonnegativeDifference(missionEarned(a,t),a.paid??0)}
function pendingMissionIncome(m,t){return m.active.reduce((sum,a)=>addMoney(sum,missionIncomeDue(a,t)),0)}
function minuteIncome(m,t){
  if(m.idleRion)return m.idleRion.rate;
  return m.active.reduce((sum,a)=>addMoney(sum,t>=missionRunStart(a)&&t<a.end?missionMinuteIncome(a):0),0);
}
function creditMissionIncome(m,t){
  let changed=false;
  for(const a of m.active){
    const delta=missionIncomeDue(a,t);
    if(moneyBig(delta)>0n){a.paid=addMoney(a.paid??0,delta);m.balance=addMoney(m.balance,delta);changed=true}
    if(t===a.end&&a.finalPayment===undefined)a.finalPayment=delta;
  }
  return changed;
}
function fundAt(m,t){return addMoney(m.balance,pendingMissionIncome(m,t))}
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
function researchAvailable(s,d,t,exclude=-1){
  const m=s.management,u=m.upgrades;
  return !m.idleStoppedAt&&!m.idleRion&&!!u&&t>=u.availableAt&&(d.maxStage===undefined||u[d.family]<d.maxStage)&&
    !m.active.some(a=>a.logic===d.id)&&!m.slots.some((v,i)=>i!==exclude&&v&&v.phase==='offer'&&v.mission.logic===d.id);
}
function nextUpgrade(s,d,t){
  if(d?.kind!=='research'||!researchAvailable(s,d,t))return null;
  return {logic:d.id,...d.create(randomInt,Math.random,s)};
}
function startUpgrade(s,id,t=s.tick){
  const m=s.management,d=missionDefinition(id),spec=nextUpgrade(s,d,t);
  if(!spec||!geMoney(fundAt(m,t),spec.cost))return false;
  creditMissionIncome(m,t);
  m.balance=subMoney(m.balance,spec.cost);
  m.active.push({...spec,id:m.nextId++,start:t,end:t+spec.duration,paid:0});
  return true;
}
function autoDelay(m){return m.upgrades&&m.upgrades.autoEnabled&&m.upgrades.auto>0?(7-m.upgrades.auto)*300:null}
function canAccept(s,i,t){
  const m=s.management,v=m.slots[i],d=v&&v.mission&&missionDefinition(v.mission.logic);
  return !!(!m.idleStoppedAt&&!m.idleRion&&v&&v.phase==='offer'&&t<v.end&&d&&d.kind!=='research'&&(!d.manualOnly||d.eligible(s,t,i))&&(!d.scheduled||t<v.mission.departure));
}
// Project monotone installment income until the offer expires.
 // Event replay re-evaluates affordability after every intervening economic event.
function affordableAt(m,cost,from,end){
  if(end<from)return Infinity;
  if(geMoney(fundAt(m,from),cost))return from;
  if(!geMoney(fundAt(m,end),cost))return Infinity;
  let lo=from+1,hi=end;
  while(lo<hi){const mid=Math.floor((lo+hi)/2);if(geMoney(fundAt(m,mid),cost))hi=mid;else lo=mid+1}
  return lo;
}
function nextAutoAt(s,i,cursor){
  const m=s.management,v=m.slots[i],delay=autoDelay(m);
  if(delay===null||!v||v.phase!=='offer'||missionDefinition(v.mission.logic)?.manualOnly)return Infinity;
  const from=Math.max(cursor,v.start+delay);
  if(!canAccept(s,i,from))return Infinity;
  const at=affordableAt(m,v.mission.cost,from,v.end-1);
  return at<v.end?at:Infinity;
}
// Validate saved scheduled passenger missions, which are no longer generated.
function validPassengerSchedule(s,v){
  const n=x=>Number.isSafeInteger(x)&&x>=0;
  if(!n(v.dispatchAt)||v.dispatchAt>s.tick||!n(v.departure))return false;
  const origin=Math.floor(s.epoch/1000),local=origin+v.departure+9*3600;
  const minute=local%86400;
  return Math.floor(local/86400)===Math.floor((origin+v.dispatchAt+9*3600)/86400)+1&&minute>=5*3600&&minute<=23*3600&&minute%60===0;
}
function generateOffer(s,t,rng,roll){
  const d=missionDefinition('idle-income');
  return {phase:'offer',start:t,end:t+OFFER_LIFE,mission:{logic:d.id,...d.create(rng,roll,s)}};
}
// Instant rewards are settled atomically at acceptance. This transient queue is UI-only.
const instantCompletions=new WeakMap();
function takeInstantCompletions(m){const events=instantCompletions.get(m)||[];instantCompletions.delete(m);return events}
function recordInstantCompletion(m,a){
  const events=(instantCompletions.get(m)||[]).filter(v=>v.end+5>a.end);
  events.push(a);instantCompletions.set(m,events);
}
function advanceManagement(s,t,rng=randomInt,roll=Math.random){
  const m=s.management;if(!m)return false;
  if(m.idleRion){const changed=advanceIdleRion(m,t);m.processedAt=t;if(m.nextRank!==null&&m.nextRank<=t)m.nextRank=nextHour(s,t);return changed;}
  let changed=false;
  if(m.constructionStart===null){m.constructionStart=t;changed=true}
  const origin=m.constructionStart;
  let cursor=Math.max(origin,m.processedAt??Math.min(t,s.tick));
  if(m.nextRank===null){m.nextRank=nextHour(s,t);changed=true}
  // Replay event deadlines chronologically, including offline completions and hourly ranking.
  for(;;){
    let at=Infinity,kind='',index=-1;
    const consider=(when,k,i=-1)=>{if(when<=t&&when<at){at=when;kind=k;index=i}};
    if(m.nextRank!==null)consider(m.nextRank,'rank');
    m.active.forEach((a,i)=>consider(a.end,'complete',i));
    // Stop new ordinary offers at idle RION discovery.
    if(!m.idleStoppedAt) m.slots.forEach((v,i)=>consider(v?v.end:t,'slot',i));
    if(!m.idleStoppedAt) m.slots.forEach((v,i)=>consider(nextAutoAt(s,i,cursor),'auto',i));
    if(!kind)break;
    creditMissionIncome(m,at);cursor=at;
    if(kind==='rank'){rankStep(m,rng,roll);m.nextRank+=3600}
    else if(kind==='complete'){
      const a=m.active[index],d=missionDefinition(a.logic);if(d&&d.complete)d.complete(s,a,at);
      m.active.splice(index,1);
    }else if(kind==='auto'){
      if(!acceptManagement(s,index,at))throw Error('Invalid automatic acceptance');
    }else{
      const v=m.slots[index];
      if(!v)m.slots[index]=generateOffer(s,at,rng,roll);
      else if(v.phase==='calculate')m.slots[index]=generateOffer(s,at,rng,roll);
      else if(v.phase==='offer')m.slots[index]={phase:'purge',start:at,end:at+PURGE_EFFECT,mission:v.mission};
      else if(v.phase==='purge')m.slots[index]={phase:'calculate',start:at,end:at+GENERATE_DELAY};
      else if(v.phase==='transfer')m.slots[index]={phase:'calculate',start:at,end:v.next};
    }
    changed=true;
  }
  // Batch elapsed installments without a per-minute replay loop; persist every balance change.
  const incomeChanged=creditMissionIncome(m,t);m.processedAt=t;return changed||incomeChanged;
}
function acceptManagement(s,i,t=s.tick){
  const m=s.management,v=m&&m.slots[i];
  if(!m||!canAccept(s,i,t))return false;
  creditMissionIncome(m,t);
  if(!geMoney(m.balance,v.mission.cost))return false;
  m.balance=subMoney(m.balance,v.mission.cost);
  const d=missionDefinition(v.mission.logic),a={...v.mission,id:m.nextId++,start:t,end:(d.scheduled?v.mission.departure:t)+v.mission.duration};
  if(d.instant){m.balance=addMoney(m.balance,d.settlement(a));recordInstantCompletion(m,a)}
  else {a.paid=0;m.active.push(a)}
  m.slots[i]={phase:'transfer',start:t,end:t+TRANSFER_EFFECT,next:t+TRANSFER_EFFECT+refreshDelay(m)+GENERATE_DELAY,mission:v.mission};
  return true;
}
function validManagement(s){
  const m=s.management;if(m===undefined)return true;
  const n=v=>Number.isSafeInteger(v)&&v>=0, time=v=>n(v)&&v<=s.tick;
  if(!m||!(m.constructionStart===null||time(m.constructionStart))||!n(m.grantPaid)||m.grantPaid>GRANT_TOTAL||!validMoney(m.balance)||!n(m.rank)||m.rank<1||m.rank>1000||!Number.isSafeInteger(m.rankDelta)||Math.abs(m.rankDelta)>300||!(m.nextRank===null||n(m.nextRank)&&m.nextRank>s.tick)||!n(m.nextId)||m.nextId<1||!Array.isArray(m.slots)||m.slots.length!==10||!Array.isArray(m.active))return false;
  if(m.upgrades!==undefined){
    const u=m.upgrades;
    if(!u||!n(u.auto)||u.auto>7||typeof u.autoEnabled!=='boolean'||(u.auto===0&&u.autoEnabled)||u.expansion!==0||(u.rate!==undefined&&!n(u.rate))||(u.refresh!==undefined&&(!n(u.refresh)||u.refresh>10))||!(u.availableAt===null||n(u.availableAt))||!Array.isArray(m.slotBuildEnds)||m.slotBuildEnds.length!==m.slots.length||!m.slotBuildEnds.every(v=>v===null)||!(m.processedAt===undefined||time(m.processedAt)))return false;
  }else if(m.slots.length!==10)return false;
  if(m.grantLumpAt!==undefined&&m.grantLumpAt!==null&&!time(m.grantLumpAt))return false;
  if(m.missionMixAt!==undefined&&!time(m.missionMixAt))return false;
  if(m.commerceAvailableAt!==undefined&&!time(m.commerceAvailableAt))return false;
  if(m.idleStoppedAt!==undefined&&(!time(m.idleStoppedAt)||m.slots.some(v=>v!==null)))return false;
  if(m.idleRion!==undefined&&(!validIdleRion(m.idleRion,s)||m.active.length||m.slots.some(v=>v!==null)))return false;
  const validMission=v=>{const d=v&&missionDefinition(v.logic);return !!d&&n(v.duration)&&(d.instant?v.duration===0:v.duration>0)&&validMoney(v.cost)&&(d.kind!=='idle'||v.cost===0&&n(v.rateLevel)&&v.rateLevel<=(m.upgrades?.rate??0)&&v.duration%60===0&&((v.duration>=3600&&v.duration<=86400)||(v.duration>=172800&&v.duration<=604800)))&&(d.id!=='idle-rate-research'||n(v.stage)&&v.stage===(m.upgrades?.rate??0)+1&&v.duration===Math.min(v.stage*600,86400)&&moneyBig(v.cost)===idleRate(v.stage-1)*600n)&&(d.id!=='mission-refresh-research'||n(v.stage)&&v.stage===(m.upgrades?.refresh??0)+1&&v.duration===v.stage*600&&moneyBig(v.cost)===BigInt(100000*2**(v.stage-1)))&&(!d.recovery||v.cost===0&&n(v.revenue)&&(d.instant?v.revenue>=100&&v.revenue<=100000000:v.revenue===d.create().revenue&&v.duration===d.create().duration))&&(d.kind!=='research'||n(v.stage)&&v.stage>0&&(d.maxStage===undefined||v.stage<=d.maxStage))&&(!d.commerce||v.cost===d.create().cost&&v.duration===d.create().duration&&v.revenue===d.create().revenue&&(!d.scheduled||validPassengerSchedule(s,v)))};
  return m.slots.every(v=>v===null||(v&&['offer','calculate','purge','transfer'].includes(v.phase)&&time(v.start)&&n(v.end)&&v.end>s.tick&&v.end>v.start&&(v.phase==='calculate'||validMission(v.mission)&&(!missionDefinition(v.mission.logic).scheduled||v.phase!=='offer'||v.mission.dispatchAt===v.start))&&(v.phase!=='transfer'||n(v.next)&&v.next>v.end)))&&m.active.every(v=>validMission(v)&&!missionDefinition(v.logic).instant&&(v.paid===undefined||(validMoney(v.paid)&&geMoney(missionEarned(v,s.tick),v.paid)))&&n(v.id)&&v.id<m.nextId&&time(v.start)&&v.end===(missionDefinition(v.logic).scheduled?v.departure:v.start)+v.duration&&(!missionDefinition(v.logic).scheduled||v.start>=v.dispatchAt&&v.start<v.dispatchAt+OFFER_LIFE&&v.start<v.departure)&&v.end>s.tick)&&new Set(m.active.map(v=>v.id)).size===m.active.length;
}

 // Idle RION 0: one-time conversion and durable minute-boundary settlement.
const IDLE_CAP=100000;
function idleUpgradeSpec(rate){
  if(rate>=IDLE_CAP)return null;
  const next=Math.min(IDLE_CAP,rate+Math.max(1,Math.floor(rate/10)));
  const duration=rate<1000?600:rate<5000?1800:rate<10000?3600:rate<25000?10800:rate<50000?21600:rate<75000?43200:86400;
  return {next,cost:Math.max(1,(next-rate)*14400),duration};
}
function applyIdleRion(m,t){
  if(m.idleRion)return false;
  const oldRate=minuteIncome(m,t);
  creditMissionIncome(m,t);
  const balance=m.balance;
  let remaining=0,refund=0;
  for(const a of m.active){
    if(missionDefinition(a.logic).kind==='research')refund=addMoney(refund,a.cost);
    else remaining=addMoney(remaining,missionRemaining(a));
  }
  m.balance=addMoney(addMoney(balance,remaining),refund);
  m.active=[];m.slots=Array(10).fill(null);m.upgrades.autoEnabled=false;
  m.idleRion={at:t,oldRate,balance,remaining,refund,rate:Number(moneyBig(oldRate)>100000n?100000n:moneyBig(oldRate)),paidAt:t,upgrade:null};
  return true;
}
function advanceIdleRion(m,t){
  const v=m.idleRion;
  let changed=false;
  const pay=until=>{
    const n=Math.max(0,Math.floor((until-v.paidAt)/60));
    if(n){m.balance=addMoney(m.balance,packMoney(BigInt(n)*BigInt(v.rate)));v.paidAt+=n*60;changed=true}
  };
  if(v.upgrade&&v.upgrade.end<=t){pay(v.upgrade.end);v.rate=v.upgrade.next;v.upgrade=null;changed=true}
  pay(t);return changed;
}
function startIdleRionUpgrade(m,t){
  const v=m.idleRion;if(!v||v.upgrade)return false;
  const spec=idleUpgradeSpec(v.rate);if(!spec||!geMoney(m.balance,spec.cost))return false;
  m.balance=subMoney(m.balance,spec.cost);v.upgrade={...spec,start:t,end:t+spec.duration};return true;
}
function validIdleRion(v,s){
  const n=x=>Number.isSafeInteger(x)&&x>=0;
  if(!v||!n(v.at)||v.at>s.tick||!n(v.paidAt)||v.paidAt<v.at||v.paidAt>s.tick||!n(v.rate)||v.rate>IDLE_CAP||![v.oldRate,v.balance,v.remaining,v.refund].every(validMoney))return false;
  if(v.upgrade===null)return true;
  const u=v.upgrade,q=idleUpgradeSpec(v.rate);
  return !!q&&!!u&&n(u.start)&&u.start>=v.at&&u.start<=s.tick&&u.end>s.tick&&u.end===u.start+q.duration&&u.next===q.next&&u.cost===q.cost&&u.duration===q.duration;
}
