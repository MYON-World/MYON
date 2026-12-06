'use strict';
const SEASON1_PAUSE_AT=1796565928000;
const SEASON1_PAUSED=true;
const DEVELOPMENT_MODE=window.MYON_DEV_MODE===true;
function freezeSeasonPreparation(s){
  if(DEVELOPMENT_MODE||!SEASON1_PAUSED||!Object.hasOwn(s.rion.levels,'system')||s.season1Preparation)return false;
  const start=s.rion.analysis.system;
  const at=Math.max(start,Math.floor((SEASON1_PAUSE_AT-s.epoch)/1000));
  s.season1Preparation={remaining:Math.max(0,DAY-(at-start)),paused:true};
  return true;
}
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
  if(DEVELOPMENT_MODE&&state.season1Opening){renderSeason1Opening();return;}
  const elapsed=Math.max(0,(performance.now()-startedAt)/1000),tick=Math.floor(elapsed);
  if(tick!==lastTick){
    lastTick=tick;state.tick=tick;
    const frozen=freezeSeasonPreparation(state);
    const rionChanged=SEASON1_PAUSED||state.storyCollapse?false:Rion.advance(state.rion,tick,state.epoch);
    window.MYON_STORY_THEME?.(state);
    const changed=state.storyCollapse?.retired?false:advanceIdleTimeline(state,tick);
    if(!SEASON1_PAUSED)updateStoryCollapse();
    updateClock();
    if(changed||rionChanged||frozen||tick%30===0)saveSession();
  }
  renderManagement(elapsed);
  if(DEVELOPMENT_MODE)checkSeason1Opening();
  else if(!SEASON1_PAUSED||state.storyCollapse)renderStoryCollapse();
}
function frame(){if(!state)return;update();window.requestAnimationFrame(frame)}
function begin(saved){
  if(state)return;
  state=saved||fresh(Date.now());
  if(!state.rion)state.rion=Rion.fresh();
  const elapsed=Math.max(state.tick,Math.floor((Date.now()-state.epoch)/1000),0);
  initManagement(state,elapsed);
  if(DEVELOPMENT_MODE)seedOpeningDevelopment(state,elapsed);
  startedAt=performance.now()-elapsed*1000;
  window.MYON_STORY_THEME?.(state);document.body.classList.add('world-mode');
  home.hidden=true;world.hidden=false;document.getElementById('clock').focus();
  update();saveSession();checkUpdate();
  // A tab-local flag survives reloads but normally disappears when the tab closes.
  try{if(!DEVELOPMENT_MODE)sessionStorage.setItem(TAB_STARTED_KEY,'1')}catch(error){/* Manual entry remains available. */}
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
if(!DEVELOPMENT_MODE)try{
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
