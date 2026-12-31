// All fields share this Level 0 time engine. Existing freight save is upgraded in place.
import { createGameState as createFreightState, missionProgress } from './game-freight.js'
import { getGameField, gameFields, fieldCategories } from './game-fields.js'
import {LEVEL_ZERO_FIELD_GOAL} from '../worker/src/game-progression.js'
export { missionProgress,LEVEL_ZERO_FIELD_GOAL }
const freightId = 'freight'
const tagFreight = mission => mission ? {...mission,fieldId:freightId,title:mission.cargo} : null
export function createGameState(){return migrateGameState(createFreightState())}
export function migrateGameState(saved){
  if(saved.version===2) return saved
  if(saved.version!==1 || !Array.isArray(saved.offers)) throw new Error('지원하지 않는 게임 저장 형식입니다.')
  return {...saved,version:2,offers:saved.offers.map(tagFreight),active:tagFreight(saved.active),
    lastCompleted:tagFreight(saved.lastCompleted),fieldCounts:{freight:saved.completedCount},fieldSequences:{},totalDurationMs:0}
}
export function advanceGame(state,nowMs){
  const mission=state.active
  if(!mission||!Number.isFinite(nowMs)||nowMs<mission.endsAtMs) return state
  return {...state,active:null,
    completedCount:state.completedCount+1,
    fieldCounts:{...state.fieldCounts,[mission.fieldId]:(state.fieldCounts[mission.fieldId]||0)+1},
    totalDurationMs:state.totalDurationMs+mission.durationMs,
    totalDistanceM:state.totalDistanceM+(mission.distanceM||0),
    totalWeightKg:state.totalWeightKg+(mission.weightKg||0),
    lastCompleted:{...mission,completedAtMs:mission.endsAtMs}}
}
export function applyGameAction(old,command={}){
  const state=advanceGame(old,command.nowMs)
  const pending=state.pendingServerMission
  if(command.type==='legacy-import'){
    if(typeof command.account!=='string'||!command.account||state.legacyImportAccount&&state.legacyImportAccount!==command.account||pending?.account&&pending.account!==command.account)return state
    if(state.legacyImportAccount===command.account||!Object.values(state.fieldCounts||{}).some(n=>n>0))return state
    return {...state,legacyImportAccount:command.account}
  }
  if(command.type==='server-begin'){
    if(state.active||pending||typeof command.missionId!=='string'||typeof command.requestId!=='string'||!command.account)return state
    return {...state,pendingServerMission:{missionId:command.missionId,requestId:command.requestId,account:command.account}}
  }
  if(command.type==='server-reject'&&pending?.requestId===command.requestId)return {...state,pendingServerMission:null}
  if(command.type!=='server-confirm'||state.active||!pending)return state
  const mission=command.mission
  if(!mission||mission.id!==pending.missionId||mission.requestId!==pending.requestId||!getGameField(mission.fieldId)||
    typeof mission.title!=='string'||!Number.isFinite(mission.startedAtMs)||!Number.isFinite(mission.durationMs)||mission.durationMs<=0||
    mission.endsAtMs!==mission.startedAtMs+mission.durationMs)return state
  return advanceGame({...state,pendingServerMission:null,active:{...mission}},command.nowMs)
}

// Personal activity ranking uses completed missions only, grouped by the top-level field.
export function activityRanking(state) {
  const categories = new Map()
  for (const f of gameFields) {
    const count = state?.fieldCounts?.[f.id] || 0
    categories.set(f.categoryId,(categories.get(f.categoryId)||0)+count)
  }
  const total = [...categories.values()].reduce((sum,count)=>sum+count,0)
  return fieldCategories.map(c=>({id:c.id,label:c.label,count:categories.get(c.id)||0}))
    .filter(c=>c.count>0)
    .sort((a,b)=>b.count-a.count)
    .map(c=>({...c,percent:total?c.count/total*100:0}))
}

// Other players and virtual NPCs look identical on the public board.
export function externalPickupMissions(previous,next,ownIds=[]){
 const remaining=new Set(next.map(m=>m.id)),own=new Set(ownIds)
 return previous.filter(m=>!remaining.has(m.id)&&!own.has(m.id))
}
export const externalPickupCount=(previous,next,ownIds=[])=>externalPickupMissions(previous,next,ownIds).length
// The server's NPC slot is stable when its offer changes.
export const missionSlot=mission=>{
 if(typeof mission.id!=='string')return String(mission.id)
 const regional=mission.id.match(/^(r\d{10}):(\d+):/)
 return regional?regional[1]+':'+regional[2]:(mission.id.match(/^npc:(\d+):/)?.[1]??mission.id)
}
export function overlayPickupCards(offers,pickups){
 const bySlot=new Map(pickups.map(m=>[missionSlot(m),m]))
 return offers.map(m=>bySlot.has(missionSlot(m))?{...bySlot.get(missionSlot(m)),npcPicked:true}:m)
}

// A fresh server snapshot is not a stream of missed pickup events. A suspended or
// disconnected board must silently catch up before animating live changes again.
export const MAX_LIVE_BOARD_GAP_MS=45000
export function isLiveBoardRefresh(lastSuccessAt,now,needsSnapshot=false){
 return !needsSnapshot&&Number.isFinite(lastSuccessAt)&&lastSuccessAt>0&&Number.isFinite(now)&&now>=lastSuccessAt&&now-lastSuccessAt<=MAX_LIVE_BOARD_GAP_MS
}

// Shared missions and personal upgrades use the same server completion clock.
export function orderActiveWork(missions=[],upgrade=null,deviceUpgrade=null){
 const work=missions.map(task=>({kind:'mission',key:'mission:'+task.id,task}))
 if(upgrade)work.push({kind:'upgrade',key:'upgrade:'+upgrade.targetLimit,task:upgrade})
 if(deviceUpgrade)work.push({kind:'device-upgrade',key:'device-upgrade:'+deviceUpgrade.targetLimit,task:deviceUpgrade})
 return work.sort((a,b)=>(a.task.pausedAtMs!=null?1:0)-(b.task.pausedAtMs!=null?1:0)||a.task.endsAtMs-b.task.endsAtMs||a.key.localeCompare(b.key))
}

// Growth is independent per leaf field. Retain historical counts; only the display is capped.
export function fieldGrowthRanking(state){
 return gameFields.map(field=>({id:field.id,label:field.label,categoryId:field.categoryId,count:Math.min(LEVEL_ZERO_FIELD_GOAL,Math.max(0,state?.fieldCounts?.[field.id]||0))}))
  .filter(field=>field.count>0).sort((a,b)=>b.count-a.count)
}
export function fieldGoalStatus(state,fieldId,activeMissions=[]){
 const completed=Math.max(0,state?.fieldCounts?.[fieldId]||0)
 if(completed>=LEVEL_ZERO_FIELD_GOAL)return 'complete'
 if(completed+activeMissions.filter(m=>m.fieldId===fieldId).length>=LEVEL_ZERO_FIELD_GOAL)return 'reserved'
 return ''
}
