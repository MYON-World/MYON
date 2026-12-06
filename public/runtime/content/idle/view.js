'use strict';
const fundCard=document.getElementById('fund-card'),rankCard=document.getElementById('rank-card'),offerArea=document.getElementById('offer-area'),offerList=document.getElementById('offer-slots');
const fundValue=document.getElementById('fund-value'),rankValue=document.getElementById('rank-value'),rankDelta=document.getElementById('rank-delta'),offerCount=document.getElementById('offer-count');
const autoToggle=document.getElementById('auto-accept-toggle');
const idleIncomeValue=document.getElementById('idle-income-value');
autoToggle.addEventListener('click',()=>{
  update();const m=state.management;if(!m||!m.upgrades.auto)return;
  m.upgrades.autoEnabled=!m.upgrades.autoEnabled;
  advanceManagement(state,state.tick);saveSession();renderManagement(state.tick);
});
const slotViews=[];
function ensureSlotViews(count){
  while(slotViews.length<count){const i=slotViews.length;
  const el=document.createElement('article');el.className='mission mg-slot';el.hidden=true;offerList.append(el);
  const accept=()=>{const selected=state&&state.management&&state.management.slots[i];update();if(selected&&selected.phase==='offer'&&selected===state.management.slots[i]&&canAffordDisplayed(state.management,selected.mission.cost,state.tick)&&acceptManagement(state,i)){advanceManagement(state,state.tick);saveSession();renderManagement(state.tick)}};
  el.addEventListener('click',accept);el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&el.dataset.phase==='offer'){e.preventDefault();accept()}});
  slotViews.push({el,key:'',phase:''});
  }
}
const radarMarkup='<div class="mg-radar"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="none" stroke="currentColor" opacity=".2"/><g class="mg-outer" stroke="currentColor" opacity=".6" fill="none"><circle cx="30" cy="30" r="25" stroke-dasharray="2 5"/><path d="M30 2V9 M30 51V58 M2 30H9 M51 30H58"/></g><g class="mg-inner" stroke="currentColor" stroke-width="1.5" fill="none"><circle cx="30" cy="30" r="19" stroke-dasharray="27 13 7 20"/></g><circle cx="30" cy="30" r="12" stroke="currentColor" opacity=".35" fill="none"/><g class="mg-beam" fill="currentColor"><path d="M30 30L30 8A22 22 0 0 1 46 15Z" opacity=".2"/><path d="M30 30V8" stroke="currentColor"/><circle cx="30" cy="8" r="2"/></g><circle class="mg-core" cx="30" cy="30" r="4" fill="currentColor"/></svg></div>';
function setText(el,t){if(el.textContent!==t)el.textContent=t}
function departureText(t){
  const p=Object.fromEntries(clockFormat.formatToParts(new Date((Math.floor(state.epoch/1000)+t)*1000)).map(x=>[x.type,x.value]));
  return Number(p.month)+'월 '+Number(p.day)+'일 '+p.hour+':'+p.minute;
}
function compactTime(n){n=Math.max(0,Math.ceil(n));const pad=v=>String(v).padStart(2,'0');return n>=3600?pad(Math.floor(n/3600))+':'+pad(Math.floor(n%3600/60))+':'+pad(n%60):pad(Math.floor(n/60))+':'+pad(n%60)}
// Visual-only seeded random choice: stable for a slot/phase/start, including reloads.
// Do not consume the economic simulation's random numbers or change its save format.
function fxVariant(epoch,i,phase,start){
  const s=String(epoch)+':'+i+':'+phase+':'+start;
  let h=2166136261;
  for(let j=0;j<s.length;j++)h=Math.imul(h^s.charCodeAt(j),16777619);
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
  return Math.floor((h>>>0)/4294967296*10);
}
const FX_NAMES={
  calculate:[['MISSION LINK','다음 임무 계산 중'],['DATA ANALYSIS','임무 조건 분석 중'],['ASSEMBLY','임무 데이터 조립 중'],['SCANNING','신규 임무 스캔 중'],["ORBIT ANALYSIS","궤도 분석 중"],["FREQUENCY SCAN","주파수 탐색 중"],["HEX DECODING","코드 해독 중"],["TRIANGULATION","좌표 계산 중"],["CIRCUIT LINK","회로 연결 중"],["TARGET LOCK","목표 포착 중"]],
  transfer:[['MISSION TRANSFER','임무 전송 중'],['DIRECT TRANSMISSION','광선 전송 중'],['SIGNAL TRANSFER','파동 전송 중'],['DATA STREAM','분할 데이터 전송 중'],["DATA WARP","공간 터널 전송 중"],["RELAY TRANSFER","중계 전송 중"],["PORTAL TRANSFER","포털 진입 중"],["ACCESS GRANTED","수락 인증 중"],["LINK ESTABLISHED","연결 통로 전송 중"],["UPLINK TRANSFER","수직 송신 중"]],
  purge:[['MISSION PURGE','임무 폐기 중'],['DATA COLLAPSE','데이터 압축 소멸 중'],['ERASING DATA','데이터 순차 삭제 중'],['SIGNAL LOST','신호 붕괴 중'],["PIXEL DELETION","픽셀 소실 중"],["DATA SHREDDING","데이터 파쇄 중"],["VORTEX PURGE","소용돌이 흡수 중"],["SYSTEM WIPE","소거 스캔 중"],["DISASSEMBLY","모듈 해체 중"],["SIGNAL FADE","파동 소멸 중"]]
};
function fxPieces(n){return Array.from({length:n},(_,i)=>'<i style="--i:'+i+'"></i>').join('')}

