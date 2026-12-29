import test from 'node:test'
import assert from 'node:assert/strict'
import { gameFields,fieldCategories } from '../src/game-fields.js'
import { createGameState,migrateGameState,applyGameAction,missionProgress } from '../src/game-basic.js'
import { createGameState as oldState,applyGameAction as oldAction } from '../src/game-freight.js'
test('every field supports the common server-confirmed time cycle',()=>{
 assert.ok(fieldCategories.length>=5)
 assert.equal(new Set(gameFields.map(f=>f.id)).size,gameFields.length)
 for(const f of gameFields){
  const s=createGameState(),m=f.missions[0],job={id:'server:'+f.id,requestId:'request:'+f.id,fieldId:f.id,...m,startedAtMs:1000,endsAtMs:1000+m.durationMs}
  assert.equal(applyGameAction(s,{type:'accept',fieldId:f.id,missionId:job.id,nowMs:1000}),s)
  assert.equal(applyGameAction(s,{type:'server-confirm',mission:job,nowMs:1000}),s)
  const pending=applyGameAction(s,{type:'server-begin',missionId:job.id,requestId:job.requestId,account:'test@example.invalid',nowMs:1000})
  assert.equal(pending.active,null)
  assert.equal(applyGameAction(pending,{type:'server-begin',missionId:'other',requestId:'other',account:'test@example.invalid',nowMs:1001}),pending)
  const started=applyGameAction(pending,{type:'server-confirm',mission:job,nowMs:1000})
  assert.equal(started.active.fieldId,f.id)
  assert.equal(started.pendingServerMission,null)
  assert.equal(applyGameAction(started,{nowMs:null}),started)
  assert.equal(applyGameAction(started,{nowMs:started.active.endsAtMs-1}),started)
  const result=applyGameAction(JSON.parse(JSON.stringify(started)),{nowMs:started.active.endsAtMs})
  assert.equal(result.completedCount,1);assert.equal(result.fieldCounts[f.id],1)
  assert.equal(result.totalDurationMs,job.durationMs);assert.equal(result.active,null)
  assert.equal(applyGameAction(result,{type:'server-confirm',mission:job,nowMs:999999999}),result)
 }
})
test('existing freight remains intact',()=>{
 const old=oldAction(oldState(),{type:'accept',missionId:1,nowMs:1000})
 const migrated=migrateGameState(old)
 assert.equal(migrated.active.endsAtMs,old.active.endsAtMs)
 assert.equal(migrated.active.id,old.active.id)
 assert.equal(migrated.offers.length,2)
 assert.equal(missionProgress(migrated.active,61000).percent,50)
 const result=applyGameAction(migrated,{nowMs:121000})
 assert.equal(result.completedCount,1);assert.equal(result.totalDistanceM,1000);assert.equal(result.totalWeightKg,300)
 assert.equal(migrateGameState(result),result)
})
test('failed server acceptance does not start a game mission',()=>{
 const s=createGameState()
 const p=applyGameAction(s,{type:'server-begin',missionId:'a',requestId:'x',account:'x',nowMs:1000})
 assert.equal(applyGameAction(p,{type:'server-confirm',mission:{id:'b',requestId:'x'}}),p)
 const r=applyGameAction(p,{type:'server-reject',requestId:'x'})
 assert.equal(r.pendingServerMission,null);assert.equal(r.active,null);assert.equal(r.completedCount,0)
})
