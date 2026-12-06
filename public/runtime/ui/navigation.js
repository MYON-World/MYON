'use strict';
let currentPage='home';
let uiRionVisible=false;
const idlePanel=document.getElementById('idle-panel'),rionMenuPanel=document.getElementById('rion-menu-panel'),rionDetailPanel=document.getElementById('rion-detail-panel'),rionNav=document.getElementById('rion-nav'),rionGlobalOffers=document.getElementById('rion-global-offers');
function hasUiRion(){return !!state&&Object.hasOwn(state.rion.levels,'ui')}
function selectPage(page){
  if(!hasUiRion())return page==='home';
  if(page!=='home'&&page!=='rion'&&!(page.startsWith('rion:')&&Object.hasOwn(state.rion.levels,page.slice(5))))return false;
  currentPage=page;
  idlePanel.hidden=page!=='home'||!!state.storyCollapse?.retired;
  rionMenuPanel.hidden=page!=='rion';
  rionDetailPanel.hidden=!page.startsWith('rion:');
  if(page.startsWith('rion:'))renderRionDetail(page.slice(5),true);
  if(page==='rion')renderRionMenu();
  syncGlobalRionOffers();
  window.scrollTo(0,0);
  return true;
}
document.getElementById('rion-nav-button').addEventListener('click',()=>selectPage('rion'));
function rionMenuItems(levels){
  const items=[...(Object.hasOwn(levels,'idle')||state?.storyCollapse?.retired?[]:[{id:'idle',name:'방치형',level:null}]),...Object.entries(levels).map(([id,level])=>({id,name:Rion.definition(id,level)?.name||id,level}))];
  const group=name=>/^[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(name)?0:1;
  return items.sort((a,b)=>group(a.name)-group(b.name)||a.name.localeCompare(b.name,group(a.name)===0?'ko':'en'));
}
function renderRionMenu(){
  window.MYON_RION_VIEWS.menu(rionMenuItems(state.rion.levels),selectPage);
}
function renderRionDetail(id,force=false){
  const level=state.rion.levels[id],d=Rion.definition(id,level);
  const detail={id,level,name:d?.name||id};
  if(id==='system'){
    const age=SEASON1_PAUSED&&state.season1Preparation?DAY-state.season1Preparation.remaining:state.tick-state.rion.analysis.system,definition=Rion.definition('system',0);
    Object.assign(detail,{active:Rion.activeLevels(state.rion,state.tick),age:Math.min(age,DAY),reveal:definition.analysis,status:SEASON1_PAUSED?'일시정지':age>=DAY?'분석 완료':'분석 중',
      collapsed:!!state.storyCollapse?.fundGone,count:state.storyCollapse?.retired?(state.storyCollapse.phase==='ready'?'1개':'0개'):String(state.management.active.filter(a=>missionDefinition(a.logic).kind!=='research').length+rionRunning.size)+'개',
      fund:fundValue.textContent,income:idleIncomeValue.textContent});
  }
  if(id==='mission')detail.story=state.rion.levels.story;
  window.MYON_RION_VIEWS.detail(detail);
}
function syncGlobalRionOffers(){
  const outside=hasUiRion()&&currentPage!=='home';
  const target=outside?rionGlobalOffers:rionOffers;
  for(const card of rionOfferViews.values())if(card.parentNode!==target)target.append(card);
  rionGlobalOffers.hidden=!outside||rionGlobalOffers.children.length===0;
}
function renderUiRion(){
  if(!hasUiRion())return;
  if(!uiRionVisible){uiRionVisible=true;world.classList.add('ui-rion-unlocked');rionNav.hidden=false;selectPage('rion')}
  if(currentPage==='rion')renderRionMenu();
  else if(currentPage.startsWith('rion:'))renderRionDetail(currentPage.slice(5));
  syncGlobalRionOffers();
}