function fxExtraIcon(phase,variant){
  const wrap=(name,n)=>'<div class="mg-x-'+name+'">'+fxPieces(n)+'</div>';
  const icons={
    calculate:[
      '<div class="mg-x-orbit"><i></i></div><div class="mg-x-orbit mg-x-orbit-inner"><i></i></div><i class="mg-x-core"></i>',
      wrap('spectrum',9),
      '<div class="mg-x-hex">'+['A1','F0','B2','C9','01','D4','7F','E8','9A'].map((v,i)=>'<i style="--i:'+i+'">'+v+'</i>').join('')+'</div>',
      '<svg class="mg-x-tri" viewBox="0 0 44 44"><path d="M22 3L41 35H3Z M22 41L3 9H41Z"/><circle cx="22" cy="22" r="3" fill="currentColor"/></svg>',
      '<svg class="mg-x-circuit" viewBox="0 0 44 44"><path d="M0 6H13V20H29V38H44 M0 38H9V28H23V8H44 M0 13H20V3H35V29H44"/></svg>',
      '<div class="mg-x-target"></div><i class="mg-x-core mg-x-dot"></i>'
    ],
    transfer:[
      wrap('tunnel',5),wrap('relay',5),
      '<div class="mg-x-gate"></div><i class="mg-x-enter"></i>',
      '<div class="mg-x-stamp">OK<small>ACCEPTED</small></div>',
      '<div class="mg-x-bridge"><i></i></div>',
      wrap('uplink',4)
    ],
    purge:[
      wrap('pixel',25),wrap('shred',7),
      '<div class="mg-x-vortex"></div>',
      '<div class="mg-x-wipe"></div>',
      '<div class="mg-x-blocks">'+Array.from({length:9},(_,i)=>'<i style="--i:'+i+';--dx:'+((i%3-1)*24)+'px;--dy:'+((Math.floor(i/3)-1)*24)+'px"></i>').join('')+'</div>',
      wrap('fade',9)
    ]
  };
  return icons[phase][variant-4];
}
function fxIcon(phase,variant){
  if(variant===0)return radarMarkup;
  if(variant>=4)return '<div class="mg-variant" aria-hidden="true">'+fxExtraIcon(phase,variant)+'</div>';
  const icons={
    calculate:['<div class="mg-code">10100101\n01011010\n11010010\n00110101</div>','<div class="mg-modules">'+fxPieces(16)+'</div>','<div class="mg-scanner"></div>'],
    transfer:['<i class="mg-laser"></i>','<div class="mg-waves">'+fxPieces(3)+'</div>','<div class="mg-stream">'+fxPieces(12)+'</div>'],
    purge:['<div class="mg-collapse"></div>','<div class="mg-erase">'+fxPieces(16)+'</div>','<div class="mg-glitch">ERR_0101\n####_01\n00_NULL\n-------</div>']
  };
  return '<div class="mg-variant" aria-hidden="true">'+icons[phase][variant-1]+'</div>';
}
function fxMarkup(phase,variant=0){
  const names=FX_NAMES[phase][variant];
  return '<div class="mg-fx-grid"></div><div class="mg-fx-aura"></div><div class="mg-fx-row">'+fxIcon(phase,variant)+'<div style="flex:1;min-width:0"><div class="mg-signal">'+names[0]+'</div><div class="mg-fx-title">'+names[1]+'</div><div class="mg-sub mg-stage"></div></div><span class="mg-fx-time"></span></div><div class="mg-segments">'+Array.from({length:20},()=>'<i></i>').join('')+'</div>';
}
function renderSlot(v,slot,i,elapsed,m){
  const el=v.el;el.hidden=!slot;if(!slot)return;
  const phase=slot.phase,key=phase+':'+slot.start;
  if(v.key!==key){
    const previous=v.phase;v.key=key;v.phase=phase;el.dataset.phase=phase;el.classList.remove('mg-arrival');el.classList.toggle('idle-mission-card',phase==='offer'&&slot.mission.logic==='idle-income');
    el.removeAttribute('role');el.removeAttribute('tabindex');el.removeAttribute('aria-disabled');el.removeAttribute('data-fx');
    if(phase==='offer'){
      if(slot.mission.logic==='idle-income')el.innerHTML='<div class="mission-row mg-front"><span class="mission-name"></span></div><div class="mission-row mg-front"><span class="mission-time mg-duration"></span><span class="mg-fare"></span></div><div class="mission-track mg-front"><div class="mission-fill"></div></div>';
      else el.innerHTML='<div class="mission-row mg-front"><span class="mission-name"></span><span class="mg-sub mg-expire"></span></div><div class="mission-row mg-front"><span class="mg-sub mg-duration"></span><span class="mg-fare"></span></div><div class="mission-track mg-front"><div class="mission-fill"></div></div>';
      if(missionDefinition(slot.mission.logic).scheduled){const row=document.createElement('div');row.className='mission-row mg-front mg-sub';row.textContent='출발 · '+departureText(slot.mission.departure);el.insertBefore(row,el.children[1])}
      el.setAttribute('role','button');el.tabIndex=0;
      if(previous==='calculate'&&elapsed-slot.start<2.4)el.classList.add('mg-arrival');
    }else{
      const variant=fxVariant(state.epoch,i,phase,slot.start);el.dataset.fx=String(variant);
      el.style.setProperty('--fx-duration',(slot.end-slot.start)+'s');el.style.setProperty('--fx-offset',(-Math.max(0,elapsed-slot.start))+'s');
      el.innerHTML=fxMarkup(phase,variant);
      if(phase==='transfer'&&variant===0){const packet=document.createElement('i');packet.className='mg-packet';el.append(packet)}
      if(phase==='purge'&&variant===0){for(let j=0;j<50;j++){const f=document.createElement('i');f.className='mg-fragment';f.style.left=(8+(j*37%84))+'%';f.style.top=(10+(j*19%80))+'%';f.style.setProperty('--dx',(j*29%220-110)+'px');f.style.setProperty('--dy',(j*47%160-80)+'px');el.append(f)}}
    }
  }
  if(phase==='offer'){
    const d=missionDefinition(slot.mission.logic),allowed=canAccept(state,i,Math.floor(elapsed))&&canAffordDisplayed(m,slot.mission.cost,Math.floor(elapsed));
    el.setAttribute('aria-disabled',String(!allowed));el.setAttribute('aria-label',d.name+(allowed?' 수락':' 자금 부족'));
    if(d.kind==='idle'){
      setText(el.querySelector('.mission-name'),d.name);
      setText(el.querySelector('.mg-duration'),formatMissionTime(slot.mission.duration));
      setText(el.querySelector('.mg-fare'),moneyText(d.settlement(slot.mission)));
      el.querySelector('.mission-fill').style.transform='scaleX('+clamp((slot.end-elapsed)/OFFER_LIFE)+')';return;
    }
    setText(el.querySelector('.mission-name'),missionName(d,slot.mission));setText(el.querySelector('.mg-expire'),compactTime(slot.end-elapsed));
    setText(el.querySelector('.mg-duration'),d.instant?'즉시 완료':(d.kind==='facility'||((d.kind==='logistics'||d.commerce)&&slot.mission.duration>=86400))?formatMissionTime(slot.mission.duration):compactTime(slot.mission.duration));
    const fare=el.querySelector('.mg-fare');fare.classList.toggle('mg-research-offer',d.kind==='research');setText(fare,d.kind==='research'?moneyText(slot.mission.cost):(slot.mission.cost||d.recovery?moneyText(slot.mission.cost)+' → ':'')+moneyText(d.settlement(slot.mission)));
    el.querySelector('.mission-fill').style.transform='scaleX('+clamp((slot.end-elapsed)/OFFER_LIFE)+')';return;
  }
  const progress=clamp((elapsed-slot.start)/(slot.end-slot.start)),stage=phase==='calculate'?(progress<.3?'임무 데이터 탐색':progress<.65?'임무 조건 계산':progress<.9?'데이터 구성':'수신 완료'):phase==='transfer'?(progress<.3?'임무 데이터 확인':progress<.55?'데이터 패키징':'방치형 전송'):(progress<.3?'임무 유효기간 만료':progress<.55?'데이터 연결 해제':'데이터 분해');
  setText(el.querySelector('.mg-stage'),stage);setText(el.querySelector('.mg-fx-time'),phase==='calculate'&&slot.end-slot.start>GENERATE_DELAY?compactTime(slot.end-elapsed):Math.floor(progress*100)+'%');
  const seg=el.querySelectorAll('.mg-segments i');seg.forEach((e,j)=>{const c=j<Math.floor(progress*20)?'done':j===Math.floor(progress*20)?'live':'';if(e.className!==c)e.className=c});
}
// Transient completion views: never persisted or settled again.
const COMPLETE_EFFECT=5;
const COMPLETE_NAMES=[
  ['MISSION COMPLETE','임무 완료'],['FUND COLLECTION','자금 회수 완료'],['SUCCESS BURST','임무 성공'],
  ['VERIFIED','완료 인증'],['REVENUE REPORT','수익 집계 완료'],['FUND UPLINK','정산 전송 완료'],
  ['REWARD CORE','수익 결정체 회수'],['RECORD SAVED','실적 기록 완료'],['SETTLEMENT SCAN','정산 확인 완료'],['REWARD RECEIVED','수익 지급 완료']
];
function completionIcon(variant,research=false){
  const bits=(name,n)=>'<div class="mg-c-'+name+'">'+fxPieces(n)+'</div>';
  const check='<span class="mg-c-check">✓</span>';
  const icons=[
    bits('rings',3)+check,
    '<div class="mg-c-coins">'+Array.from({length:9},(_,i)=>'<i style="--i:'+i+';--dx:'+((i%5-2)*7-4)+'px"></i>').join('')+'</div>',
    '<div class="mg-c-burst">'+Array.from({length:24},(_,i)=>'<i style="--dx:'+Math.cos(i*2.4)*24+'px;--dy:'+Math.sin(i*2.4)*23+'px"></i>').join('')+'</div>'+check,
    '<div class="mg-c-seal">OK<small>COMPLETE</small></div>',
    bits('bars',5),'<div class="mg-c-beam"></div>',
    '<div class="mg-c-orb"></div><div class="mg-c-orbit"></div>',
    bits('data',16),'<div class="mg-c-scan">SUCCESS</div>',
    '<div class="mg-c-income">'+(research?'✓<small>RESEARCH</small>':'+M<small>RECEIVED</small>')+'</div>'
  ];
  return '<div class="mg-c-icon" aria-hidden="true">'+icons[variant]+'</div>';
}
function completionMarkup(variant,research){
  const name=COMPLETE_NAMES[variant];
  return '<div class="mg-fx-grid"></div><div class="mg-fx-aura"></div><div class="mission-row mg-front"><div class="mission-info"><span class="mission-tag">'+(research?'연구':'경영')+'</span><span class="mission-name"></span></div><span class="mission-time">완료</span></div><div class="mg-fx-row">'+completionIcon(variant,research)+'<div style="flex:1;min-width:0"><div class="mg-signal">'+(research?'RESEARCH COMPLETE':name[0])+'</div><div class="mg-fx-title">'+(research?'연구 완료':name[1])+'</div><div class="mg-fare"></div></div></div><div class="mission-track mg-front"><div class="mission-fill"></div></div>';
}
let completionHiddenSince=null;
function canShowCompletion(a,elapsed,hidden,hiddenSince){
  return !hidden&&elapsed>=a.end&&elapsed<a.end+COMPLETE_EFFECT&&(hiddenSince===null||a.end<hiddenSince);
}
function startCompletion(v,elapsed){
  const a=v.mission,d=missionDefinition(a.logic),research=d.kind==='research';
  const variant=fxVariant(state.epoch,a.id,'complete',a.end);
  v.completed=true;v.card.className='mission mg-complete';v.card.removeAttribute('data-research');
  v.card.dataset.fx=String(variant);
  v.card.style.setProperty('--c-offset',(-Math.max(0,elapsed-a.end))+'s');
  v.card.innerHTML=completionMarkup(variant,research);
  setText(v.card.querySelector('.mission-name'),missionName(d,a));
  if(d.kind==='idle')v.card.querySelector('.mission-tag').hidden=true;
  setText(v.card.querySelector('.mg-fare'),research?'연구 효과 적용 완료':d.instant?'+'+moneyText(d.settlement(a)):a.finalPayment>0?'+'+moneyText(a.finalPayment):'정산 완료');
  v.fill=v.card.querySelector('.mission-fill');
}
const upgradeList=document.getElementById('idle-upgrades');
const upgradeViews=new Map();
const researchDefs=MISSION_LOGIC_LIST.filter(d=>d.kind==='research');
function upgradeEffect(d,spec){
  if(d.family==='refresh')return (11-spec.stage)+'분 → '+(10-spec.stage)+'분';
  if(d.family==='rate')return idleRate(spec.stage-1).toLocaleString('ko-KR')+' → '+moneyText(idleRate(spec.stage))+'/min';
  if(d.family==='auto'){
    const before=spec.stage===1?'수동 수락':(8-spec.stage)*5+'분';
    const after=spec.stage===7?'즉시 수락':(7-spec.stage)*5+'분';
    return '자동수락 '+before+' → '+after;
  }
  return '';
}
function renderUpgrades(elapsed){
  const m=state.management;if(!m)return;
  if(m.idleRion||m.idleStoppedAt){for(const v of upgradeViews.values())v.el.remove();upgradeViews.clear();return}
  for(const d of researchDefs){
    const running=m.active.find(a=>a.logic===d.id);
    const spec=running||nextUpgrade(state,d,state.tick);
    let v=upgradeViews.get(d.id);
    if(!spec){if(v){v.el.remove();upgradeViews.delete(d.id)}continue}
    if(!v){
      const el=document.createElement('button');el.type='button';el.className='mission idle-upgrade-card';
      el.innerHTML='<span class="mission-row"><span class="mission-name"></span><span class="mission-time"></span></span><span class="mission-row"><span class="mg-sub idle-upgrade-effect"></span><span class="idle-upgrade-cost"></span></span><span class="mission-track"><span class="mission-fill" style="display:block"></span></span>';
      el.addEventListener('click',()=>{
        update();const m=state.management,spec=nextUpgrade(state,d,state.tick);
        if(spec&&canAffordDisplayed(m,spec.cost,state.tick)&&startUpgrade(state,d.id)){saveSession();renderManagement(state.tick)}
      });
      v={el,name:el.querySelector('.mission-name'),time:el.querySelector('.mission-time'),effect:el.querySelector('.idle-upgrade-effect'),cost:el.querySelector('.idle-upgrade-cost'),fill:el.querySelector('.mission-fill')};
      const later=researchDefs.slice(researchDefs.indexOf(d)+1).map(x=>upgradeViews.get(x.id)).find(Boolean);
      upgradeList.insertBefore(el,later?.el||null);upgradeViews.set(d.id,v);
    }
    const allowed=!running&&canAffordDisplayed(m,spec.cost,state.tick);
    v.el.disabled=!allowed;v.el.dataset.running=String(!!running);
    setText(v.name,d.name+' Lv.'+spec.stage);
    setText(v.time,running?formatMissionTime(running.end-state.tick):formatMissionTime(spec.duration));
    setText(v.effect,upgradeEffect(d,spec));
    setText(v.cost,running?'연구 중':moneyText(spec.cost));
    v.cost.style.color=running?'#91def4':'';
    v.fill.parentElement.hidden=!running;
    if(running)v.fill.style.transform='scaleX('+clamp((elapsed-running.start)/running.duration)+')';
    v.el.setAttribute('aria-label',v.name.textContent+(running?' 연구 중':allowed?' 연구 시작':' 자금 부족'));
  }
}
const activeViews=new Map();
function renderActive(elapsed){
  const active=state.management?state.management.active.filter(a=>missionDefinition(a.logic).kind!=='research'):[],ids=new Set(active.map(a=>a.id));
  if(state.management)for(const a of takeInstantCompletions(state.management)){
    if(!canShowCompletion(a,elapsed,document.hidden,completionHiddenSince))continue;
    const card=document.createElement('article'),v={card,mission:a,completed:false};list.append(card);activeViews.set(a.id,v);startCompletion(v,elapsed);
  }
  for(const [id,v] of activeViews)if(!ids.has(id)){
    if(!canShowCompletion(v.mission,elapsed,document.hidden,completionHiddenSince)){v.card.remove();activeViews.delete(id);continue}
    if(!v.completed)startCompletion(v,elapsed);
    v.fill.style.transform='scaleX('+clamp((elapsed-v.mission.end)/COMPLETE_EFFECT)+')';
  }
  for(const a of active){
    let v=activeViews.get(a.id);const d=missionDefinition(a.logic);
    if(!v){
      const card=document.createElement('article');card.className='mission mg-running';
      if(d.kind==='idle'){card.classList.add('idle-mission-card');card.innerHTML='<div class="mission-row"><span class="mission-name"></span></div><div class="mission-row"><span class="mission-time"></span><span class="mg-fare"></span></div><div class="mission-track"><div class="mission-fill"></div></div>'}
      else card.innerHTML='<div class="mission-row"><div class="mission-info"><span class="mission-tag">경영</span><span class="mission-name"></span></div><span class="mission-time"></span></div><div class="mission-row"><span class="mg-sub">남은 정산금</span><span class="mg-fare"></span></div><div class="mission-track"><div class="mission-fill"></div></div>';
      if(d.scheduled){const row=document.createElement('div');row.className='mission-row mg-sub';row.textContent='출발 · '+departureText(a.departure);card.insertBefore(row,card.children[1])}
      card.querySelector('.mission-name').textContent=missionName(d,a);if(d.kind==='research'){card.dataset.research='true';card.querySelector('.mission-tag').textContent='연구';card.querySelector('.mg-fare').parentElement.hidden=true}list.append(card);v={card,time:card.querySelector('.mission-time'),fare:card.querySelector('.mg-fare'),fill:card.querySelector('.mission-fill'),mission:a,completed:false};activeViews.set(a.id,v);
    }
    const runStart=d.scheduled?a.departure:a.start,waiting=d.scheduled&&elapsed<runStart;
    const remainingTime=waiting?runStart-state.tick:a.end-state.tick;
    setText(v.time,(waiting?'대기 ':'')+formatMissionTime(remainingTime));setText(v.fare,moneyText(missionRemaining(a)));v.fill.style.transform='scaleX('+clamp(waiting?(elapsed-a.start)/(runStart-a.start):(elapsed-runStart)/a.duration)+')';
  }
}
function sortHome(){
  const active=[];
  if(state.management)state.management.active.forEach(a=>{const v=activeViews.get(a.id);if(v)active.push({end:a.end,card:v.card})});
  for(const v of activeViews.values())if(v.completed)active.push({end:v.mission.end,card:v.card});
  for(const v of rionRunning.values())active.push(v);
  active.sort((a,b)=>a.end-b.end);
  const desired=active.map(a=>a.card),visible=[...list.children];
  if(visible.length!==desired.length||visible.some((el,i)=>el!==desired[i]))desired.forEach(el=>list.append(el));
}
// Display order only: slot indices remain stable for acceptance, construction and saving.
function offerDisplayOrder(m,t){
  const slots=m.slots;
  // Match the actual enabled state of the offer cards, including the displayed balance.
  const groups=slots.map((v,i)=>!v?3:v.phase==='offer'?(canAccept(state,i,t)&&canAffordDisplayed(m,v.mission.cost,t)?0:1):2);
  const totals=slots.map(v=>v?.phase==='offer'?moneyBig(missionTotal(v.mission)):null);
  return slots.map((v,i)=>i).sort((i,j)=>{
    const a=slots[i],b=slots[j],g=groups[i]-groups[j];
    if(g)return g;
    if(groups[i]<2){const x=totals[i],y=totals[j];if(x!==y)return x<y?-1:1;}
    if(a&&b)return a.end-b.end||a.start-b.start||i-j;
    return i-j;
  });
}
function sortOfferViews(m,t){
  const desired=offerDisplayOrder(m,t).map(i=>slotViews[i].el);
  // Do not detach/recreate cards every frame. Preserve their phase animations and event handlers.
  for(let i=0;i<desired.length;i++){
    const current=offerList.children[i],el=desired[i];
    if(current===el)continue;
    if(typeof offerList.moveBefore==='function')offerList.moveBefore(el,current||null);
    else offerList.insertBefore(el,current||null);
  }
}
// All actual balance changes use the same fixed five-second animation deadline.
const FUND_EFFECT_SECONDS=5;
let fundDisplay=null;
function updateFundDisplay(v,m,elapsed,instant=false){
  const time=v?Math.max(v.time,elapsed):elapsed,target=m.balance;
  const settled=()=>({time,balance:target,target,from:target,start:time,end:time});
  if(!v||instant||time-v.time>=FUND_EFFECT_SECONDS||typeof target==='string'||typeof v.balance==='string'||typeof v.target==='string')return settled();
  const running=v.end>v.start;
  if(running&&time>=v.end)return settled();
  if(!running){
    if(target===v.balance)return settled();
    return {time,balance:v.balance,target,from:v.balance,start:time,end:time+FUND_EFFECT_SECONDS};
  }
  const progress=clamp((time-v.start)/(v.end-v.start));
  const current=v.from+(v.target-v.from)*progress;
  const balance=Math.round(current);
  if(target!==v.target)return {time,balance,target,from:current,start:time,end:v.end};
  return {...v,time,balance};
}
function canAffordDisplayed(m,cost,t){
  return fundDisplay!==null&&geMoney(fundDisplay.balance,cost)&&geMoney(fundAt(m,t),cost);
}
function renderFundValue(m,elapsed){
  const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  fundDisplay=updateFundDisplay(fundDisplay,m,elapsed,document.hidden||reduced);
  setText(fundValue,moneyText(fundDisplay.balance));
}
function renderManagement(elapsed){
  if(state.storyCollapse?.retired){fundCard.hidden=!!state.storyCollapse.fundGone;rankCard.hidden=true;idlePanel.hidden=true;renderUiRion();return;}
  const m=state.management;
  if(m&&m.constructionStart!==null){
    fundCard.hidden=false;renderFundValue(m,elapsed);
    setText(idleIncomeValue,'+'+moneyText(minuteIncome(m,state.tick)));
    rankCard.hidden=false;setText(rankValue,m.rank.toLocaleString('ko-KR')+'위');
    setText(rankDelta,m.rankDelta>0?'▲ '+m.rankDelta:m.rankDelta<0?'▼ '+Math.abs(m.rankDelta):'―');rankDelta.style.color=m.rankDelta>0?'#81c995':m.rankDelta<0?'#ed9292':'#778393';
    offerArea.hidden=false;
    offerList.hidden=!!m.idleStoppedAt;
    document.getElementById('ordinary-offer-heading').hidden=!!m.idleStoppedAt;
    autoToggle.hidden=!!m.idleStoppedAt||m.upgrades.auto===0;autoToggle.setAttribute('aria-pressed',String(m.upgrades.autoEnabled));setText(autoToggle,'자동수락 '+(m.upgrades.autoEnabled?'ON':'OFF'));
    setText(offerCount,m.slots.filter(v=>v&&v.phase==='offer').length+' / '+m.slots.length);
    if(!m.idleStoppedAt){ensureSlotViews(m.slots.length);slotViews.forEach((v,i)=>renderSlot(v,m.slots[i],i,elapsed,m));sortOfferViews(m,Math.floor(elapsed));}
    renderIdleRion(elapsed);
  }
  renderUpgrades(elapsed);renderActive(elapsed);renderRion(elapsed);sortHome(elapsed);renderUiRion();
}


