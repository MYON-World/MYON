import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {selectBankStaff} from '../worker/src/game-npc.js'
test('bank NPC identity is shared, while a fresh visit selects either saved employee',async()=>{
 const sql=new DatabaseSync(':memory:')
 try{
  sql.exec(readFileSync(new URL('../worker/migrations/0020_game_npcs.sql',import.meta.url),'utf8'))
  const db={prepare(query){const statement=sql.prepare(query);return{bind(...args){return{async run(){return statement.run(...args)},async first(){return statement.get(...args)}}}}}}
  const region='4111710700'
  const f=await selectBankStaff(db,region,()=>.1),m=await selectBankStaff(db,region,()=>.9)
  assert.equal(f.gender,'female');assert.equal(m.gender,'male')
  assert.equal(f.imageKey,'bank-female');assert.equal(m.imageKey,'bank-male')
  assert.match(f.name,/^[가-힣]{3}$/);assert.match(m.name,/^[가-힣]{3}$/)
  assert.notEqual(f.npcId,m.npcId);assert.notEqual(f.name,m.name)
  assert.deepEqual(await selectBankStaff(db,region,()=>.2),f)
  assert.deepEqual(await selectBankStaff(db,region,()=>.8),m)
  const other=await selectBankStaff(db,'4111710800',()=>.3)
  assert.notEqual(other.npcId,f.npcId);assert.equal(other.imageKey,f.imageKey)
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM game_npcs').get().n,4)
 }finally{sql.close()}
})
