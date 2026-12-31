import test from 'node:test'
import assert from 'node:assert/strict'
import {gameFields,fieldCategories,getGameField} from '../worker/src/game-fields.js'
import {availableMissions,BOARD_INTERVAL_MS} from '../worker/src/game-missions.js'
test('broad level-zero catalog is data-only, has unique stable fields and realistic positive times',()=>{
 assert.ok(fieldCategories.length>=23)
 assert.ok(gameFields.length>=166)
 assert.ok(gameFields.reduce((sum,f)=>sum+f.missions.length,0)>=337)
 assert.equal(new Set(gameFields.map(f=>f.id)).size,gameFields.length)
 for(const f of gameFields){
  assert.equal(getGameField(f.id),f)
  assert.ok(f.label&&f.categoryId&&f.groupId)
  if(f.id==='industrial-property')assert.deepEqual(f.missions,[{title:'산업·물류 매물 조사',durationMs:240*60000}])
  else assert.ok(f.missions.length>=2)
  for(const mission of f.missions)assert.ok(mission.title&&Number.isSafeInteger(mission.durationMs)&&mission.durationMs>0)
 }
 assert.equal(getGameField('freight').missions[0].durationMs,90*60000)
 assert.equal(getGameField('online').missions[1].durationMs,240*60000)
 const used=new Set()
 for(let i=0;i<750;i++)for(const m of availableMissions(i*BOARD_INTERVAL_MS+150000))used.add(m.fieldId)
 assert.ok(used.size>=gameFields.length*0.85)
})
test('catalog version changes cannot reinterpret old offers or reissue a claimed sequence',()=>{
 const now=123*BOARD_INTERVAL_MS+1000,board=availableMissions(now),a=board[0]
 const oldId=a.id.split(':').slice(0,4).join(':')
 assert.notEqual(oldId,a.id)
 assert.equal(a.fieldId,a.id.split(':')[4])
 const replaced=availableMissions(now,[oldId])
 assert.notEqual(replaced[0].id,a.id)
 assert.notEqual(replaced[0].id.split(':').slice(0,4).join(':'),oldId)
 assert.deepEqual(replaced.slice(1),board.slice(1))
})
