import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFile } from 'node:fs/promises'
import worker from '../worker/src/index.js'
import {gameFields} from '../worker/src/game-fields.js'
import {BANK_FIELD_ID} from '../worker/src/content/economy/0/user-actions/rules.js'
import {PROPERTY_WORK_ROLES,propertyDutyFor} from '../worker/src/content/property/0/user-actions/staff-roles.js'
import {availableMissions,npcPickupAt,BOARD_INTERVAL_MS,BOARD_SIZE,REGIONAL_BOARD_SIZE} from '../worker/src/game-missions.js'
const migration=await readFile(new URL('../worker/migrations/0004_game_missions.sql',import.meta.url),'utf8')
const auth=await readFile(new URL('../worker/migrations/0002_auth.sql',import.meta.url),'utf8')
const characterMigration=await readFile(new URL('../worker/migrations/0011_game_characters.sql',import.meta.url),'utf8')
const regionMigration=await readFile(new URL('../worker/migrations/0012_game_character_start_region.sql',import.meta.url),'utf8')
const boardMigration=await readFile(new URL('../worker/migrations/0014_game_mission_regions.sql',import.meta.url),'utf8')
const dutyMigration=await readFile(new URL('../worker/migrations/0021_game_mission_npcs.sql',import.meta.url),'utf8')
const pauseMigration=await readFile(new URL('../worker/migrations/0022_bank_work_pause.sql',import.meta.url),'utf8')
const exclusiveMigration=await readFile(new URL('../worker/migrations/0023_bank_exclusive_work.sql',import.meta.url),'utf8')
const deviceLocationMigration=await readFile(new URL('../worker/migrations/0028_game_device_locations.sql',import.meta.url),'utf8')
const propertyWorkMigration=await readFile(new URL('../worker/migrations/0032_game_property_work.sql',import.meta.url),'utf8')+'\n'+await readFile(new URL('../worker/migrations/0033_game_facility_quota_resume.sql',import.meta.url),'utf8')
const deviceUpgradeMigration=await readFile(new URL('../worker/migrations/0031_game_device_upgrades.sql',import.meta.url),'utf8')
const handoffMigration=await readFile(new URL('../worker/migrations/0030_game_work_handoff.sql',import.meta.url),'utf8')
const deviceWorkMigration=await readFile(new URL('../worker/migrations/0029_game_device_work.sql',import.meta.url),'utf8')
const adminWorkMigration=await readFile(new URL('../worker/migrations/0025_game_admin_work.sql',import.meta.url),'utf8')
const region='4111710700'
const regionalBoard='/api/game-missions?regionCode='+region
const origin='https://myon-world.github.io'
const tokA='a'.repeat(72),tokB='b'.repeat(72)
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('')
function adapter(sqlite){return {prepare(sql){return {bind(...args){const p=sqlite.prepare(sql);return {first:async()=>p.get(...args)||null,all:async()=>({results:p.all(...args)}),run:async()=>({meta:p.run(...args)})}}}}}}
test('NPC orders change individually, even with no players connected',()=>{
 const epoch=123,now=epoch*BOARD_INTERVAL_MS
 const a=availableMissions(now);assert.equal(a.length,BOARD_SIZE);assert.deepEqual(availableMissions(now),a)
 const pickups=Array.from({length:BOARD_SIZE},(_,slot)=>npcPickupAt(slot,epoch)).sort((a,b)=>a-b)
 assert.equal(new Set(pickups).size,BOARD_SIZE)
 for(const time of pickups){
  const before=availableMissions(time-1),after=availableMissions(time)
  assert.equal(after.filter((x,i)=>x.id!==before[i].id).length,1)
  assert.ok(!after.some(x=>!before.some(y=>y.id===x.id)&&x.durationMs<=0))
 }
 assert.deepEqual(availableMissions(now+BOARD_INTERVAL_MS-1),availableMissions(now+BOARD_INTERVAL_MS))
 const next=availableMissions(now,[a[0].id]);assert.equal(next.length,BOARD_SIZE);assert.ok(!next.some(m=>m.id===a[0].id))
 assert.deepEqual(next.slice(1),a.slice(1))
 assert.notDeepEqual(availableMissions(now+86400000),a)
})
test('real worker handler: guests browse, only authenticated users reserve, no double acceptance, identical retry',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000
 t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 sqlite.exec(await readFile(new URL('../worker/migrations/0010_game_mission_reward_quotes.sql',import.meta.url),'utf8'))
 sqlite.exec(await readFile(new URL('../worker/migrations/0006_game_legacy_counts.sql',import.meta.url),'utf8'))
 sqlite.exec(await readFile(new URL('../worker/migrations/0007_game_upgrades.sql',import.meta.url),'utf8'))
 sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration)
 const db=adapter(sqlite),env={DB:db}
 for(const [sub,token] of [['a',tokA],['b',tokB]]){
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,Date.now());sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run(sub,'테스트 '+sub,'male','4111710700')
  sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,Date.now()+600000)
 }
 const request=(path,token,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
 const publicRes=await request(regionalBoard),board=await publicRes.json()
 assert.equal(publicRes.status,200);assert.equal(board.missions.length,REGIONAL_BOARD_SIZE)
 const m=board.missions[0];const body={missionId:m.id,requestId:crypto.randomUUID()}
 assert.equal((await request('/api/game-missions/accept',null,body)).status,401)
 const staleOfferId=m.id.split(':').slice(0,4).join(':')
 assert.equal((await request('/api/game-missions/accept',tokA,{missionId:staleOfferId,requestId:crypto.randomUUID()})).status,409)
 const response=await request('/api/game-missions/accept',tokA,body)
 assert.equal(response.status,200);const {mission}=await response.json()
 assert.equal(mission.id,m.id);assert.equal(mission.endsAtMs-mission.startedAtMs,m.durationMs)
 assert.equal(mission.rewardAmount,m.rewardAmount)
 assert.equal(sqlite.prepare('SELECT reward_amount FROM game_mission_claims WHERE mission_id=?').get(m.id).reward_amount,m.rewardAmount)
 const retry=await request('/api/game-missions/accept',tokA,body)
 assert.deepEqual((await retry.json()).mission,mission)
 const conflict=await request('/api/game-missions/accept',tokB,{...body,requestId:crypto.randomUUID()})
 assert.equal(conflict.status,409)
 const newBoard=await (await request(regionalBoard)).json()
 assert.ok(!newBoard.missions.some(x=>x.id===m.id));assert.equal(newBoard.missions.length,REGIONAL_BOARD_SIZE)
 assert.equal(JSON.stringify(newBoard).includes('google_sub'),false)
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM game_mission_claims').get().count,1)
 const stale=newBoard.missions[1];now=npcPickupAt(1,123,region)+1
 assert.equal((await request('/api/game-missions/accept',tokB,{missionId:stale.id,requestId:crypto.randomUUID()})).status,409)
 assert.deepEqual((await (await request('/api/game-missions/accept',tokA,body)).json()).mission,mission)
 sqlite.close()
})

