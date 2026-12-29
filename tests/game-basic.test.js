import test from 'node:test'
import assert from 'node:assert/strict'
import { gameFields, fieldCategories } from '../src/game-fields.js'
import { createGameState, migrateGameState, fieldOffers, applyGameAction, missionProgress } from '../src/game-basic.js'
import { createGameState as oldState, applyGameAction as oldAction } from '../src/game-freight.js'
test('every category has uniquely identified time-only playable fields',()=>{
 assert.ok(fieldCategories.length>=5)
 assert.equal(new Set(gameFields.map(f=>f.id)).size,gameFields.length)
 for(const f of gameFields){
  const s=createGameState();const offers=fieldOffers(s,f.id)
  assert.ok(offers.length>=2 && offers.length<=3)
  const job=offers[0];assert.ok(job.durationMs>0)
  const started=applyGameAction(s,{type:'accept',fieldId:f.id,missionId:job.id,nowMs:1000})
  assert.equal(started.active.fieldId,f.id)
  assert.equal(started.active.endsAtMs,1000+job.durationMs)
  assert.equal(applyGameAction(started,{nowMs:null}),started)
  assert.equal(applyGameAction(started,{nowMs:started.active.endsAtMs-1}),started)
  const result=applyGameAction(JSON.parse(JSON.stringify(started)),{nowMs:started.active.endsAtMs})
  assert.equal(result.completedCount,1)
  assert.equal(result.fieldCounts[f.id],1)
  assert.equal(result.totalDurationMs,job.durationMs)
  assert.equal(result.active,null)
  assert.equal(applyGameAction(result,{nowMs:999999999}),result)
 }
})
test('old running freight and accumulated records are preserved',()=>{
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
test('no parallel job or duplicate acceptance',()=>{
 const s=createGameState(),job=fieldOffers(s,'taxi')[0]
 const a=applyGameAction(s,{type:'accept',fieldId:'taxi',missionId:job.id,nowMs:1000})
 assert.equal(applyGameAction(a,{type:'accept',fieldId:'freight',missionId:1,nowMs:1001}),a)
 const b=applyGameAction(a,{nowMs:a.active.endsAtMs})
 assert.equal(applyGameAction(b,{type:'accept',fieldId:'taxi',missionId:job.id,nowMs: b.lastCompleted.completedAtMs+1}),b)
})