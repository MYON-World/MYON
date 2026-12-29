// Six independent shared slots. Virtual NPC arrivals are deterministic from server time,
// so idle time advances the market without per-NPC rows, cron jobs or client-side randomness.
import { gameFields } from './game-fields.js'
export const BOARD_INTERVAL_MS = 5*60*1000
export const BOARD_SIZE=6
export const missionEpoch=now=>Math.floor(now/BOARD_INTERVAL_MS)
function score(value){let h=2166136261;for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;return h>>>0}
const templates=gameFields.flatMap(f=>f.missions.map((m,i)=>({key:f.id+':'+i,fieldId:f.id,title:m.title,durationMs:m.durationMs})))
// A slot receives one NPC pickup at a separately randomized point in each five-minute window.
// A pickup replaces only that slot, not the entire board; previous offers cannot reappear.
export function npcPickupAt(slot,epoch){
 return epoch*BOARD_INTERVAL_MS+15000+score('npc:'+slot+':'+epoch)%(BOARD_INTERVAL_MS-30000)
}
function slotGeneration(slot,now){
 const epoch=missionEpoch(now)
 return now>=npcPickupAt(slot,epoch)?epoch:epoch-1
}
export function availableMissions(now,claimed=[]){
 const taken=new Set(claimed)
 return Array.from({length:BOARD_SIZE},(_,slot)=>{
  const generation=slotGeneration(slot,now)
  const pool=templates.filter((_,i)=>i%BOARD_SIZE===slot).sort((a,b)=>score(slot+':'+generation+':'+a.key)-score(slot+':'+generation+':'+b.key)||a.key.localeCompare(b.key))
  if(!pool.length)return null
  let i=0,id
  do{id='npc:'+slot+':'+generation+':'+i;i++}while(taken.has(id))
  const m=pool[(i-1)%pool.length]
  return {id,fieldId:m.fieldId,title:m.title,durationMs:m.durationMs}
 }).filter(Boolean)
}
async function board(db,now){
 const epoch=missionEpoch(now)
 const rows=await db.prepare('SELECT mission_id FROM game_mission_claims WHERE epoch BETWEEN ? AND ?').bind(epoch-1,epoch).all()
 const next=Math.min(...Array.from({length:BOARD_SIZE},(_,slot)=>npcPickupAt(slot,slotGeneration(slot,now)+1)))
 return {missions:availableMissions(now,rows.results.map(r=>r.mission_id)),refreshAtMs:Math.min(next,now+30000)}
}
const receipt=row=>({id:row.mission_id,requestId:row.request_id,fieldId:row.field_id,title:row.title,durationMs:row.duration_ms,startedAtMs:row.started_at,endsAtMs:row.started_at+row.duration_ms})
export async function publicGameMissions(db,json,now=Date.now()){return json(await board(db,now))}
export async function acceptGameMission(db,sub,body,json,now=Date.now()){
 const requestId=body?.requestId,missionId=body?.missionId
 if(typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId)||typeof missionId!=='string'||missionId.length>120)return json({error:'잘못된 임무 요청입니다.'},400)
 const existing=()=>db.prepare('SELECT * FROM game_mission_claims WHERE google_sub=? AND request_id=?').bind(sub,requestId).first()
 let row=await existing()
 if(row)return row.mission_id===missionId?json({mission:receipt(row)}):json({error:'잘못된 임무 요청입니다.'},400)
 const current=await board(db,now)
 const mission=current.missions.find(m=>m.id===missionId)
 if(!mission)return json({error:'이미 수락되었거나 갱신된 임무입니다.'},409)
 const generation=Number(mission.id.split(':')[2])
 await db.prepare('INSERT INTO game_mission_claims (mission_id,epoch,google_sub,request_id,field_id,title,duration_ms,started_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING').bind(mission.id,generation,sub,requestId,mission.fieldId,mission.title,mission.durationMs,now).run()
 row=await existing()
 if(!row||row.mission_id!==missionId)return json({error:'이미 수락된 임무입니다.'},409)
 return json({mission:receipt(row)})
}