test('two sessions of the same account share records and cannot reserve two missions concurrently',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000
 t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 sqlite.exec(await readFile(new URL('../worker/migrations/0010_game_mission_reward_quotes.sql',import.meta.url),'utf8'))
 sqlite.exec(await readFile(new URL('../worker/migrations/0007_game_upgrades.sql',import.meta.url),'utf8'))
 sqlite.exec(await readFile(new URL('../worker/migrations/0005_game_account_progress.sql',import.meta.url),'utf8'))
 sqlite.exec(await readFile(new URL('../worker/migrations/0006_game_legacy_counts.sql',import.meta.url),'utf8'))
 sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration)
 const env={DB:adapter(sqlite)},tokC='c'.repeat(72)
 for(const sub of ['a','b']){sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,now);sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run(sub,'테스트 '+sub,'male','4111710700')}
 for(const [sub,token] of [['a',tokA],['a',tokC],['b',tokB]])sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,now+30*86400000)
 const request=(path,token,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
 assert.equal((await request('/api/game-state',null)).status,401)
 const offers=(await (await request(regionalBoard)).json()).missions
 const a={missionId:offers[0].id,requestId:crypto.randomUUID()},b={missionId:offers[1].id,requestId:crypto.randomUUID()}
 const results=await Promise.all([request('/api/game-missions/accept',tokA,a),request('/api/game-missions/accept',tokC,b)])
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
 assert.equal((await results.find(r=>r.status===409).json()).code,'ACTIVE_MISSION')
 const {mission}=await results.find(r=>r.status===200).json()
 const read=async token=>(await (await request('/api/game-state',token)).json()).state
 const p1=await read(tokA),p2=await read(tokC)
 assert.deepEqual(p1,p2);assert.deepEqual(p1.activeMissions,[mission]);assert.equal(p1.completedCount,0)
 assert.deepEqual((await read(tokB)).activeMissions,[])
 now=mission.endsAtMs
 const end=await read(tokC)
 assert.equal(end.completedCount,1);assert.equal(end.fieldCounts[mission.fieldId],1);assert.equal(end.totalDurationMs,mission.durationMs)
 assert.deepEqual(end.activeMissions,[]);assert.deepEqual(end.lastCompleted,mission)
 assert.deepEqual(end.notifications,[{id:'mission:'+mission.id,kind:'mission',title:mission.title,completedAtMs:mission.endsAtMs,targetLimit:null}])
 assert.deepEqual((await read(tokB)).notifications,[])
 assert.deepEqual(await read(tokA),end);assert.deepEqual(await read(tokA),end)
 const next=(await (await request(regionalBoard)).json()).missions[0]
 assert.equal((await request('/api/game-missions/accept',tokC,{missionId:next.id,requestId:crypto.randomUUID()})).status,200)
 assert.equal((await read(tokA)).activeMissions.length,1);assert.equal((await read(tokA)).completedCount,1)
 assert.equal((await read(tokB)).completedCount,0)
 sqlite.close()
})

