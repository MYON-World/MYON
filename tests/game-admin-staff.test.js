import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {DatabaseSync} from 'node:sqlite'
import {administrationStaff} from '../worker/src/game-admin-staff.js'
import {ADMIN_STAFF_VARIANTS} from '../worker/src/content/administration/0/user-actions/admin-staff.js'
test('administration has four persistent distinct local NPCs with two women and two men',async()=>{
 const sqlite=new DatabaseSync(':memory:')
 sqlite.exec(await readFile(new URL('../worker/migrations/0020_game_npcs.sql',import.meta.url),'utf8'))
 const db={prepare:sql=>({bind:(...args)=>({first:async()=>sqlite.prepare(sql).get(...args),run:async()=>sqlite.prepare(sql).run(...args)})})}
 try{
  const a=await administrationStaff(db,'1234567890')
  assert.equal(a.length,4);assert.equal(new Set(a.map(n=>n.name)).size,4)
  assert.deepEqual(a.map(n=>n.gender),['female','male','female','male'])
  assert.deepEqual(a.map(n=>n.imageKey),ADMIN_STAFF_VARIANTS.map(n=>n.imageKey))
  assert.deepEqual(await administrationStaff(db,'1234567890'),a)
  const b=await administrationStaff(db,'1234567891')
  assert.ok(b.every(n=>!a.some(m=>m.npcId===n.npcId)))
 }finally{sqlite.close()}
})
