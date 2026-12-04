'use strict';
// Persistent management state. No direct dependency between individual mission definitions.
const BUILD_STEP=7200,BUILD_TOTAL=86400,GRANT_TOTAL=10000000,GRANT_DURATION=86400;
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
const IDLE_SLOTS=2;
function makeManagement(start=null){
  return {constructionStart:start,grantPaid:0,grantLumpAt:null,balance:0,rank:1000,rankDelta:0,nextRank:null,slots:Array(10).fill(null),slotBuildEnds:Array(10).fill(null),upgrades:{auto:0,autoEnabled:false,expansion:0,rate:0,availableAt:start},active:[],nextId:1};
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
  // Existing saves keep historical credits until the update; pay only the outstanding remainder then.
  if(m.grantLumpAt===undefined)m.grantLumpAt=m.constructionStart!==null&&elapsed>=m.constructionStart+BUILD_STEP?elapsed:null;
  // Additive migration: preserve all existing management data and begin new research at update.
  if(m.upgrades===undefined)m.upgrades={auto:0,autoEnabled:false,expansion:0,rate:0,availableAt:elapsed};
  if(m.slotBuildEnds===undefined)m.slotBuildEnds=Array(10).fill(null);
  if(m.upgrades.availableAt===null)m.upgrades.availableAt=elapsed;
  if(m.upgrades.rate===undefined)m.upgrades.rate=0;
  if(m.missionMixAt===undefined)m.missionMixAt=elapsed;
  if(m.commerceAvailableAt===undefined)m.commerceAvailableAt=elapsed;
  // Old active contracts have received no installments; preserve their full unpaid entitlement.
  for(const a of m.active)if(a.paid===undefined)a.paid=0;
  // Move unaccepted legacy research offers out of the mission board. Keep accepted research and transfer deadlines.
  m.slots=m.slots.map(v=>v?.phase==='offer'&&missionDefinition(v.mission.logic)?.kind==='research'?{phase:'calculate',start:s.tick,end:s.tick+GENERATE_DELAY}:v);
}
function grantAt(m,t){
  if(m.constructionStart===null)return 0;
  const ready=m.constructionStart+BUILD_STEP;
  if(t<ready)return 0;
  // Historical split payments are replayed only for the pre-update portion of migrated saves.
  if(m.grantLumpAt!=null&&t<m.grantLumpAt)return Math.floor(GRANT_TOTAL*clamp((t-ready)/GRANT_DURATION));
  return GRANT_TOTAL;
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
function fundAt(m,t){return addMoney(addMoney(m.balance,grantAt(m,t)-m.grantPaid),pendingMissionIncome(m,t))}
function creditGrant(m,t){const n=grantAt(m,t);m.balance=addMoney(m.balance,n-m.grantPaid);m.grantPaid=n}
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
function slotReadyAt(m,i){return m.slotBuildEnds[i]===null?m.constructionStart+(i+3)*BUILD_STEP:m.slotBuildEnds[i]}
function researchAvailable(s,d,t,exclude=-1){
  const m=s.management,u=m.upgrades;
  return !!u&&t>=u.availableAt&&(d.maxStage===undefined||u[d.family]<d.maxStage)&&
    !m.active.some(a=>a.logic===d.id)&&!m.slots.some((v,i)=>i!==exclude&&v&&v.phase==='offer'&&v.mission.logic===d.id);
}
function eligibleDefinitions(s,t){return MISSION_LOGIC_LIST.filter(d=>d.kind!=='research'&&d.kind!=='idle'&&(!d.newMix||t>=(s.management.missionMixAt??0))&&(!d.commerce||t>=(s.management.commerceAvailableAt??0))&&(!d.eligible||d.eligible(s,t)))}
function nextUpgrade(s,d,t){
  if(d?.kind!=='research'||!researchAvailable(s,d,t))return null;
  return {logic:d.id,...d.create(randomInt,Math.random,s)};
}
function startUpgrade(s,id,t=s.tick){
  const m=s.management,d=missionDefinition(id),spec=nextUpgrade(s,d,t);
  if(!spec||!geMoney(fundAt(m,t),spec.cost))return false;
  creditGrant(m,t);creditMissionIncome(m,t);
  m.balance=subMoney(m.balance,spec.cost);
  m.active.push({...spec,id:m.nextId++,start:t,end:t+spec.duration,paid:0});
  return true;
}
function autoDelay(m){return m.upgrades&&m.upgrades.autoEnabled&&m.upgrades.auto>0?(7-m.upgrades.auto)*300:null}
function canAccept(s,i,t){
  const m=s.management,v=m.slots[i],d=v&&v.mission&&missionDefinition(v.mission.logic);
  return !!(v&&v.phase==='offer'&&t<v.end&&d&&d.kind!=='research'&&(!d.manualOnly||d.eligible(s,t,i))&&(!d.scheduled||t<v.mission.departure));
}
// Project the monotone grant and installment income until the offer expires.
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
// New offers use the player's liquid cash. Existing snapshots and pre-update replay are untouched.
function missionCandidate(d,s,lo,hi,rng,roll){
  return d.createInRange?d.createInRange(lo,hi,rng,roll):fixedCostCandidate(d,s,lo,hi,rng,roll);
}
function chooseMission(s,t,defs,rng,roll){
  if(t<(s.management.missionMixAt??0)){const d=defs[rng(0,defs.length-1)];return {logic:d.id,...d.create(rng,roll,s)}}
  const funds=Math.max(0,Math.min(Number.MAX_SAFE_INTEGER-1,Number(fundAt(s.management,t)))),half=Math.floor(funds/2),twice=Math.min(Number.MAX_SAFE_INTEGER,funds*2);
  const candidate=(d,lo,hi)=>{const spec=missionCandidate(d,s,lo,hi,rng,roll);return spec?{logic:d.id,...spec}:null};
  const collect=(pool,lo,hi)=>lo>hi?[]:pool.map(d=>candidate(d,lo,hi)).filter(Boolean);
  const pick=pool=>pool[rng(0,pool.length-1)];
  // When no paid mission can be afforded, guarantee a zero-cost income opportunity.
  const paid=collect(defs,1,funds);
  if(!paid.length){const recovery=collect(defs.filter(d=>d.recovery),0,0);if(recovery.length)return pick(recovery)}
  // 70%,20%,9%,1%: disjoint regular bands, plus a genuinely unrestricted draw.
  const bands=[[0,half,70],[half+1,funds,20],[funds+1,twice,9],[0,Infinity,1]];
  let n=rng(1,100);
  for(const [lo,hi,w] of bands){
    n-=w;if(n<=0){
      if(hi===Infinity){const d=pick(defs);return {logic:d.id,...d.create(rng,roll,s)}}
      const pool=collect(defs,lo,hi);if(pool.length)return pick(pool);
      break;
    }
  }
  // Empty bands: reroll among the remaining nonempty bands, keeping relative weights.
  const pools=bands.map(([lo,hi,w])=>({pool:collect(defs,lo,hi),w})).filter(x=>x.pool.length);
  let ticket=rng(1,pools.reduce((a,x)=>a+x.w,0));
  for(const x of pools){ticket-=x.w;if(ticket<=0)return pick(x.pool)}
  throw Error('No eligible mission candidate');
}
// Seoul calendar, independent of browser timezone. Tomorrow's departure, inclusive 05:00–23:00.
function passengerDeparture(s,t,rng){
  const origin=Math.floor(s.epoch/1000),local=origin+t+9*3600;
  return (Math.floor(local/86400)+1)*86400+rng(300,1380)*60-9*3600-origin;
}
function validPassengerSchedule(s,v){
  const n=x=>Number.isSafeInteger(x)&&x>=0;
  if(!n(v.dispatchAt)||v.dispatchAt>s.tick||!n(v.departure))return false;
  const origin=Math.floor(s.epoch/1000),local=origin+v.departure+9*3600;
  const minute=local%86400;
  return Math.floor(local/86400)===Math.floor((origin+v.dispatchAt+9*3600)/86400)+1&&minute>=5*3600&&minute<=23*3600&&minute%60===0;
}
function generateOffer(s,t,rng,roll,index){
  if(index<IDLE_SLOTS){
    const d=missionDefinition('idle-income');
    return {phase:'offer',start:t,end:t+OFFER_LIFE,mission:{logic:d.id,...d.create(rng,roll,s)}};
  }
  const defs=eligibleDefinitions(s,t);
  if(!defs.length)return {phase:'calculate',start:t,end:t+ACCEPT_DELAY};
  const mission=chooseMission(s,t,defs,rng,roll);
  if(missionDefinition(mission.logic).scheduled){mission.dispatchAt=t;mission.departure=passengerDeparture(s,t,rng)}
  return {phase:'offer',start:t,end:t+OFFER_LIFE,mission};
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
  let changed=false;
  if(m.constructionStart===null){m.constructionStart=t;changed=true}
  const origin=m.constructionStart,rankReady=origin+2*BUILD_STEP;
  let cursor=Math.max(origin,m.processedAt??Math.min(t,s.tick));
  if(m.nextRank===null&&t>=rankReady){m.nextRank=nextHour(s,rankReady);changed=true}
  // Replay event deadlines chronologically, including offline completions and hourly ranking.
  for(;;){
    let at=Infinity,kind='',index=-1;
    const consider=(when,k,i=-1)=>{if(when<=t&&when<at){at=when;kind=k;index=i}};
    if(m.nextRank!==null)consider(m.nextRank,'rank');
    m.active.forEach((a,i)=>consider(a.end,'complete',i));
    m.slots.forEach((v,i)=>consider(v?v.end:slotReadyAt(m,i),'slot',i));
    m.slots.forEach((v,i)=>consider(nextAutoAt(s,i,cursor),'auto',i));
    if(!kind)break;
    creditGrant(m,at);creditMissionIncome(m,at);cursor=at;
    if(kind==='rank'){rankStep(m,rng,roll);m.nextRank+=3600}
    else if(kind==='complete'){
      const a=m.active[index],d=missionDefinition(a.logic);if(d&&d.complete)d.complete(s,a,at);
      m.active.splice(index,1);
    }else if(kind==='auto'){
      if(!acceptManagement(s,index,at))throw Error('Invalid automatic acceptance');
    }else{
      const v=m.slots[index];
      if(!v)m.slots[index]={phase:'calculate',start:at,end:at+GENERATE_DELAY};
      else if(v.phase==='calculate')m.slots[index]=generateOffer(s,at,rng,roll,index);
      else if(v.phase==='offer')m.slots[index]={phase:'purge',start:at,end:at+PURGE_EFFECT,mission:v.mission};
      else if(v.phase==='purge')m.slots[index]={phase:'calculate',start:at,end:at+GENERATE_DELAY};
      else if(v.phase==='transfer')m.slots[index]={phase:'calculate',start:at,end:v.next};
    }
    changed=true;
  }
  // Batch elapsed installments without a per-minute replay loop; persist every balance change.
  const paid=m.grantPaid;creditGrant(m,t);const incomeChanged=creditMissionIncome(m,t);m.processedAt=t;return changed||m.grantPaid!==paid||incomeChanged;
}
function acceptManagement(s,i,t=s.tick){
  const m=s.management,v=m&&m.slots[i];
  if(!m||!canAccept(s,i,t))return false;
  creditGrant(m,t);creditMissionIncome(m,t);
  if(!geMoney(m.balance,v.mission.cost))return false;
  m.balance=subMoney(m.balance,v.mission.cost);
  const d=missionDefinition(v.mission.logic),a={...v.mission,id:m.nextId++,start:t,end:(d.scheduled?v.mission.departure:t)+v.mission.duration};
  if(d.instant){m.balance=addMoney(m.balance,d.settlement(a));recordInstantCompletion(m,a)}
  else {a.paid=0;m.active.push(a)}
  m.slots[i]={phase:'transfer',start:t,end:t+TRANSFER_EFFECT,next:t+ACCEPT_DELAY,mission:v.mission};
  return true;
}
function validManagement(s){
  const m=s.management;if(m===undefined)return true;
  const n=v=>Number.isSafeInteger(v)&&v>=0, time=v=>n(v)&&v<=s.tick;
  if(!m||!(m.constructionStart===null||time(m.constructionStart))||!n(m.grantPaid)||m.grantPaid>GRANT_TOTAL||!validMoney(m.balance)||!n(m.rank)||m.rank<1||m.rank>1000||!Number.isSafeInteger(m.rankDelta)||Math.abs(m.rankDelta)>300||!(m.nextRank===null||n(m.nextRank)&&m.nextRank>s.tick)||!n(m.nextId)||m.nextId<1||!Array.isArray(m.slots)||m.slots.length!==10||!Array.isArray(m.active))return false;
  if(m.upgrades!==undefined){
    const u=m.upgrades;
    if(!u||!n(u.auto)||u.auto>7||typeof u.autoEnabled!=='boolean'||(u.auto===0&&u.autoEnabled)||u.expansion!==0||(u.rate!==undefined&&!n(u.rate))||!(u.availableAt===null||n(u.availableAt))||!Array.isArray(m.slotBuildEnds)||m.slotBuildEnds.length!==m.slots.length||!m.slotBuildEnds.every(v=>v===null)||!(m.processedAt===undefined||time(m.processedAt)))return false;
  }else if(m.slots.length!==10)return false;
  if(m.grantLumpAt!==undefined&&m.grantLumpAt!==null&&!time(m.grantLumpAt))return false;
  if(m.missionMixAt!==undefined&&!time(m.missionMixAt))return false;
  if(m.commerceAvailableAt!==undefined&&!time(m.commerceAvailableAt))return false;
  const validMission=v=>{const d=v&&missionDefinition(v.logic);return !!d&&n(v.duration)&&(d.instant?v.duration===0:v.duration>0)&&validMoney(v.cost)&&(d.kind!=='idle'||v.cost===0&&n(v.rateLevel)&&v.rateLevel<=(m.upgrades?.rate??0)&&v.duration%60===0&&((v.duration>=3600&&v.duration<=86400)||(v.duration>=172800&&v.duration<=604800)))&&(d.id!=='idle-rate-research'||n(v.stage)&&v.stage===(m.upgrades?.rate??0)+1&&v.duration===Math.min(v.stage*600,86400)&&moneyBig(v.cost)===idleRate(v.stage-1)*600n)&&(!d.recovery||v.cost===0&&n(v.revenue)&&(d.instant?v.revenue>=100&&v.revenue<=100000000:v.revenue===d.create().revenue&&v.duration===d.create().duration))&&(d.kind!=='research'||n(v.stage)&&v.stage>0&&(d.maxStage===undefined||v.stage<=d.maxStage))&&(!d.commerce||v.cost===d.create().cost&&v.duration===d.create().duration&&v.revenue===d.create().revenue&&(!d.scheduled||validPassengerSchedule(s,v)))};
  return m.slots.every(v=>v===null||(v&&['offer','calculate','purge','transfer'].includes(v.phase)&&time(v.start)&&n(v.end)&&v.end>s.tick&&v.end>v.start&&(v.phase==='calculate'||validMission(v.mission)&&(!missionDefinition(v.mission.logic).scheduled||v.phase!=='offer'||v.mission.dispatchAt===v.start))&&(v.phase!=='transfer'||n(v.next)&&v.next>v.end)))&&m.active.every(v=>validMission(v)&&!missionDefinition(v.logic).instant&&(v.paid===undefined||(validMoney(v.paid)&&geMoney(missionEarned(v,s.tick),v.paid)))&&n(v.id)&&v.id<m.nextId&&time(v.start)&&v.end===(missionDefinition(v.logic).scheduled?v.departure:v.start)+v.duration&&(!missionDefinition(v.logic).scheduled||v.start>=v.dispatchAt&&v.start<v.dispatchAt+OFFER_LIFE&&v.start<v.departure)&&v.end>s.tick)&&new Set(m.active.map(v=>v.id)).size===m.active.length;
}