test('legacy freight and server trade counts are restored exactly once across devices',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000
 t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 sqlite.exec(await readFile(new URL('../worker/migrations/0010_game_mission_reward_quotes.sql',import.meta.url),'utf8'))
 sqlite.exec(await readFile(new URL('../worker/migrations/0007_game_upgrades.sql',import.meta.url),'utf8'))
 sqlite.exec(await readFile(new URL('../worker/migrations/0006_game_legacy_counts.sql',import.meta.url),'utf8'))
 sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration)
 const env={DB:adapter(sqlite)},tokC='c'.repeat(72)
 for(const sub of ['a','b']){sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,now);sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run(sub,'테스트 '+sub,'male','4111710700')}
 for(const [sub,token] of [['a',tokA],['a',tokC],['b',tokB]])sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,now+30*86400000)
 sqlite.prepare('INSERT INTO game_mission_claims(mission_id,epoch,google_sub,request_id,field_id,title,duration_ms,started_at) VALUES (?,?,?,?,?,?,?,?)').run('old-trade',122,'a','old','online','생활용품 판매',60000,now-120000)
 const request=(token,body)=>worker.fetch(new Request('https://worker.invalid/api/game-state',{method:body?'POST':'GET',headers:{Origin:origin,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
 const before=(await (await request(tokA)).json()).state
 assert.deepEqual(before.fieldCounts,{online:1})
 const local={fieldCounts:{freight:1,online:1}}
 const results=await Promise.all([request(tokA,local),request(tokC,local)])
 for(const result of results){assert.equal(result.status,200);assert.deepEqual((await result.json()).state.fieldCounts,{freight:1,online:1})}
 const synced=(await (await request(tokC)).json()).state
 assert.equal(synced.completedCount,2)
 assert.deepEqual((await (await request(tokB)).json()).state.fieldCounts,{})
 assert.equal((await request(tokA,{fieldCounts:{freight:-1}})).status,400)
 assert.equal((await request(null,local)).status,401)
 sqlite.prepare('INSERT INTO game_mission_claims(mission_id,epoch,google_sub,request_id,field_id,title,duration_ms,started_at) VALUES (?,?,?,?,?,?,?,?)').run('new-freight',123,'a','new','freight','생활용품 운송',60000,now-120000)
 assert.equal((await (await request(tokA,local)).json()).state.fieldCounts.freight,2)
 assert.equal((await (await request(tokC,local)).json()).state.completedCount,3)
 sqlite.close()
})

test('personal capacity upgrade runs independently, unlocks a second shared slot exactly once',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000
 t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 sqlite.exec(await readFile(new URL('../worker/migrations/0010_game_mission_reward_quotes.sql',import.meta.url),'utf8'))
 for(const path of ['0006_game_legacy_counts.sql','0007_game_upgrades.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+path,import.meta.url),'utf8'))
 sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration)
 const env={DB:adapter(sqlite)},tokC='c'.repeat(72)
 for(const sub of ['a','b']){sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,now);sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run(sub,'테스트 '+sub,'male','4111710700')}
 for(const [sub,token] of [['a',tokA],['a',tokC],['b',tokB]])sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,now+30*86400000)
 const request=(path,token,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
 const read=async token=>(await (await request('/api/game-state',token)).json()).state
 const offers=async()=>(await (await request(regionalBoard)).json()).missions
 const start=async(token,targetLimit)=>request('/api/game-upgrades/start',token,{targetLimit})
 const accept=async(token,m)=>request('/api/game-missions/accept',token,{missionId:m.id,requestId:crypto.randomUUID()})
 assert.equal((await read(tokA)).missionLimit,1)
 assert.equal((await start(null,2)).status,401)
 assert.equal((await start(tokA,3)).status,409)
 const pair=await Promise.all([start(tokA,2),start(tokC,2)])
 assert.deepEqual(pair.map(r=>r.status),[200,200])
 const upgrade=(await pair[0].json()).upgrade
 assert.deepEqual((await pair[1].json()).upgrade,upgrade)
 assert.equal(upgrade.endsAtMs-now,30*60000)
 const longMission=(await offers()).sort((a,b)=>b.durationMs-a.durationMs)[0]
 assert.ok(longMission.durationMs>upgrade.durationMs)
 assert.equal((await accept(tokA,longMission)).status,200)
 assert.equal((await read(tokC)).activeMissions.length,1)
 assert.deepEqual((await read(tokC)).activeUpgrade,upgrade)
 assert.equal((await start(tokA,3)).status,409)
 assert.equal((await accept(tokC,(await offers())[0])).status,409)
 now=upgrade.endsAtMs
 const upgraded=await read(tokC)
 assert.equal(upgraded.missionLimit,2)
 assert.equal(upgraded.activeUpgrade,null)
 assert.deepEqual(upgraded.notifications,[{id:'upgrade:2',kind:'upgrade',title:'',completedAtMs:upgrade.endsAtMs,targetLimit:2}])
 assert.equal(upgraded.nextUpgrade.targetLimit,3)
 assert.equal(upgraded.nextUpgrade.durationMs,60*60000)
 const newOffers=await offers()
 const secondPair=await Promise.all([accept(tokA,newOffers[0]),accept(tokC,newOffers[1])])
 assert.deepEqual(secondPair.map(r=>r.status).sort(),[200,409])
 assert.equal((await read(tokA)).activeMissions.length,2)
 assert.equal((await read(tokB)).missionLimit,1)
 assert.equal((await start(tokC,3)).status,200)
 assert.equal((await read(tokA)).activeUpgrade.targetLimit,3)
 assert.equal((await start(tokA,2)).status,200)
 assert.equal((await read(tokA)).activeUpgrade.targetLimit,3)
 const beforeMigration=await read(tokA)
 const rowsBefore=sqlite.prepare('SELECT * FROM game_capacity_upgrades ORDER BY target_limit').all()
 // This test replays a historical upgrade migration out of order, after the latest device triggers.
 const deviceTriggers=sqlite.prepare("SELECT name,sql FROM sqlite_master WHERE type='trigger' AND name LIKE '%_work_device_presence_%'").all()
 for(const trigger of deviceTriggers)sqlite.exec('DROP TRIGGER '+trigger.name)
 sqlite.exec(await readFile(new URL('../worker/migrations/0008_game_upgrades_unbounded.sql',import.meta.url),'utf8'))
 for(const trigger of deviceTriggers)sqlite.exec(trigger.sql)
 assert.deepEqual(sqlite.prepare('SELECT * FROM game_capacity_upgrades ORDER BY target_limit').all(),rowsBefore)
 assert.deepEqual(await read(tokA),beforeMigration)
 // Advance through the old 10-mission cap and verify both sessions see the same progression.
 for(let target=3;target<=12;target++){
  assert.equal((await start(tokA,target+1)).status,409)
  const attempts=await Promise.all([start(tokA,target),start(tokC,target)])
  assert.deepEqual(attempts.map(r=>r.status),[200,200])
  const current=(await attempts[0].json()).upgrade
  assert.deepEqual((await attempts[1].json()).upgrade,current)
  assert.equal(current.durationMs,30*60000*(target-1))
  now=current.endsAtMs
  const account=await read(tokC)
  assert.equal(account.missionLimit,target)
  assert.equal(account.activeUpgrade,null)
  assert.equal(account.nextUpgrade.targetLimit,target+1)
  assert.equal(account.nextUpgrade.durationMs,30*60000*target)
 }
 assert.equal((await read(tokB)).missionLimit,1)
 assert.equal((await start(tokA,Number.MAX_SAFE_INTEGER)).status,400)
 sqlite.close()
})

test('zero-stage leaf caps at 100, including concurrent reservations, without removing shared offers',async(t)=>{
 let now=123*BOARD_INTERVAL_MS
 let pair=[]
 for(let epoch=123;epoch<5000&&!pair.length;epoch++){
  now=epoch*BOARD_INTERVAL_MS
  const board=availableMissions(now,[],region)
  const first=board.find(m=>board.filter(n=>n.fieldId===m.fieldId).length>=2)
  if(first)pair=board.filter(m=>m.fieldId===first.fieldId).slice(0,2)
 }
 assert.equal(pair.length,2)
 t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 sqlite.exec(await readFile(new URL('../worker/migrations/0010_game_mission_reward_quotes.sql',import.meta.url),'utf8'))
 for(const path of ['0005_game_account_progress.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0008_game_upgrades_unbounded.sql','0009_game_field_progress.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+path,import.meta.url),'utf8'))
 sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration)
 const env={DB:adapter(sqlite)},tokC='c'.repeat(72)
 for(const sub of ['a','b']){sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,now);sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run(sub,'테스트 '+sub,'male','4111710700')}
 for(const [sub,token] of [['a',tokA],['a',tokC],['b',tokB]])sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,now+365*86400000)
 const request=(path,token,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
 const read=async token=>(await (await request('/api/game-state',token)).json()).state
 const accept=(token,m)=>request('/api/game-missions/accept',token,{missionId:m.id,requestId:crypto.randomUUID()})
 const fieldId=pair[0].fieldId
 for(let i=0;i<99;i++)sqlite.prepare('INSERT INTO game_mission_claims(mission_id,epoch,google_sub,request_id,field_id,title,duration_ms,started_at) VALUES (?,?,?,?,?,?,?,?)').run('old-'+i,0,'a','old-'+i,fieldId,'기존 완료 임무',60000,now-120000)
 sqlite.prepare('INSERT INTO game_capacity_upgrades VALUES (?,?,?,?)').run('a',2,now-3600000,1800000)
 assert.equal((await read(tokA)).fieldCounts[fieldId],99)
 const results=await Promise.all([accept(tokA,pair[0]),accept(tokC,pair[1])])
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
 const accepted=(await results.find(r=>r.status===200).json()).mission
 assert.equal((await results.find(r=>r.status===409).json()).code,'FIELD_GOAL_RESERVED')
 const rejected=pair.find(m=>m.id!==accepted.id)
 assert.equal((await accept(tokB,rejected)).status,200)
 now=accepted.endsAtMs
 assert.equal((await read(tokC)).fieldCounts[fieldId],100)
 let sameField=null
 for(let i=0;i<5000&&!sameField;i++){
  const board=(await (await request(regionalBoard)).json()).missions
  sameField=board.find(m=>m.fieldId===fieldId)
  if(!sameField)now+=BOARD_INTERVAL_MS
 }
 assert.ok(sameField)
 const blocked=await accept(tokA,sameField)
 assert.equal(blocked.status,409);assert.equal((await blocked.json()).code,'FIELD_STAGE_UNAVAILABLE')
 assert.equal((await read(tokA)).fieldCounts[fieldId],100)
 sqlite.close()
})

test('account notifications combine completed work in latest-first order, bounded to five',async(t)=>{
 const now=123*BOARD_INTERVAL_MS+1000
 t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 for(const name of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0013_game_notification_index.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
 sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration)
 for(const sub of ['a','b'])sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,now)
 for(const [sub,token] of [['a',tokA],['b',tokB]])sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,now+600000)
 const insert=sqlite.prepare('INSERT INTO game_mission_claims (mission_id,epoch,google_sub,request_id,field_id,title,duration_ms,started_at,reward_amount) VALUES (?,?,?,?,?,?,?,?,?)')
 for(let i=1;i<=7;i++)insert.run('test-'+i,123,'a',crypto.randomUUID(),'freight','임무 '+i,1000,now-i*1000-1000,10)
 insert.run('active',123,'a',crypto.randomUUID(),'freight','진행 중',1000,now,10)
 insert.run('other',123,'b',crypto.randomUUID(),'freight','다른 유저',1000,now-2000,10)
 sqlite.prepare('INSERT INTO game_capacity_upgrades VALUES (?,?,?,?)').run('a',2,now-1801500,1800000)
 const read=async token=>(await (await worker.fetch(new Request('https://worker.invalid/api/game-state',{headers:{Origin:origin,Authorization:'Bearer '+token}}),{DB:adapter(sqlite)})).json()).state
 const a=await read(tokA),b=await read(tokB)
 assert.deepEqual(a.notifications.map(n=>n.id),['mission:test-1','upgrade:2','mission:test-2','mission:test-3','mission:test-4'])
 assert.deepEqual(b.notifications.map(n=>n.id),['mission:other'])
 assert.deepEqual((await read(tokA)).notifications,a.notifications)
 sqlite.close()
})

