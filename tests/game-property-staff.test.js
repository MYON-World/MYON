import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {DatabaseSync} from 'node:sqlite'
import {propertyReceptionStaff,propertyStaff} from '../worker/src/game-property-staff.js'
test('one fixed regional property reception NPC, separate from bank/admin, survives repeated access',async()=>{
 const sql=new DatabaseSync(':memory:')
 try{
  sql.exec(await readFile(new URL('../worker/migrations/0020_game_npcs.sql',import.meta.url),'utf8'))
  const db={prepare:q=>({bind:(...a)=>({first:async()=>sql.prepare(q).get(...a),run:async()=>sql.prepare(q).run(...a)})})}
  const a=await propertyReceptionStaff(db,'1234567890',()=>.2)
  assert.equal(a.facilityId,'property');assert.equal(a.slot,0);assert.equal(a.gender,'female')
  assert.equal(a.imageKey,'property-reception');assert.match(a.name,/^[가-힣]{3}$/)
  assert.deepEqual(await propertyReceptionStaff(db,'1234567890',()=>.9),a)
  const b=await propertyReceptionStaff(db,'1234567891',()=>.9)
  assert.notEqual(a.npcId,b.npcId);assert.equal(b.regionCode,'1234567891')
  const roster=await propertyStaff(db,'1234567890',()=>.2)
  assert.equal(roster.length,6);assert.deepEqual(roster[0],a)
  assert.equal(new Set(roster.map(n=>n.name)).size,6)
  assert.deepEqual(roster.map(n=>n.gender),['female','female','female','male','male','male'])
  assert.deepEqual(await propertyStaff(db,'1234567890',()=>.9),roster)
  const other=await propertyStaff(db,'1234567891',()=>.9)
  assert.deepEqual(other[0],b)
  assert.ok(other.every(n=>!roster.some(m=>m.npcId===n.npcId)))
  assert.equal(sql.prepare("SELECT count(*) AS n FROM game_npcs WHERE facility_id='property'").get().n,12)
 }finally{sql.close()}
})
test('property staff endpoint requires authentication and actual regional arrival; shared dialogue form is used',async()=>{
 const worker=await readFile(new URL('../worker/src/index.js',import.meta.url),'utf8')
 const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 const route=worker.slice(worker.indexOf("if(path==='/api/game-property-staff'"),worker.indexOf("if(path==='/api/game-admin-staff'"))
 assert.match(route,/if\(!session\)return json/)
 assert.match(route,/place_id='property'/)
 assert.match(ui,/props.api\('\/api\/game-property-staff'\)/)
 assert.match(ui,/class="bank-speaker">\{\{propertyReception.name\}\}/)
 assert.match(ui,/@click="finishPropertyDialogue"/)
 for(const file of ['property-reception-hd.webp','property-reception.webp']){
  const data=await readFile(new URL('../public/assets/scenes/'+file,import.meta.url))
  assert.equal(data.toString('ascii',8,12),'WEBP')
 }
})

test('staff consultation uses the shared bank profile and dialogue row for the selected role',async()=>{
 const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 assert.match(ui,/v-if="propertyProfilePerson" class="bank-work-conversation"/)
 assert.match(ui,/:src="propertyProfileUrl"[^>]*class="bank-duty-avatar" width="58" height="58"/)
 assert.match(ui,/propertyProfilePerson.name/)
 assert.match(ui,/propertyNameForRole\(role\)/)
 for(const name of ['reception','housing','commercial','office','industry','land']){
  const data=await readFile(new URL('../public/assets/profiles/property-'+name+'.webp',import.meta.url))
  assert.equal(data.toString('ascii',8,12),'WEBP')
 }
})

test('property visit applies the real reception before opening and does not show a search message',async()=>{
 const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 const visit=ui.slice(ui.indexOf('async function visitRegionFacility'),ui.indexOf('function captureGameView'))
 assert.match(visit,/applyPropertyRoster\(data,regionCode\)[\s\S]*await toggleFacilityMenu\(\)/)
 assert.match(ui,/if\(arrivedFacility.value.id==='property'&&!propertyReception.value&&!propertyReceptionError.value\)\{await loadPropertyReception\(\)/)
 assert.doesNotMatch(ui,/상담사 확인 중…/)
})
