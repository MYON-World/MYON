'use strict';
const rionOffers=document.getElementById('rion-offers'),rionDialog=document.getElementById('rion-dialogue'),rionMessage=document.getElementById('rion-message'),rionApprove=document.getElementById('rion-approve');
const rionRunning=new Map(),rionOfferViews=new Map();
let introPlaying=false,announced=new Set(),promptJob=null;
const rionKey=j=>j.id+':'+j.level;
const rionLabel=j=>j.level===0?'신규 리온 발견':(Rion.definition(j.id,j.level)?.name||j.id)+' 리온 업그레이드';
function closeRionDialog(){rionDialog.hidden=true;rionApprove.hidden=true;promptJob=null}
function introRion(){
 if(!state||!Rion.discover(state.rion,state.tick,state.epoch))return;
 state.season1Preparation={remaining:86400,paused:!DEVELOPMENT_MODE};saveSession();closeRionDialog();renderRion(state.tick);
}
function acceptRion(j){
 if(!state)return;update();
 if(Rion.accept(state.rion,j.id,j.level,state.tick)){saveSession();if(promptJob&&rionKey(promptJob)===rionKey(j))closeRionDialog();renderRion(state.tick)}
}
rionApprove.addEventListener('click',()=>{if(promptJob)acceptRion(promptJob)});
function renderRion(elapsed){
 const r=state.rion,has=Object.hasOwn(r.levels,'system'),pending=r.jobs.filter(j=>j.start===null),running=r.jobs.filter(j=>j.start!==null);
 const offers=has?(SEASON1_PAUSED?[]:pending):[{id:'system',level:0,start:null}];
 const ids=new Set(offers.map(rionKey));
 for(const [k,v] of rionOfferViews)if(!ids.has(k)){v.remove();rionOfferViews.delete(k)}
 for(const j of offers){
  const k=rionKey(j);if(rionOfferViews.has(k))continue;
  const card=document.createElement('article');card.className='mission rion-special';
  card.innerHTML='<div class="mission-row"><span class="mission-name"></span><button class="mission-select" type="button">수락</button></div><div class="mission-row"><span class="mission-time"></span><span class="mg-fare"></span></div>';
  setText(card.querySelector('.mission-name'),has?rionLabel(j):'마이온 시즌1');
  if(!has)card.lastElementChild.remove();else setText(card.querySelector('.mission-time'),'24:00:00');
  card.querySelector('button').addEventListener('click',()=>j.id==='system'&&j.level===0?introRion():acceptRion(j));
  if(!has)card.addEventListener('click',e=>{if(e.target.tagName!=='BUTTON')introRion()});
  rionOffers.append(card);rionOfferViews.set(k,card);
 }
 if(!has)return;
 const d=Rion.definition('system',0),age=elapsed-r.analysis.system;
 const entries=SEASON1_PAUSED?[]:running.map(j=>({key:rionKey(j),label:rionLabel(j),start:j.start}));
 if(!SEASON1_PAUSED&&r.analysis.idle!==undefined&&elapsed<r.analysis.idle+86400)entries.push({key:'idle-analysis',label:'방치형 리온 분석',start:r.analysis.idle});
 if(SEASON1_PAUSED||age<86400)entries.push({key:'initial-analysis',label:'마이온 시즌1 준비중',start:r.analysis.system});
 const runningIds=new Set(entries.map(j=>j.key));
 for(const [k,v] of rionRunning)if(!runningIds.has(k)){v.card.remove();rionRunning.delete(k)}
 for(const j of entries){
  let v=rionRunning.get(j.key);
  if(!v){const card=document.createElement('article');card.className='mission mg-running rion-special';card.innerHTML='<div class="mission-row"><span class="mission-name"></span><span class="mission-time"></span></div><div class="mission-track"><div class="mission-fill"></div></div>';setText(card.querySelector('.mission-name'),j.label);list.append(card);v={card,end:j.start+86400,time:card.querySelector('.mission-time'),fill:card.querySelector('.mission-fill')};rionRunning.set(j.key,v)}
  const paused=SEASON1_PAUSED&&!DEVELOPMENT_MODE&&j.key==='initial-analysis';const remaining=DEVELOPMENT_MODE&&j.key==='initial-analysis'?Math.max(0,DAY-Math.floor((elapsed-j.start)*3600)):paused?(state.season1Preparation?.remaining??86400):Math.max(0,v.end-state.tick);
  setText(v.time,formatMissionTime(remaining)+(paused?' · 일시정지':''));v.fill.style.transform='scaleX('+clamp(1-remaining/86400)+')';
 }
 if(!SEASON1_PAUSED&&!introPlaying&&!promptJob){
  const j=pending.find(j=>!announced.has(rionKey(j)));
  if(j){announced.add(rionKey(j));promptJob=j;setText(rionMessage,j.level===0?'새로운 리온을 감지했습니다.':rionLabel(j)+' 가능성을 감지했습니다.');rionDialog.hidden=false;rionApprove.hidden=false;
   const key=rionKey(j);setTimeout(()=>{if(promptJob&&rionKey(promptJob)===key)closeRionDialog()},12000);
  }
 }
}