test('regional boards are shared within a region but independent across regions',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000
 t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 for(const f of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+f,import.meta.url),'utf8'))
 sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration)
 const second='3611010100',tokC='c'.repeat(72)
 for(const [sub,loc] of [['a',region],['b',second]]){
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,now)
  sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run(sub,sub,'male',loc)
 }
 for(const [sub,token] of [['a',tokA],['a',tokC],['b',tokB]])sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,now+600000)
 const env={DB:adapter(sqlite)}
 const request=(path,token,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
 const get=async(code,token)=>(await (await request('/api/game-missions?regionCode='+code,token)).json()).missions
 const a=await get(region,tokA),b=await get(second,tokB)
 assert.equal(a.length,5);assert.equal(b.length,5)
 assert.deepEqual(a,await get(region,tokC));assert.notDeepEqual(a.map(m=>m.title),b.map(m=>m.title))
 assert.ok(a.every(m=>m.regionCode===region)&&b.every(m=>m.regionCode===second))
 assert.equal((await request('/api/game-missions?regionCode=9999999999')).status,400)
 const body={missionId:a[0].id,requestId:crypto.randomUUID()}
 assert.equal((await request('/api/game-missions/accept',tokB,body)).status,409)
 assert.equal((await request('/api/game-missions/accept',tokA,body)).status,200)
 assert.equal((await get(region,tokC)).some(m=>m.id===a[0].id),false)
 assert.deepEqual(await get(second,tokB),b)
 assert.equal(sqlite.prepare('SELECT region_code FROM game_mission_claims WHERE mission_id=?').get(a[0].id).region_code,region)
 assert.equal((await request('/api/game-missions/accept',tokB,{missionId:b[0].id,requestId:crypto.randomUUID()})).status,200)
 sqlite.close()
})

test('bank staff explains assigned work and completion retains the same NPC identity',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000
 t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 for(const name of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0017_game_local_locations.sql','0020_game_npcs.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
 sqlite.exec(deviceLocationMigration);sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration);sqlite.exec(handoffMigration);sqlite.exec(propertyWorkMigration)
 try{
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run('a','a@example.invalid','a',now)
  sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run('a','테스트','male',region)
  sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(tokA),'a',now+86400000)
  const env={DB:adapter(sqlite)}
  const req=(path,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+tokA,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
  assert.equal((await req('/api/game-location',{targetId:'bank',action:'visit'})).status,200)
  assert.equal((await req('/api/game-bank-work',{action:'enter'})).status,200)
  const work=(await (await req('/api/game-bank-missions')).json()).missions
  assert.equal(work.length,6);assert.ok(work.every(m=>m.npc?.npcId&&m.npc.regionCode===region&&m.intro));assert.equal(new Set(work.map(m=>m.npc.npcId)).size,6);assert.deepEqual(work.map(m=>m.npc.slot),[0,1,2,3,4,5])
  const chosen=work[0],body={missionId:chosen.id,requestId:crypto.randomUUID()}
  const res=await req('/api/game-missions/accept',body);assert.equal(res.status,200)
  const {mission}=await res.json();assert.equal(mission.npcId,chosen.npc.npcId);assert.equal(mission.npcName,chosen.npc.name);assert.equal(mission.rewardAmount,chosen.rewardAmount)
  assert.deepEqual((await (await req('/api/game-missions/accept',body)).json()).mission,mission)
  const firstEnd=mission.endsAtMs;now=mission.startedAtMs+60000
  assert.equal((await req('/api/game-bank-work',{action:'leave'})).status,200)
  const paused=(await (await req('/api/game-state')).json()).state.activeMissions[0]
  assert.equal(paused.pausedAtMs,now);assert.equal(paused.pausedTotalMs,0)
  assert.equal((await req('/api/game-location',{targetId:'administration',action:'visit'})).status,200)
  assert.equal((await req('/api/game-bank-work',{action:'enter'})).status,409)
  now=firstEnd+3600000
  const still=(await (await req('/api/game-state')).json()).state
  assert.equal(still.activeMissions[0].pausedAtMs,paused.pausedAtMs);assert.equal(still.completedCount,0);assert.equal(still.notifications.length,0)
  assert.equal((await req('/api/game-location',{targetId:'bank',action:'visit'})).status,200)
  assert.equal((await req('/api/game-bank-work',{action:'enter'})).status,200)
  const resumed=(await (await req('/api/game-state')).json()).state.activeMissions[0]
  assert.equal(resumed.pausedAtMs,null);assert.equal(resumed.endsAtMs-now,mission.durationMs-60000)
  now=resumed.endsAtMs
  const state=(await (await req('/api/game-state')).json()).state
  assert.equal(state.lastCompleted.npcId,chosen.npc.npcId);assert.equal(state.notifications[0].npcName,chosen.npc.name)
 }finally{sqlite.close()}
})

