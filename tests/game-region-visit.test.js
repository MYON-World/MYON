import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {visitGameFacility} from '../worker/src/game-location.js'
test('regional facility menu immediately sets an authenticated visitor location without a local timer',async()=>{
 const sql=new DatabaseSync(':memory:')
 try{
  sql.exec("CREATE TABLE game_characters(google_sub TEXT PRIMARY KEY,name TEXT,gender TEXT,start_region_code TEXT); INSERT INTO game_characters VALUES ('a','a','male','1234567890'),('b','b','female','1234567890')")
  sql.exec(readFileSync(new URL('../worker/migrations/0017_game_local_locations.sql',import.meta.url),'utf8'))
  sql.exec(readFileSync(new URL('../worker/migrations/0020_game_npcs.sql',import.meta.url),'utf8'))
  sql.exec('CREATE TABLE game_mission_claims (mission_id TEXT PRIMARY KEY,google_sub TEXT,region_code TEXT,started_at INTEGER,duration_ms INTEGER)')
  sql.exec(readFileSync(new URL('../worker/migrations/0022_bank_work_pause.sql',import.meta.url),'utf8'))
  sql.exec(readFileSync(new URL('../worker/migrations/0023_bank_exclusive_work.sql',import.meta.url),'utf8'))
  sql.exec(readFileSync(new URL('../worker/migrations/0025_game_admin_work.sql',import.meta.url),'utf8'))
  sql.exec(readFileSync(new URL('../worker/migrations/0007_game_upgrades.sql',import.meta.url),'utf8'))
  sql.exec(readFileSync(new URL('../worker/migrations/0029_game_device_work.sql',import.meta.url),'utf8'))
  sql.exec(readFileSync(new URL('../worker/migrations/0027_game_property_location.sql',import.meta.url),'utf8'))
  sql.exec(readFileSync(new URL('../worker/migrations/0028_game_device_locations.sql',import.meta.url),'utf8'))
  sql.exec(readFileSync(new URL('../worker/migrations/0032_game_property_work.sql',import.meta.url),'utf8'))
  const db={prepare(query){const statement=sql.prepare(query);return{bind(...args){return{async run(){return statement.run(...args)},async first(){return statement.get(...args)}}}}}}
  const json=(body,status=200)=>({body,status})
  const a=await visitGameFacility(db,'a',{targetId:'bank'},json,100)
  assert.equal(a.status,200);assert.equal(a.body.location.placeId,'bank');assert.equal(a.body.location.movement,null);assert.match(a.body.npc.name,/^[가-힣]{3}$/);assert.equal(a.body.npc.regionCode,'1234567890')
  const b=await visitGameFacility(db,'a',{targetId:'administration'},json,101)
  assert.equal(b.body.location.placeId,'administration');assert.equal(b.body.location.regionCode,'1234567890')
  assert.equal(b.body.location.movement,null);assert.equal(b.body.location.version,2)
  const before=sql.prepare("SELECT * FROM game_local_locations WHERE google_sub='a'").get()
  assert.deepEqual(sql.prepare("SELECT * FROM game_local_locations WHERE google_sub='a'").get(),before)
  const property=await visitGameFacility(db,'a',{targetId:'property'},json,102)
  assert.equal(property.status,200);assert.equal(property.body.location.placeId,'property')
  assert.equal(property.body.location.regionCode,'1234567890');assert.equal(property.body.location.movement,null)
  assert.equal(property.body.location.version,3);assert.equal(property.body.npc,undefined)
  assert.equal(property.body.staff.slot,0);assert.equal(property.body.staff.regionCode,'1234567890');assert.equal(property.body.roster.length,6)
  const again=await visitGameFacility(db,'a',{targetId:'property'},json,103)
  assert.deepEqual(again.body.staff,property.body.staff);assert.deepEqual(again.body.roster,property.body.roster)
  assert.equal((await visitGameFacility(db,'a',{targetId:'invalid'},json,103)).status,400)
  assert.equal((await visitGameFacility(db,'missing',{targetId:'bank'},json,103)).status,409)
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM game_local_locations WHERE google_sub='b'").get().n,0)
 }finally{sql.close()}
})
