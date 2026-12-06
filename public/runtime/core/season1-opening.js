'use strict';
// Story0 opening uses the real game cards, economy and story reader.
// Development-only seed; no reads or writes to persistent storage.
function seedOpeningDevelopment(s,t){
 const m=s.management;m.balance=1206221549;m.upgrades.rate=8;
 advanceManagement(s,t);
 for(let i=0;i<4;i++){acceptManagement(s,i,t);m.slots[i]=generateOffer(s,t,randomInt,Math.random)}
}
const openingStyle=document.createElement('style');
openingStyle.textContent=`
#season1-opening-background{position:fixed;inset:0;z-index:0;pointer-events:none;background-position:center;background-size:cover;opacity:0;transition:opacity 5s ease-in-out}
body.season1-opening #world{position:relative;z-index:1}
#season1-opening-background.visible{opacity:1}
body.season1-quake #world{animation:season1Quake .32s linear infinite;filter:blur(.45px)}
@keyframes season1Quake{0%,100%{transform:none}25%{transform:translate(-2px,1px) skewX(-.5deg)}50%{transform:translate(3px,-2px) skewX(.5deg)}75%{transform:translate(-3px,2px)}}
.season1-erase{animation:season1Erase 1.25s ease forwards}
@keyframes season1Erase{25%{transform:translateX(-3px) skewX(2deg);filter:blur(.6px)}55%{opacity:.65;transform:translateX(3px);clip-path:inset(0 0 15% 0)}100%{opacity:0;transform:scaleY(.05);filter:blur(4px);clip-path:inset(48% 0 48% 0)}}
#season1-opening-story{animation:season1Reveal 2s ease both}@keyframes season1Reveal{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
#season1-opening-symbol{width:38px;height:38px;color:#ed7777;overflow:visible;filter:drop-shadow(0 0 7px #d64a4a66)}
#season1-opening-symbol path{transform-box:fill-box;transform-origin:center}#season1-opening-symbol .f2{transform:translate(5px,-5px) rotate(12deg);opacity:.65}#season1-opening-symbol .f3{transform:translate(-8px,3px) rotate(-17deg);opacity:.45}#season1-opening-symbol .f4{transform:translate(7px,12px) rotate(25deg);opacity:.3}
.season1-opening-brand{display:flex;align-items:center;gap:10px}.season1-opening-brand small{display:block;color:#a3afc3;font-size:10px;margin-top:4px}
.season1-corrupt{color:#ff9a9a;text-shadow:2px 0 #783b4d,-2px 0 #39627b}
@media(prefers-reduced-motion:reduce){body.season1-quake #world,.season1-erase{animation:none}#season1-opening-background{transition:none}}
`;
document.head.append(openingStyle);
const openingShapes=[
['M40 4 72 22v36L56 67 M44 39 72 22','M40 4 8 22v36L40 76 M8 22 35 38 M24 13 56 32','M47 72 40 76 M40 65V76 M56 32V51','M40 45V58 M35 38 43 34 38 47 46 54 40 65'],
['M40 6 A34 34 0 0 1 72 29 M51 9 Q63 25 61 37','M34 7 A34 34 0 0 0 8 49 M9 35 Q23 25 36 30','M16 61 A34 34 0 0 0 61 67 M37 69 L32 53','M72 39 A34 34 0 0 1 66 57 M43 17 L35 34 47 40 36 53 49 63 M12 43 Q29 56 45 51'],
['M17 19 A34 16 -35 0 1 67 11 M54 15 L47 28','M10 31 Q-1 56 23 62 L33 55 M20 15 Q40 7 62 35','M47 63 Q75 61 73 42 M45 52 L58 70','M36 31 L48 30 53 43 44 51 31 45 36 31 M41 31 L38 40 47 45 M17 46 L28 41']];
function openingSymbol(n){const el=document.getElementById('season1-opening-symbol');el.innerHTML=openingShapes[n].map((d,i)=>'<path class="f'+(i+1)+'" d="'+d+'" stroke="currentColor" stroke-width="1.8"/>').join('')}
function checkSeason1Opening(){
 if(state.season1Opening||!state.season1Preparation||state.tick-state.rion.analysis.system<24)return;
 const m=state.management;state.season1Preparation.remaining=0;
 const v=rionRunning.get('initial-analysis');if(v){v.card.remove();rionRunning.delete('initial-analysis')}
 const offers=[...offerList.children].filter(el=>!el.hidden).map(el=>({el,slot:slotViews.findIndex(v=>v.el===el)}));
 const running=[...list.children].filter(el=>!el.hidden).map(el=>({el,id:[...activeViews].find(([,v])=>v.card===el)?.[0]}));
 const now=performance.now();state.season1Opening={phase:'retiring',at:now,paidAt:now,rate:minuteIncome(m,state.tick),offers,running,lossStep:0};
 document.body.classList.add('season1-opening');const bg=document.createElement('div');bg.id='season1-opening-background';bg.style.backgroundImage='linear-gradient(180deg,#060a1033,#060a1099),url("'+window.MYON_OPENING_ART+'")';document.body.prepend(bg);requestAnimationFrame(()=>bg.classList.add('visible'));
 idlePanel.inert=true;m.upgrades.autoEnabled=false;autoToggle.hidden=true;
 document.querySelector('.idle-upgrades').hidden=true;
 const brand=world.querySelector('header .brand');brand.classList.add('season1-opening-brand');brand.innerHTML='<svg id="season1-opening-symbol" viewBox="0 0 80 80" fill="none" hidden></svg><div>MYON<small id="season1-opening-sub" hidden>망가진 마이온</small></div>';
 window.scrollTo(0,0);
}
function renderSeason1Opening(){
 const c=state.season1Opening,m=state.management,now=performance.now(),age=now-c.at;
 const phase=p=>{c.phase=p;c.at=now;};
 const clock=document.getElementById('clock'),symbol=document.getElementById('season1-opening-symbol');
 if(c.phase==='retiring'||c.phase==='quake'){
  const minutes=Math.floor((now-c.paidAt)/60000);if(minutes>0){m.balance=addMoney(m.balance,packMoney(moneyBig(c.rate)*BigInt(minutes)));c.paidAt+=minutes*60000}
  setText(fundValue,moneyText(m.balance));setText(idleIncomeValue,'+'+moneyText(c.rate));updateClock();
 }
 if(c.phase==='retiring'){
  if(!c.offers.length){offerArea.hidden=true;}
  const group=c.offers.length?c.offers:c.running;
  if(!group.length){idlePanel.hidden=true;document.body.classList.add('season1-quake');symbol.hidden=false;openingSymbol(0);phase('quake');return}
  if(age>=8750)group[0].el.classList.add('season1-erase');
  if(age>=10000){const v=group.shift();v.el.remove();if(v.slot>=0)m.slots[v.slot]=null;if(v.id!==undefined)m.active=m.active.filter(a=>a.id!==v.id);if(!c.offers.length)offerArea.hidden=true;if(!c.running.length)document.querySelector('.idle-running-title').hidden=true;c.at+=10000;}
  return;
 }
 if(c.phase==='quake'&&age>=5000){setText(idleIncomeValue,'—');idleIncomeValue.style.color='#ff8e8e';const err=document.createElement('div');err.textContent='복구 불가능';err.style.color='#ff8e8e';fundCard.append(err);phase('loss');return}
 if(c.phase==='loss'){
  const step=Math.min(16,Math.max(0,Math.floor((age-3000)/3200)+1));
  while(c.lossStep<step){c.lossStep++;const b=moneyBig(m.balance),left=BigInt(17-c.lossStep);m.balance=packMoney(b-(b+left-1n)/left);}
  setText(fundValue,moneyText(m.balance));fundValue.style.color='#ff8e8e';
  if(c.lossStep>=3){clock.classList.add('season1-corrupt');const d=new Date(Date.now()+Math.floor(Math.sin(Math.floor(now/250)*8)*1e12)),p=Object.fromEntries(clockFormat.formatToParts(d).map(x=>[x.type,x.value]));setText(document.getElementById('clock-time'),p.hour+':'+p.minute);setText(document.getElementById('clock-date'),p.year+'.'+p.month+'.'+p.day);}
  if(c.lossStep===16){document.body.classList.remove('season1-quake');symbol.hidden=true;phase('zero');}return;
 }
 if(c.phase==='zero'&&age>=1800){fundCard.classList.add('season1-erase');clock.classList.add('season1-erase');phase('vanish');return}
 if(c.phase==='vanish'&&age>=1250){fundCard.hidden=true;clock.hidden=true;window.scrollTo(0,0);phase('silence');return}
 if(c.phase==='silence'&&age>=10000){
  const el=document.createElement('section');el.id='season1-opening-story';world.append(el);window.MYON_MOUNT_OPENING(el);
  document.getElementById('season1-opening-sub').hidden=false;symbol.hidden=false;openingSymbol(0);phase('story');c.shape=0;return;
 }
 if(c.phase==='story'){const shape=Math.floor(age/10000)%3;if(shape!==c.shape){c.shape=shape;openingSymbol(shape)}}
}