test('one bank duty blocks other concurrent work, pausing and resuming existing general missions',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000;t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 for(const name of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0017_game_local_locations.sql','0020_game_npcs.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
 sqlite.exec(deviceLocationMigration);sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration);sqlite.exec(handoffMigration);sqlite.exec(propertyWorkMigration)
 try{
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run('a','a@example.invalid','a',now)
  sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run('a','테스트','male',region)
  sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(tokA),'a',now+48*3600000)
  for(const target of [2,3])sqlite.prepare('INSERT INTO game_capacity_upgrades VALUES (?,?,?,?)').run('a',target,now-7200000,1800000)
  const env={DB:adapter(sqlite)},req=(path,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+tokA,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
  const read=async()=> (await (await req('/api/game-state')).json()).state
  const general=(await (await req(regionalBoard)).json()).missions
  const accept=m=>req('/api/game-missions/accept',{missionId:m.id,requestId:crypto.randomUUID()})
  assert.equal((await accept(general[0])).status,200)
  now+=1000
  await req('/api/game-location',{targetId:'bank',action:'visit'});await req('/api/game-bank-work',{action:'enter'})
  const work=(await (await req('/api/game-bank-missions')).json()).missions
  const accepted=await accept(work[0]);assert.equal(accepted.status,200);const bank=(await accepted.json()).mission
  const held=(await read()).activeMissions.find(m=>m.id===general[0].id);assert.equal(held.pausedAtMs,now)
  const denied=await accept(work[1]);assert.equal(denied.status,409);assert.equal((await denied.json()).code,'BANK_WORK_ACTIVE')
  const generalDuringWork=await accept(general[1]);assert.equal(generalDuringWork.status,200);assert.equal((await generalDuringWork.json()).mission.pausedAtMs,now)
  now+=1000;await req('/api/game-bank-work',{action:'leave'})
  const outside=(await read()).activeMissions;assert.equal(outside.find(m=>m.id===bank.id).pausedAtMs,now);assert.equal(outside.find(m=>m.id===general[0].id).pausedAtMs,null)
  now+=1000;await req('/api/game-bank-work',{action:'enter'})
  const resumed=(await read()).activeMissions;assert.equal(resumed.find(m=>m.id===bank.id).pausedAtMs,null);assert.equal(resumed.find(m=>m.id===general[0].id).pausedAtMs,now)
  const end=resumed.find(m=>m.id===bank.id).endsAtMs;now=end+1000
  const after=await read();assert.equal(after.activeMissions.find(m=>m.id===general[0].id)?.pausedAtMs,null);assert.equal(after.lastCompleted.id,bank.id)
 }finally{sqlite.close()}
})

test('a full general mission quota does not block facility duties and facility work does not consume general slots',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000;t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 for(const name of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0017_game_local_locations.sql','0020_game_npcs.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
 sqlite.exec(deviceLocationMigration);sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration);sqlite.exec(handoffMigration);sqlite.exec(propertyWorkMigration)
 try{
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run('a','a@example.invalid','a',now)
  sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run('a','테스트','male',region)
  sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(tokA),'a',now+48*3600000)
  const env={DB:adapter(sqlite)},req=(path,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+tokA,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
  const read=async()=> (await (await req('/api/game-state')).json()).state
  const general=(await (await req(regionalBoard)).json()).missions
  const accept=m=>req('/api/game-missions/accept',{missionId:m.id,requestId:crypto.randomUUID()})
  assert.equal((await accept(general[0])).status,200)
  now+=1000
  await req('/api/game-location',{targetId:'bank',action:'visit'});await req('/api/game-bank-work',{action:'enter'})
  const work=(await (await req('/api/game-bank-missions')).json()).missions
  const accepted=await accept(work[0]);assert.equal(accepted.status,200);const bank=(await accepted.json()).mission
  const held=(await read()).activeMissions.find(m=>m.id===general[0].id);assert.equal(held.pausedAtMs,now)
  const denied=await accept(work[1]);assert.equal(denied.status,409);assert.equal((await denied.json()).code,'BANK_WORK_ACTIVE')
  const generalDuringWork=await accept(general[1]);assert.equal(generalDuringWork.status,409);assert.equal((await generalDuringWork.json()).code,'ACTIVE_MISSION');assert.equal((await read()).missionLimit,1)
  now+=1000;await req('/api/game-bank-work',{action:'leave'})
  const outside=(await read()).activeMissions;assert.equal(outside.find(m=>m.id===bank.id).pausedAtMs,now);assert.equal(outside.find(m=>m.id===general[0].id).pausedAtMs,null)
  now+=1000;await req('/api/game-bank-work',{action:'enter'})
  const resumed=(await read()).activeMissions;assert.equal(resumed.find(m=>m.id===bank.id).pausedAtMs,null);assert.equal(resumed.find(m=>m.id===general[0].id).pausedAtMs,now)
  const end=resumed.find(m=>m.id===bank.id).endsAtMs;now=end+1000
  const after=await read();assert.equal(after.activeMissions.find(m=>m.id===general[0].id)?.pausedAtMs,null);assert.equal(after.lastCompleted.id,bank.id)
 }finally{sqlite.close()}
})

