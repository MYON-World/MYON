// All fields share this Level 0 time engine. Existing freight save is upgraded in place.
import { createGameState as createFreightState, missionProgress } from './game-freight.js'
import { getGameField, gameFields, fieldCategories } from './game-fields.js'
export { missionProgress }
const freightId = 'freight'
const tagFreight = mission => mission ? {...mission,fieldId:freightId,title:mission.cargo} : null
export function createGameState(){return migrateGameState(createFreightState())}
export function migrateGameState(saved){
  if(saved.version===2) return saved
  if(saved.version!==1 || !Array.isArray(saved.offers)) throw new Error('지원하지 않는 게임 저장 형식입니다.')
  return {...saved,version:2,offers:saved.offers.map(tagFreight),active:tagFreight(saved.active),
    lastCompleted:tagFreight(saved.lastCompleted),fieldCounts:{freight:saved.completedCount},fieldSequences:{},totalDurationMs:0}
}
function genericMission(field,sequence){
  const template=field.missions[(sequence-1)%field.missions.length]
  return {id:field.id+':'+sequence,fieldId:field.id,title:template.title,durationMs:template.durationMs}
}
export function fieldOffers(state,fieldId){
  const field=getGameField(fieldId)
  if(!field) return []
  const sequence=state.fieldSequences[fieldId] || 1
  return Array.from({length:Math.min(3,field.missions.length)},(_,i)=>genericMission(field,sequence+i))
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
  if(command.type!=='accept'||state.active||!Number.isFinite(command.nowMs)) return state
  const fieldId=command.fieldId||freightId
  const mission=fieldOffers(state,fieldId).find(item=>item.id===command.missionId)
  if(!mission) return state
  // One active task initially. Generic offers derive from compact field counters, not a giant stored list.
  const sequence=Number(String(mission.id).split(':').pop())
  return {...state,fieldSequences:{...state.fieldSequences,[fieldId]:sequence+1},
   active:{...mission,startedAtMs:command.nowMs,endsAtMs:command.nowMs+mission.durationMs}}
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
