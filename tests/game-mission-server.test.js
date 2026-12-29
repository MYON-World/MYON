import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFile } from 'node:fs/promises'
import worker from '../worker/src/index.js'
import {availableMissions,missionEpoch,BOARD_SIZE} from '../worker/src/game-missions.js'
const migration=await readFile(new URL('../worker/migrations/0004_game_missions.sql',import.meta.url),'utf8')
const auth=await readFile(new URL('../worker/migrations/0002_auth.sql',import.meta.url),'utf8')
const origin='https://myon-world.github.io'
const tokA='a'.repeat(72),tokB='b'.repeat(72)
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('')
function adapter(sqlite){return {prepare(sql){return {bind(...args){const p=sqlite.prepare(sql);return {first:async()=>p.get(...args)||null,all:async()=>({results:p.all(...args)}),run:async()=>({meta:p.run(...args)})}}}}}}
test('board is consistent within a server epoch, changes across epochs and refills accepted slots',()=>{
 const a=availableMissions(123),b=availableMissions(124)
 assert.equal(a.length,BOARD_SIZE);assert.deepEqual(availableMissions(123),a)
 assert.notDeepEqual(a.map(x=>x.fieldId),b.map(x=>x.fieldId))
 const next=availableMissions(123,[a[0].id]);assert.equal(next.length,BOARD_SIZE);assert.ok(!next.some(m=>m.id===a[0].id))
})
test('real worker handler: guests browse, only authenticated users reserve, no double acceptance, identical retry',async()=>{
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
 sqlite.close()
})