test('administration duties use fixed staff and pause on exit; a paused bank job does not prevent a single admin duty',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000;t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration);sqlite.exec(characterMigration);sqlite.exec(regionMigration);sqlite.exec(boardMigration);sqlite.exec(dutyMigration);sqlite.exec(pauseMigration);sqlite.exec(exclusiveMigration);sqlite.exec(adminWorkMigration)
 for(const name of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0017_game_local_locations.sql','0020_game_npcs.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
 sqlite.exec(deviceLocationMigration);sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration);sqlite.exec(handoffMigration);sqlite.exec(propertyWorkMigration)
 try{
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run('a','a@example.invalid','a',now)
  sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run('a','테스트','male',region)
  sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(tokA),'a',now+48*3600000)
  const env={DB:adapter(sqlite)},req=(path,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+tokA,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
  const read=async()=> (await (await req('/api/game-state')).json()).state
  const accept=m=>req('/api/game-missions/accept',{missionId:m.id,requestId:crypto.randomUUID()})
  await req('/api/game-location',{targetId:'bank',action:'visit'});await req('/api/game-bank-work',{action:'enter'})
  const bankOffer=(await (await req('/api/game-bank-missions')).json()).missions[0]
  const first=await accept(bankOffer);assert.equal(first.status,200);const bank=(await first.json()).mission
  now+=1000;await req('/api/game-location',{targetId:'administration',action:'visit'})
  assert.equal((await read()).activeMissions.find(m=>m.id===bank.id).pausedAtMs,now)
  const offers=(await (await req('/api/game-admin-missions')).json()).missions
  assert.equal(offers.length,4);assert.deepEqual(offers.map(m=>m.npc.slot),[0,1,2,3]);assert.equal(new Set(offers.map(m=>m.npc.npcId)).size,4)
  assert.equal((await accept(offers[0])).status,409)
  assert.equal((await req('/api/game-admin-work',{action:'enter'})).status,200)
  const result=await accept(offers[1]);assert.equal(result.status,200);const admin=(await result.json()).mission
  assert.equal(admin.npcId,offers[1].npc.npcId)
  assert.equal((await accept(offers[0])).status,409)
  now+=1000;await req('/api/game-admin-work',{action:'leave'})
  const paused=(await read()).activeMissions.find(m=>m.id===admin.id);assert.equal(paused.pausedAtMs,now)
  now+=5000;await req('/api/game-location',{targetId:'bank',action:'visit'});await req('/api/game-bank-work',{action:'enter'})
  const active=(await read()).activeMissions;assert.equal(active.find(m=>m.id===bank.id).pausedAtMs,null);assert.equal(active.find(m=>m.id===admin.id).pausedAtMs,paused.pausedAtMs)
  now+=1000;await req('/api/game-location',{targetId:'administration',action:'visit'});await req('/api/game-admin-work',{action:'enter'})
  const resumed=(await read()).activeMissions.find(m=>m.id===admin.id);assert.equal(resumed.endsAtMs-now,admin.durationMs-1000)
  now=resumed.endsAtMs
  const finished=await read();assert.equal(finished.lastCompleted.id,admin.id);assert.equal(finished.lastCompleted.npcId,admin.npcId);assert.ok(finished.activeMissions.find(m=>m.id===bank.id)?.pausedAtMs!=null)
 }finally{sqlite.close()}
})

test('shared boards exclude bank and administration work without removing dedicated facility offers',()=>{
 const excluded=new Set([BANK_FIELD_ID,...gameFields.filter(f=>f.categoryId==='administration'||f.categoryId==='property').map(f=>f.id)])
 for(let i=0;i<60;i++)for(const code of ['',region,'3611010100']){
  const now=123*BOARD_INTERVAL_MS+i*BOARD_INTERVAL_MS
  const board=availableMissions(now,[],code)
  assert.equal(board.length,code?REGIONAL_BOARD_SIZE:BOARD_SIZE)
  assert.ok(board.every(m=>!excluded.has(m.fieldId)))
 }
 const now=123*BOARD_INTERVAL_MS
 assert.equal(availableMissions(now,[],region,'bank').length,6)
 assert.equal(availableMissions(now,[],region,'administration').length,4)
 assert.ok(availableMissions(now,[],region,'administration').every(m=>excluded.has(m.fieldId)))
})

test('three devices under one account run bank, administration and general work independently',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000;t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:')
 for(const sql of [auth,migration,characterMigration,regionMigration,boardMigration,dutyMigration,pauseMigration,exclusiveMigration,adminWorkMigration])sqlite.exec(sql)
 for(const name of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0017_game_local_locations.sql','0020_game_npcs.sql','0027_game_property_location.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
 sqlite.exec(deviceLocationMigration);sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration);sqlite.exec(handoffMigration);sqlite.exec(propertyWorkMigration)
 try{
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run('a','a@example.invalid','a',now)
  sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run('a','테스트','male',region)
  for(const token of [tokA,tokB,'c'.repeat(72)])sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),'a',now+86400000)
  for(const target of [2,3])sqlite.prepare('INSERT INTO game_capacity_upgrades VALUES (?,?,?,?)').run('a',target,now-7200000,1800000)
  for(const target of [2,3])sqlite.prepare('INSERT INTO game_device_upgrades VALUES (?,?,?,?)').run('a',target,now-(target-1)*86400000,(target-1)*86400000)
  const devices=Array.from({length:4},()=>crypto.randomUUID()),tokens=[tokA,tokB,'c'.repeat(72),tokA],env={DB:adapter(sqlite)}
  const req=(n,path,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+tokens[n],'X-MYON-Device':devices[n],...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
  const get=async(n,path)=>{const response=await req(n,path);assert.equal(response.status,200);return response.json()}
  const accept=async(n,m)=>{const response=await req(n,'/api/game-missions/accept',{missionId:m.id,requestId:crypto.randomUUID()});assert.equal(response.status,200);return (await response.json()).mission}
  const visit=async(n,targetId)=>assert.equal((await req(n,'/api/game-location',{targetId,action:'visit'})).status,200)
  await visit(0,'bank');assert.equal((await req(0,'/api/game-bank-work',{action:'enter'})).status,200)
  const bank=await accept(0,(await get(0,'/api/game-bank-missions')).missions[0])
  await visit(1,'administration');assert.equal((await req(1,'/api/game-admin-work',{action:'enter'})).status,200)
  const admin=await accept(1,(await get(1,'/api/game-admin-missions')).missions[0])
  await visit(2,'property')
  const general=await accept(2,(await get(2,regionalBoard)).missions[0])
  const state=(await get(0,'/api/game-state')).state
  assert.equal(state.activeMissions.length,3)
  for(const [task,n] of [[bank,0],[admin,1],[general,2]]){const work=state.activeMissions.find(x=>x.id===task.id);assert.equal(work.deviceId,devices[n]);assert.equal(work.pausedAtMs??null,null)}
  assert.deepEqual((await get(1,'/api/game-state')).state,state)
  assert.equal((await get(0,'/api/game-location')).location.placeId,'bank')
  assert.equal((await get(1,'/api/game-location')).location.placeId,'administration')
  assert.equal((await get(2,'/api/game-location')).location.placeId,'property')
  assert.equal((await req(1,'/api/game-bank-missions')).status,409)
  const extra1=await accept(3,(await get(3,regionalBoard)).missions[0])
  const extra2=await accept(2,(await get(2,regionalBoard)).missions[0])
  assert.equal((await get(2,'/api/game-state')).state.activeMissions.filter(m=>!['a','b','p'].some(prefix=>m.id.startsWith(prefix+m.regionCode+':'))).length,3)
  const extra=(await get(3,regionalBoard)).missions[0]
  const blocked=await req(3,'/api/game-missions/accept',{missionId:extra.id,requestId:crypto.randomUUID()})
  assert.equal(blocked.status,409);assert.equal((await blocked.json()).code,'ACTIVE_MISSION')
  // A fourth device can view the same bank job without using another mission slot.
  await visit(3,'bank');assert.equal((await req(3,'/api/game-bank-work',{action:'enter'})).status,200)
  now+=1000;await visit(0,'home')
  const handed=(await get(3,'/api/game-state')).state.activeMissions.find(m=>m.id===bank.id)
  assert.equal(handed.deviceId,devices[3]);assert.equal(handed.pausedAtMs??null,null);assert.equal(handed.endsAtMs,bank.endsAtMs)
  // The last viewer leaves: pause the bank only.
  now+=1000;await visit(3,'home')
  const outside=(await get(1,'/api/game-state')).state
  assert.equal(outside.activeMissions.find(m=>m.id===bank.id).pausedAtMs,now)
  assert.equal(outside.activeMissions.find(m=>m.id===admin.id).pausedAtMs??null,null)
  assert.equal(outside.activeMissions.find(m=>m.id===general.id).pausedAtMs??null,null)
  now+=5000;await visit(0,'bank');assert.equal((await req(0,'/api/game-bank-work',{action:'enter'})).status,200)
  const resumed=(await get(2,'/api/game-state')).state.activeMissions.find(m=>m.id===bank.id)
  assert.equal(resumed.pausedAtMs,null);assert.equal(resumed.endsAtMs,bank.endsAtMs+5000)
  now=Math.max(resumed.endsAtMs,admin.endsAtMs,general.endsAtMs)
  const final=(await get(0,'/api/game-state')).state;assert.ok(final.completedCount>=3);assert.ok(!final.activeMissions.some(m=>[bank.id,admin.id,general.id].includes(m.id)))
 }finally{sqlite.close()}
})

