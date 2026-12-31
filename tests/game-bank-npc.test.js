import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {selectBankStaff} from '../worker/src/game-npc.js'
import {BANK_STAFF_VARIANTS} from '../worker/src/content/economy/0/user-actions/bank-staff.js'
test('regional visits select four saved NPCs without renaming the original staff',async()=>{
 const sql=new DatabaseSync(':memory:')
 try{
  sql.exec(readFileSync(new URL('../worker/migrations/0020_game_npcs.sql',import.meta.url),'utf8'))
  const db={prepare(query){const statement=sql.prepare(query);return{bind(...args){return{async run(){return statement.run(...args)},async first(){return statement.get(...args)}}}}}}
  const region='4111710700'
  sql.prepare("INSERT INTO game_npcs VALUES (?,?, 'bank',0,?,'female','bank-female'),(?,?, 'bank',1,?,'male','bank-male')").run('npc:'+region+':bank:0',region,'오나연','npc:'+region+':bank:1',region,'전우진')
  const values=[.1,.35,.6,.85]
  const roster=[]
  for(let i=0;i<values.length;i++)roster.push(await selectBankStaff(db,region,()=>values[i]))
  assert.deepEqual(roster.map(n=>n.imageKey),BANK_STAFF_VARIANTS.map(n=>n.imageKey))
  assert.deepEqual(roster.map(n=>n.gender),['female','male','female','female'])
  assert.equal(roster[0].name,'오나연');assert.equal(roster[1].name,'전우진')
  assert.equal(new Set(roster.map(n=>n.npcId)).size,4)
  assert.equal(new Set(roster.map(n=>n.name)).size,4)
  for(let i=0;i<4;i++){
   assert.match(roster[i].name,/^[가-힣]{3}$/)
   assert.deepEqual(await selectBankStaff(db,region,()=>values[i]),roster[i])
  }
  const other=await selectBankStaff(db,'4111710800',()=>.1)
  assert.notEqual(other.npcId,roster[0].npcId);assert.equal(other.imageKey,roster[0].imageKey)
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM game_npcs').get().n,8)
 }finally{sql.close()}
})
