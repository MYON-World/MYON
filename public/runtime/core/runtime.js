'use strict';
function advanceIdleTimeline(s,t){
  const m=s.management,at=s.rion.analysis.idle;
  let changed=false;
  if(at!==undefined&&!m.idleStoppedAt&&t>=at){
    advanceManagement(s,at);m.idleStoppedAt=at;m.slots=Array(10).fill(null);changed=true;
  }
  if(at!==undefined&&!m.idleRion&&t>=at+DAY){
    advanceManagement(s,at+DAY);applyIdleRion(m,at+DAY);changed=true;
  }
  return advanceManagement(s,t)||changed;
}

function update(){
  if(!state)return;
  const elapsed=Math.max(0,(performance.now()-startedAt)/1000),tick=Math.floor(elapsed);
  if(tick!==lastTick){
    lastTick=tick;state.tick=tick;
    const rionChanged=Rion.advance(state.rion,tick,state.epoch);
    window.MYON_STORY_THEME?.(state);
    if(Object.hasOwn(state.rion.levels,'story')&&!state.story0Seen){state.story0Seen=true;saveSession();window.MYON_STORY_PROLOGUE?.();}
    const changed=advanceIdleTimeline(state,tick);
    updateClock();
    if(changed||rionChanged||tick%30===0)saveSession();
  }
  renderManagement(elapsed);
}
function frame(){if(!state)return;update();window.requestAnimationFrame(frame)}
function begin(saved){
  if(state)return;
  state=saved||fresh(Date.now());
  if(!state.rion)state.rion=Rion.fresh();
  const elapsed=Math.max(state.tick,Math.floor((Date.now()-state.epoch)/1000),0);
  initManagement(state,elapsed);
  startedAt=performance.now()-elapsed*1000;
  window.MYON_STORY_THEME?.(state);document.body.classList.add('world-mode');
  home.hidden=true;world.hidden=false;document.getElementById('clock').focus();
  update();saveSession();checkUpdate();
  // A tab-local flag survives reloads but normally disappears when the tab closes.
  try{sessionStorage.setItem(TAB_STARTED_KEY,'1')}catch(error){/* Manual entry remains available. */}
  window.setInterval(update,250);window.requestAnimationFrame(frame);window.setInterval(checkUpdate,UPDATE_INTERVAL);
}
start.addEventListener('click',()=>begin(readSession()));
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){completionHiddenSince=state?Math.max(0,(performance.now()-startedAt)/1000):null;update();saveSession()}else{update();completionHiddenSince=null;checkUpdate(true)}
});
window.addEventListener('focus',()=>{if(!document.hidden)checkUpdate(true)});
window.addEventListener('online',()=>checkUpdate(true));
window.addEventListener('pagehide',()=>{update();saveSession()});
let resumeAfterUpdate=false,resumeInTab=false,resumeScroll=0,resumeView='home';
try{
  resumeInTab=sessionStorage.getItem(TAB_STARTED_KEY)==='1';
  const pending=sessionStorage.getItem(UPDATE_RESUME_KEY);
  resumeScroll=Math.max(0,Number(sessionStorage.getItem(UPDATE_SCROLL_KEY))||0);
  resumeView=sessionStorage.getItem(UPDATE_VIEW_KEY)||'home';
  sessionStorage.removeItem(UPDATE_RESUME_KEY);sessionStorage.removeItem(UPDATE_SCROLL_KEY);sessionStorage.removeItem(UPDATE_VIEW_KEY);
  resumeAfterUpdate=!!pending&&pending===new URL(location.href).searchParams.get('update');
}catch(error){}
const initialSaved=readSession();window.MYON_STORY_THEME?.(initialSaved);
if(resumeAfterUpdate||(resumeInTab&&(initialSaved?.rion?.levels?.ui??-1)<1)){
  const saved=readSession();
  if(saved){
    begin(saved);
    if(resumeAfterUpdate){if(!hasUiRion()||resumeView!=='home')selectPage(resumeView);if(currentPage===resumeView)window.requestAnimationFrame(()=>window.scrollTo(0,resumeScroll));}
  }
}
