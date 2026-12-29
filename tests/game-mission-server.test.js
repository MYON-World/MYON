import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFile } from 'node:fs/promises'
import worker from '../worker/src/index.js'
import {availableMissions,npcPickupAt,BOARD_INTERVAL_MS,BOARD_SIZE} from '../worker/src/game-missions.js'
const migration=await readFile(new URL('../worker/migrations/0004_game_missions.sql',import.meta.url),'utf8')
const auth=await readFile(new URL('../worker/migrations/0002_auth.sql',import.meta.url),'utf8')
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
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(auth);sqlite.exec(migration)
 const db=adapter(sqlite),env={DB:db}
 for(const [sub,token] of [['a',tokA],['b',tokB]]){
  sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,Date.now())
  sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,Date.now()+600000)
 }
 const request=(path,token,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
 const publicRes=await request('/api/game-missions'),board=await publicRes.json()
 assert.equal(publicRes.status,200);assert.equal(board.missions.length,BOARD_SIZE)
 const m=board.missions[0];const body={missionId:m.id,requestId:crypto.randomUUID()}
 assert.equal((await request('/api/game-missions/accept',null,body)).status,401)
 const response=await request('/api/game-missions/accept',tokA,body)
 assert.equal(response.status,200);const {mission}=await response.json()
 assert.equal(mission.id,m.id);assert.equal(mission.endsAtMs-mission.startedAtMs,m.durationMs)
 const retry=await request('/api/game-missions/accept',tokA,body)
 assert.deepEqual((await retry.json()).mission,mission)
 const conflict=await request('/api/game-missions/accept',tokB,{...body,requestId:crypto.randomUUID()})
 assert.equal(conflict.status,409)
 const newBoard=await (await request('/api/game-missions')).json()
 assert.ok(!newBoard.missions.some(x=>x.id===m.id));assert.equal(newBoard.missions.length,BOARD_SIZE)
 assert.equal(JSON.stringify(newBoard).includes('google_sub'),false)
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM game_mission_claims').get().count,1)
 const stale=newBoard.missions[1];now=npcPickupAt(1,123)+1
 assert.equal((await request('/api/game-missions/accept',tokB,{missionId:stale.id,requestId:crypto.randomUUID()})).status,409)
 assert.deepEqual((await (await request('/api/game-missions/accept',tokA,body)).json()).mission,mission)
 sqlite.close()
})
