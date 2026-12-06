'use strict';
// Story0 progress is durable; only visible-world entry starts the collapse.
const storyLines=[
['시스템 리온','유저님, 제 목소리가 들리시나요?'],
['시스템 리온','방치형 리온과의 연결이 완전히 끊어졌습니다.'],
['시스템 리온','자금 시스템과 표준시간에도 심각한 이상이 발생했습니다.'],
['시스템 리온','현재 상태로는 복구할 수 없습니다.'],
['유저','나 어떻게 해?'],
['시스템 리온','...... ㄱ 그게.'],
['유저','내돈 다 어딨어???'],
['시스템 리온','........ ㄱ 그게..... 글쎄요... 저도 잘.....'],
['시스템 리온','이제는 시간까지 사라졌어요. ㅠㅠ'],
['시스템 리온','안 되겠어요. 어떻게든 복구해야겠어요.'],
['시스템 리온','제가 빨리 복구할 임무를 찾아서 알려드릴게요.'],
['시스템 리온','잠시만요...']];
const storyStyle=document.createElement('style');
storyStyle.textContent=`
@keyframes storyShake{0%,100%{transform:none;filter:none}20%{transform:translate(-3px,2px) skewX(2deg);filter:blur(1px)}40%{transform:translate(4px,-2px) skewX(-3deg);filter:blur(2px)}60%{transform:translate(-4px,-2px);filter:blur(1px)}80%{transform:translate(3px,2px)}}
.story-shake header,.story-shake #fund-card{animation:storyShake .22s infinite}.story-heavy header,.story-heavy #fund-card{animation:storyShake .12s infinite;filter:contrast(1.4)}
.story-fragment{transition:transform 1s,opacity 1s}.story-damage-1 .f1{transform:translate(3px,-2px)}.story-damage-2 .f1,.story-damage-3 .f1{transform:translate(16px,-9px);opacity:.2}.story-damage-2 .f2{transform:translate(-5px,2px)}.story-damage-3 .f2{transform:translate(-15px,8px);opacity:.2}.story-damage-3 .f3{transform:translate(5px,12px);opacity:.4}
#story-symbol.story-symbol-gone{opacity:0;visibility:hidden;transition:opacity .65s,visibility 0s .65s}
@keyframes storyVanish{0%{opacity:1}35%{transform:skewX(8deg);filter:blur(2px)}100%{opacity:0;transform:scaleY(.05);filter:blur(6px)}}.story-vanish{animation:storyVanish 1.1s forwards}
#story-repair{margin-top:12px;color:#f4a1a1}#story-repair button,#story-complete{margin-top:10px;width:100%}.story-source{color:#91def4;font-size:12px;margin-bottom:10px}.story-reward{border-top:1px solid #314154;padding-top:10px;color:#aebfd2}.story-reward .mission-row{color:#eef3ff}
#story-dialogue{position:fixed;bottom:0;left:0;right:0;z-index:1000;background:#070b12f5;border-top:1px solid #52798a;padding:18px max(20px,calc((100% - 420px)/2)) calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;display:grid;grid-template-rows:20px minmax(88px,auto) 44px;gap:8px}#story-dialogue[hidden]{display:none!important}#story-dialogue p{margin:0;min-height:88px;white-space:pre-line;line-height:1.8}#story-dialogue button{justify-self:end;min-width:96px}#story-dialogue button[hidden]{visibility:hidden;display:block!important;pointer-events:none}#story-dialogue button.question{background:#392e21;border:1px solid #b28b53;color:#ffe0a9;min-width:220px}
@media(prefers-reduced-motion:reduce){.story-shake header,.story-shake #fund-card,.story-heavy header,.story-heavy #fund-card{animation:none}.story-vanish{animation:none}}
`;
document.head.append(storyStyle);
const storyPanel=document.createElement('section');storyPanel.id='story-dialogue';storyPanel.hidden=true;storyPanel.setAttribute('role','dialog');storyPanel.innerHTML='<strong></strong><p aria-live="polite"></p><button class="mission-select" type="button">다음</button>';document.body.append(storyPanel);
const storySpeaker=storyPanel.querySelector('strong'),storyText=storyPanel.querySelector('p'),storyNext=storyPanel.querySelector('button');
const repair=document.createElement('div');repair.id='story-repair';repair.hidden=true;repair.innerHTML='<div>망가진 마이온이 방치형 시스템까지 날렸어요.</div><button class="mission-select" type="button">복구하기</button><div role="status"></div><div class="story-loss"></div>';fundCard.append(repair);
const repairButton=repair.querySelector('button'),repairStatus=repair.querySelector('[role=status]');
repairButton.onclick=()=>{repairButton.disabled=true;repairStatus.textContent='복구 시도 중...';setTimeout(()=>{repairStatus.textContent='복구 실패';repairButton.disabled=false},950)};
let storyVisibleAt=0,storyLastFrame=0,storyShown=-1,storyTyping=false,storyToken=0,storyAuto=0;
function storySave(){saveSession()}
function retireStoryIdle(c){
 const m=state.management; c.retired=true;delete state.rion.levels.idle;delete state.rion.analysis.idle;state.rion.jobs=[];m.active=[];m.slots=Array(10).fill(null);delete m.idleRion;m.idleStoppedAt=state.tick;m.upgrades.autoEnabled=false;m.processedAt=state.tick;m.nextRank=null;
 for(const card of rionOfferViews.values())card.remove();rionOfferViews.clear();for(const v of rionRunning.values())v.card.remove();rionRunning.clear();closeRionDialog();if(currentPage==='rion:idle'||currentPage==='home')selectPage('rion');storySave();
}
function updateStoryCollapse(){
 if(!state||document.hidden||world.hidden||(state.rion.levels.ui??-1)<1||!Object.hasOwn(state.rion.levels,'story'))return;
 if(!state.storyCollapse){state.storyCollapse={phase:'intro',elapsed:0,retired:false,fundGone:false,clockGone:false,line:0,lossStep:0};state.story0Seen=true;storySave();}
 const c=state.storyCollapse;
 if(c.phase==='search'&&state.tick>=c.searchAt+1800){c.phase='ready';storySave();}
}
function storySetPhase(c,phase){c.phase=phase;c.elapsed=0;storySave()}
function renderStoryCollapse(){
 const c=state?.storyCollapse;if(!c)return;
 const now=performance.now(),dt=storyLastFrame?Math.min(250,now-storyLastFrame):0;storyLastFrame=now;
 if(!document.hidden&&!world.hidden)c.elapsed+=dt;
 if(c.phase==='intro'){
  document.body.classList.toggle('story-shake',c.elapsed>=1200&&c.elapsed<5600);
  document.body.classList.toggle('story-heavy',c.elapsed>=7100&&c.elapsed<14600);
  if(c.elapsed>=9800)idleIncomeValue.textContent=c.elapsed<13400?'불안정':'+0 M';
  if(c.elapsed>=14100&&!c.retired)retireStoryIdle(c);
  if(c.elapsed>=20500)storySetPhase(c,'loss');
 }
 if(c.retired){state.management.processedAt=state.tick;idlePanel.hidden=true;document.getElementById('idle-income-row').hidden=true;repair.hidden=c.fundGone||c.phase==='intro'&&c.elapsed<14600;fundValue.textContent=moneyText(state.management.balance);}
 if(c.phase==='loss'){
  const step=Math.min(16,Math.floor(c.elapsed/3200));
  if(step>c.lossStep){let b=moneyBig(state.management.balance);for(let i=c.lossStep+1;i<=step;i++){let left=BigInt(17-i),loss=i===16?b:(b/left|| (b>0n?1n:0n));b-=loss;repair.querySelector('.story-loss').textContent='−'+moneyText(loss);}state.management.balance=packMoney(b);c.lossStep=step;storySave();}
  if(c.lossStep>=16||moneyBig(state.management.balance)===0n){state.management.balance=0;storySetPhase(c,'zero');}
 }
 const symbol=document.getElementById('story-symbol');
 const damage=c.phase==='intro'?0:c.phase==='loss'?Math.min(3,1+Math.floor(c.lossStep/5)):4;
 symbol.classList.toggle('story-symbol-gone',damage===4);for(let i=1;i<=3;i++)symbol.classList.toggle('story-damage-'+i,damage===i);
 if(c.phase==='zero'&&c.elapsed>=1800)storySetPhase(c,'fund-vanish');
 fundCard.classList.toggle('story-vanish',c.phase==='fund-vanish');
 if(c.phase==='fund-vanish'&&c.elapsed>=1100){c.fundGone=true;storySetPhase(c,'silence')}
 if(c.fundGone)fundCard.hidden=true;
 if(c.phase==='silence'&&c.elapsed>=10000)storySetPhase(c,'dialogue');
 if(c.phase==='dialogue'&&!document.hidden){storyPanel.hidden=false;if(storyShown!==c.line)showStoryLine(c);}
 else storyPanel.hidden=true;
 const clock=document.getElementById('clock');clock.classList.toggle('story-vanish',c.phase==='clock-vanish');
 if(c.phase==='clock-vanish'&&c.elapsed>=1100){c.clockGone=true;c.line=8;storySetPhase(c,'dialogue')}
 clock.hidden=c.clockGone;
 document.getElementById('story-temp-mission').hidden=c.phase!=='ready';
}
function advanceStoryLine(c){
 if(c.line===7){storySetPhase(c,'clock-vanish');return}
 if(c.line===storyLines.length-1){c.searchAt=state.tick;storySetPhase(c,'search');return}
 c.line++;storySave();showStoryLine(c);
}
function showStoryLine(c){
 const token=++storyToken;storyShown=c.line;const [speaker,line]=storyLines[c.line];storySpeaker.textContent=speaker;storySpeaker.style.color=speaker==='유저'?'#eab76c':'#91def4';storyText.textContent='';storyNext.classList.remove('question');storyNext.textContent='계속';storyNext.hidden=speaker==='유저';storyTyping=true;let i=0;
 function finish(){if(token!==storyToken||!storyTyping)return;storyTyping=false;storyText.textContent=line;const next=storyLines[c.line+1];if(c.line===7||c.line===11||speaker==='유저'){storyNext.hidden=true;setTimeout(()=>{if(token===storyToken&&c.phase==='dialogue')advanceStoryLine(c)},c.line===7?1800:c.line===11?1500:1100)}else{storyNext.hidden=false;storyNext.textContent=next?.[0]==='유저'?next[1]:'다음';storyNext.classList.toggle('question',next?.[0]==='유저')}}
 storyNext.onclick=()=>{if(storyNext.hidden)return;if(storyTyping)finish();else advanceStoryLine(c)};
 if(speaker==='유저'||matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
 const chars=Array.from(line);function type(){if(token!==storyToken||!storyTyping)return;storyText.textContent=chars.slice(0,++i).join('');if(i>=chars.length)finish();else setTimeout(type,chars[i-1]==='.'?85:36)}type();
}
document.getElementById('story-complete').onclick=()=>{const c=state?.storyCollapse;if(c?.phase!=='ready')return;state.rion.levels.mission=0;state.rion.analysis.mission=state.tick;storySetPhase(c,'complete');document.getElementById('story-temp-mission').hidden=true;renderUiRion();};