test('device migration keeps previously accepted work, location and remaining time',async(t)=>{
 let now=123*BOARD_INTERVAL_MS+1000;t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:')
 for(const sql of [auth,migration,characterMigration,regionMigration,boardMigration,dutyMigration,pauseMigration,exclusiveMigration,adminWorkMigration])sqlite.exec(sql)
 for(const name of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0017_game_local_locations.sql','0020_game_npcs.sql','0027_game_property_location.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
 try{
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run('a','a@example.invalid','a',now)
  sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run('a','테스트','male',region)
  sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(tokA),'a',now+86400000)
  sqlite.prepare("INSERT INTO game_local_locations(google_sub,region_code,place_id,version) VALUES (?,?,'bank',3)").run('a',region)
  sqlite.prepare('INSERT INTO game_bank_work_presence VALUES (?,?,?,?)').run('a',region,1,now)
  const mission=availableMissions(now,[],region,'bank')[0]
  sqlite.prepare('INSERT INTO game_mission_claims(mission_id,epoch,google_sub,request_id,field_id,title,duration_ms,started_at,reward_amount,region_code) VALUES (?,?,?,?,?,?,?,?,?,?)').run(mission.id,123,'a',crypto.randomUUID(),mission.fieldId,mission.title,mission.durationMs,now,mission.rewardAmount,region)
  const old=sqlite.prepare('SELECT * FROM game_mission_claims').get()
  sqlite.exec(deviceLocationMigration);sqlite.exec(deviceWorkMigration);sqlite.exec(deviceUpgradeMigration);sqlite.exec(handoffMigration);sqlite.exec(propertyWorkMigration)
  assert.deepEqual({...sqlite.prepare('SELECT * FROM game_mission_claims').get(),device_id:undefined},{...old,device_id:undefined})
  assert.equal(sqlite.prepare("SELECT device_id FROM game_local_locations WHERE google_sub='a'").get().device_id,'legacy')
  const env={DB:adapter(sqlite)},device=crypto.randomUUID()
  const req=(path,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+tokA,'X-MYON-Device':device,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
  now+=1000
  const loc=await req('/api/game-location');assert.equal(loc.status,200);assert.equal((await loc.json()).location.placeId,'bank')
  const state=(await (await req('/api/game-state')).json()).state
  const active=state.activeMissions[0]
  assert.equal(active.id,mission.id);assert.equal(active.deviceId,device);assert.equal(active.endsAtMs,old.started_at+old.duration_ms);assert.equal(active.rewardAmount,old.reward_amount)
  assert.equal((await req('/api/game-bank-work',{action:'leave'})).status,200)
  assert.equal((await (await req('/api/game-state')).json()).state.activeMissions[0].pausedAtMs,now)
 }finally{sqlite.close()}
})

test('working-device capacity is separate from mission quota; tiers take 24, 48 and 72 hours',async(t)=>{
 let now=1900000000000;t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:')
 for(const sql of [auth,migration,characterMigration,regionMigration,boardMigration,dutyMigration,pauseMigration,exclusiveMigration,adminWorkMigration])sqlite.exec(sql)
 for(const name of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0017_game_local_locations.sql','0020_game_npcs.sql','0027_game_property_location.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
 for(const sql of [deviceLocationMigration,deviceWorkMigration,handoffMigration,deviceUpgradeMigration,propertyWorkMigration])sqlite.exec(sql)
 try{
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run('a','a@example.invalid','a',now)
  sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run('a','테스트','male',region)
  sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(tokA),'a',now+30*86400000)
  for(const target of [2,3,4,5])sqlite.prepare('INSERT INTO game_capacity_upgrades VALUES (?,?,?,?)').run('a',target,now-7200000,1800000)
  const env={DB:adapter(sqlite)},ids=Array.from({length:5},()=>crypto.randomUUID())
  const req=(n,path,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+tokA,'X-MYON-Device':ids[n],...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
  const read=async n=>(await (await req(n,'/api/game-state')).json()).state
  const start=(n,targetLimit)=>req(n,'/api/game-device-upgrades/start',{targetLimit})
  const accept=async(n,path=regionalBoard)=>{const offer=(await (await req(n,path)).json()).missions[0];return req(n,'/api/game-missions/accept',{missionId:offer.id,requestId:crypto.randomUUID()})}
  const enter=async(n,place,facility)=>{assert.equal((await req(n,'/api/game-location',{targetId:place,action:'visit'})).status,200);assert.equal((await req(n,'/api/game-'+facility+'-work',{action:'enter'})).status,200)}
  assert.equal((await read(0)).deviceLimit,1);assert.equal((await read(4)).missionLimit,5)
  await enter(0,'bank','bank');assert.equal((await accept(0,'/api/game-bank-missions')).status,200)
  assert.equal((await accept(1)).status,200) // general board works from another device even at the first tier
  assert.equal((await accept(2)).status,200)
  await enter(1,'administration','admin');const blocked=await accept(1,'/api/game-admin-missions');assert.equal(blocked.status,409);assert.equal((await blocked.json()).code,'DEVICE_LIMIT')
  assert.equal((await start(1,3)).status,409);assert.equal((await start(1,5)).status,400)
  const pair=await Promise.all([start(0,2),start(1,2)])
  assert.deepEqual(pair.map(res=>res.status),[200,200])
  const upgrade=(await pair[0].json()).upgrade
  assert.deepEqual((await pair[1].json()).upgrade,upgrade)
  assert.equal(upgrade.durationMs,86400000)
  now=upgrade.endsAtMs-1;assert.equal((await read(1)).deviceLimit,1)
  now++;assert.equal((await read(1)).deviceLimit,2)
  assert.ok((await read(1)).notifications.some(n=>n.kind==='device-upgrade'&&n.targetLimit===2))
  // Make the previous general jobs complete before testing the next working-device tier.
  sqlite.prepare('UPDATE game_mission_claims SET started_at=? WHERE google_sub=?').run(now-10*86400000,'a')
  await enter(0,'bank','bank');assert.equal((await accept(0,'/api/game-bank-missions')).status,200)
  await enter(1,'administration','admin');assert.equal((await accept(1,'/api/game-admin-missions')).status,200)
  await enter(2,'property','property');const third=await accept(2,'/api/game-property-missions');assert.equal(third.status,409);assert.equal((await third.json()).code,'DEVICE_LIMIT')
  assert.equal((await accept(3)).status,200)
  for(const target of [3,4]){
   const resp=await start(2,target);assert.equal(resp.status,200)
   const {upgrade}=await resp.json();assert.equal(upgrade.durationMs,(target-1)*86400000)
   now=upgrade.endsAtMs;assert.equal((await read(4)).deviceLimit,target)
  }
  assert.equal((await read(4)).nextDeviceUpgrade,null)
  assert.equal((await read(4)).missionLimit,5)
  assert.equal((await start(4,5)).status,400)
 }finally{sqlite.close()}
})

test('property six duties are dedicated, use fixed staff, pause only at last exit, and pay once',async(t)=>{
 let now=1900000000000;t.mock.method(Date,'now',()=>now)
 const sqlite=new DatabaseSync(':memory:')
 for(const sql of [auth,migration,characterMigration,regionMigration,boardMigration,dutyMigration,pauseMigration,exclusiveMigration,adminWorkMigration])sqlite.exec(sql)
 for(const name of ['0010_game_mission_reward_quotes.sql','0006_game_legacy_counts.sql','0007_game_upgrades.sql','0017_game_local_locations.sql','0020_game_npcs.sql','0027_game_property_location.sql','0018_game_bank_accounts.sql','0019_game_bank_reward_payouts.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
 for(const sql of [deviceLocationMigration,deviceWorkMigration,handoffMigration,deviceUpgradeMigration,propertyWorkMigration])sqlite.exec(sql)
 try{
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run('a','a@example.invalid','a',now)
  sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run('a','테스트','male',region)
  sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(tokA),'a',now+86400000)
  sqlite.prepare('INSERT INTO game_bank_accounts(google_sub,balance_m,opened_at_ms) VALUES(?,?,?)').run('a',0,now-1000)
  for(const target of [2,3]){sqlite.prepare('INSERT INTO game_capacity_upgrades VALUES(?,?,?,?)').run('a',target,now-7200000,1800000);sqlite.prepare('INSERT INTO game_device_upgrades VALUES(?,?,?,?)').run('a',target,now-(target-1)*86400000,(target-1)*86400000)}
  const env={DB:adapter(sqlite)},devices=Array.from({length:4},()=>crypto.randomUUID())
  const req=(n,path,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+tokA,'X-MYON-Device':devices[n],...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
  const get=async(n,path)=>{const res=await req(n,path);assert.equal(res.status,200,path);return res.json()}
  const visit=async(n,targetId)=>{const res=await req(n,'/api/game-location',{targetId,action:'visit'});assert.equal(res.status,200);return res.json()}
  const enter=async(n,facility)=>assert.equal((await req(n,'/api/game-'+facility+'-work',{action:'enter'})).status,200)
  const accept=(n,mission)=>req(n,'/api/game-missions/accept',{missionId:mission.id,requestId:crypto.randomUUID()})
  assert.equal((await req(0,'/api/game-property-missions')).status,409)
  const property=await visit(0,'property')
  assert.equal(property.roster.length,6)
  const offers=(await get(0,'/api/game-property-missions')).missions
  assert.deepEqual(offers.map(m=>[m.fieldId,m.title,m.durationMs,m.npc.slot]),PROPERTY_WORK_ROLES.map(r=>[r.duty.fieldId,r.duty.title,r.duty.minutes*60000,r.slot]))
  assert.ok(offers.every(m=>m.id.startsWith('p'+region+':')&&m.npc.regionCode===region&&m.intro))
  assert.ok((await get(0,regionalBoard)).missions.every(m=>!gameFields.some(f=>f.id===m.fieldId&&f.categoryId==='property')))
  assert.equal((await accept(0,offers[0])).status,409)
  await enter(0,'property')
  const response=await accept(0,offers[0]);assert.equal(response.status,200);const {mission}=await response.json()
  assert.equal(mission.npcName,offers[0].npc.name);assert.equal(mission.npcId,offers[0].npc.npcId);assert.equal(mission.rewardAmount,offers[0].rewardAmount)
  assert.equal((await accept(0,offers[1])).status,409)
  await visit(1,'bank');await enter(1,'bank');assert.equal((await accept(1,(await get(1,'/api/game-bank-missions')).missions[0])).status,200)
  await visit(2,'administration');await enter(2,'admin');assert.equal((await accept(2,(await get(2,'/api/game-admin-missions')).missions[0])).status,200)
  assert.equal((await get(0,'/api/game-state')).state.activeMissions.length,3)
  await visit(3,'property');await enter(3,'property')
  now+=1000;await visit(0,'home')
  const handed=(await get(3,'/api/game-state')).state.activeMissions.find(m=>m.id===mission.id)
  assert.equal(handed.deviceId,devices[3]);assert.equal(handed.endsAtMs,mission.endsAtMs);assert.equal(handed.pausedAtMs??null,null)
  now+=1000;await visit(3,'home')
  const outside=(await get(0,'/api/game-state')).state
  assert.equal(outside.activeMissions.find(m=>m.id===mission.id).pausedAtMs,now)
  assert.ok(outside.activeMissions.filter(m=>m.id!==mission.id).every(m=>m.pausedAtMs==null))
  now+=5000;await visit(0,'property');await enter(0,'property')
  const resumed=(await get(0,'/api/game-state')).state.activeMissions.find(m=>m.id===mission.id)
  assert.equal(resumed.pausedAtMs,null);assert.equal(resumed.endsAtMs,mission.endsAtMs+5000)
  now=resumed.endsAtMs
  const state=(await get(1,'/api/game-state')).state;assert.ok(state.notifications.some(n=>n.npcId===mission.npcId))
  const first=await get(0,'/api/game-bank'),second=await get(1,'/api/game-bank');assert.deepEqual(first,second)
  assert.equal(sqlite.prepare('SELECT amount_m FROM game_bank_reward_payouts WHERE mission_id=?').get(mission.id).amount_m,mission.rewardAmount)
 }finally{sqlite.close()}
})
