'use strict';
'use strict';
const home=document.getElementById('home'),world=document.getElementById('world'),start=document.getElementById('start'),list=document.getElementById('missions');
const BUILD_REVISION=window.MYON_BUILD_REVISION;
const SAVE_KEY='myon.session.fixed-observation';
const TAB_STARTED_KEY='myon.tab.started';
const UPDATE_RESUME_KEY='myon.update.resume',UPDATE_SCROLL_KEY='myon.update.scroll',UPDATE_VIEW_KEY='myon.update.view';
const UPDATE_INTERVAL=10000;
const notice=document.getElementById('update-notice'),applyButton=document.getElementById('apply-update'),saveError=document.getElementById('save-error');
let availableRevision=null,checking=false,lastCheck=-Infinity,saveBlocked=false,applying=false;
let state=null,startedAt=null,lastTick=-1;

const MINUTE=60,HOUR=3600,DAY=86400;
const clamp=n=>Math.max(0,Math.min(1,n));
function randomInt(min,max){return min+Math.floor(Math.random()*(max-min+1))}
const SAVE_RULE='management-v1';
function fresh(origin){return {epoch:origin,tick:0,management:makeManagement(0),rion:Rion.fresh()}}
// One-way migration: preserve the existing save key, clock and economic state.
// Remove only retired observation fields and their obsolete zero-cost contract.
function migrateSave(s){
  if(!s||s.rule!=='fixed-observation-v1')return s;
  const m=s.management;
  if(m&&Array.isArray(m.active)&&Array.isArray(m.slots)){
    m.active=m.active.filter(a=>a?.logic!=='observation-purge');
    m.slots=m.slots.map(v=>v?.mission?.logic==='observation-purge'
      ?{phase:'calculate',start:s.tick,end:v.phase==='transfer'?Math.max(s.tick+1,v.next):s.tick+GENERATE_DELAY}
      :v);
    delete m.observationPurgeAvailableAt;
  }
  for(const key of ['count','summaryCompletedAt','waitRule','cards','fieldCounts','research','retiredAt','observationPurgeAt'])delete s[key];
  s.rule=SAVE_RULE;
  return s;
}
function validState(s){
  const n=v=>Number.isSafeInteger(v)&&v>=0;
  return !!s&&s.rule===SAVE_RULE&&n(s.epoch)&&n(s.tick)&&validManagement(s)&&(s.rion===undefined||Rion.valid(s.rion));
}