function renderIdleRion(elapsed){
  const m=state.management,p=document.getElementById('idle-rion-result'),u=document.getElementById('idle-rion-upgrade'),v=m.idleRion;
  p.hidden=!m.idleStoppedAt;u.hidden=!v;
  if(!m.idleStoppedAt)return;
  const title=document.getElementById('idle-rion-status');
  setText(title,v?'방치형 리온 Lv. 0 · 분석 완료':'방치형 리온 Lv. 0 · 분석 중');
  setText(document.getElementById('idle-rion-summary'),v?'기존 자금 '+moneyText(v.balance)+' · 남은 정산금 '+moneyText(v.remaining)+' · 연구 환급 '+moneyText(v.refund)+' · 기존 분당 수익 '+moneyText(v.oldRate)+' · 최초 분당 수익 '+moneyText(moneyBig(v.oldRate)>100000n?100000: v.oldRate):formatMissionTime(Math.max(0,m.idleStoppedAt+DAY-state.tick)));
  if(!v)return;
  const spec=v.upgrade||idleUpgradeSpec(v.rate);
  setText(document.getElementById('idle-rion-upgrade-name'),spec?'분당 수익':'성장 완료');
  setText(document.getElementById('idle-rion-upgrade-time'),spec?formatMissionTime(v.upgrade?v.upgrade.end-state.tick:spec.duration):'');
  setText(document.getElementById('idle-rion-upgrade-effect'),spec?moneyText(v.rate)+' → '+moneyText(spec.next)+'/min':moneyText(v.rate)+'/min');
  setText(document.getElementById('idle-rion-upgrade-cost'),spec?(v.upgrade?'연구 중':moneyText(spec.cost)):'');
  u.disabled=!spec||!!v.upgrade||!canAffordDisplayed(m,spec.cost,state.tick);
  const fill=document.getElementById('idle-rion-upgrade-fill');fill.parentElement.hidden=!v.upgrade;
  if(v.upgrade)fill.style.transform='scaleX('+clamp((elapsed-v.upgrade.start)/v.upgrade.duration)+')';
}
document.getElementById('idle-rion-upgrade').addEventListener('click',()=>{
  update();if(startIdleRionUpgrade(state.management,state.tick)){saveSession();renderManagement(state.tick)}
});
