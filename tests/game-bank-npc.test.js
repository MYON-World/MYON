import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {selectBankStaff} from '../worker/src/game-npc.js'
import {BANK_STAFF_VARIANTS} from '../worker/src/content/economy/0/user-actions/bank-staff.js'
test('regional visits select six saved NPCs without renaming the original staff',async()=>{
 const sql=new DatabaseSync(':memory:')
 try{
  sql.exec(readFileSync(new URL('../worker/migrations/0020_game_npcs.sql',import.meta.url),'utf8'))
  const db={prepare(query){const statement=sql.prepare(query);return{bind(...args){return{async run(){return statement.run(...args)},async first(){return statement.get(...args)}}}}}}
  const region='4111710700'
  sql.prepare("INSERT INTO game_npcs VALUES (?,?, 'bank',0,?,'female','bank-female'),(?,?, 'bank',1,?,'male','bank-male')").run('npc:'+region+':bank:0',region,'오나연','npc:'+region+':bank:1',region,'전우진')
  sql.prepare("INSERT INTO game_npcs VALUES (?,?, 'bank',2,?,'female','bank-female-bob'),(?,?, 'bank',3,?,'female','bank-female-pony')").run('npc:'+region+':bank:2',region,'이지민','npc:'+region+':bank:3',region,'송수빈')
  const values=[.08,.25,.41,.58,.75,.91]
  const roster=[]
  for(let i=0;i<values.length;i++)roster.push(await selectBankStaff(db,region,()=>values[i]))
  assert.deepEqual(roster.map(n=>n.imageKey),BANK_STAFF_VARIANTS.map(n=>n.imageKey))
  assert.deepEqual(roster.map(n=>n.gender),['female','male','female','female','male','male'])
  assert.equal(roster[0].name,'오나연');assert.equal(roster[1].name,'전우진');assert.equal(roster[2].name,'이지민');assert.equal(roster[3].name,'송수빈')
  assert.equal(new Set(roster.map(n=>n.npcId)).size,6)
  assert.equal(new Set(roster.map(n=>n.name)).size,6)
  for(let i=0;i<6;i++){
   assert.match(roster[i].name,/^[가-힣]{3}$/)
   assert.deepEqual(await selectBankStaff(db,region,()=>values[i]),roster[i])
  }
  const other=await selectBankStaff(db,'4111710800',()=>.1)
  assert.notEqual(other.npcId,roster[0].npcId);assert.equal(other.imageKey,roster[0].imageKey)
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM game_npcs').get().n,12)
 }finally{sql.close()}
})

test('each bank NPC variant has both desktop and mobile image files',()=>{
 for(const variant of BANK_STAFF_VARIANTS){
  const hd=readFileSync(new URL('../public/assets/scenes/'+variant.desktop,import.meta.url))
  const mobile=readFileSync(new URL('../public/assets/scenes/'+variant.mobile,import.meta.url))
  if(variant.desktop.endsWith('.webp')){assert.equal(hd.toString('ascii',0,4),'RIFF');assert.equal(hd.toString('ascii',8,12),'WEBP')}
  else {assert.match(variant.desktop,/\.png$/);assert.equal(hd.toString('hex',0,8),'89504e470d0a1a0a')}
  assert.equal(mobile.toString('ascii',8,12),'WEBP')
  const profile=readFileSync(new URL('../public/assets/profiles/'+variant.profile,import.meta.url))
  assert.equal(profile.toString('ascii',8,12),'WEBP')
 }
})
