import test from 'node:test'
import assert from 'node:assert/strict'
import { createGameState, applyGameAction, missionProgress, createMission } from '../src/game-freight.js'
import { GAME_DB_NAME } from '../src/game-storage.js'
test('게임 저장소는 일정 저장소와 분리된다', () => {
  assert.equal(GAME_DB_NAME,'myon-personal-game')
  assert.notEqual(GAME_DB_NAME,'myon-personal-schedules')
})
test('개인 운송을 수락하고 소요 시간 경과 후 한번만 정산한다', () => {
  const init = createGameState()
  assert.equal(init.offers.length,3)
  assert.equal(createMission(1).distanceM,1000)
  assert.equal(createMission(1).durationMs,120000)
  const active = applyGameAction(init,{type:'accept',missionId:1,nowMs:1000})
  assert.equal(active.active.endsAtMs,121000)
  assert.equal(applyGameAction(active,{type:'accept',missionId:2,nowMs:2000}),active)
  assert.deepEqual(missionProgress(active.active,61000),{percent:50,remainingMs:60000})
  assert.equal(applyGameAction(active,{type:'load',nowMs:null}),active)
  const persisted = JSON.parse(JSON.stringify(active))
  const completed = applyGameAction(persisted,{type:'load',nowMs:125000})
  assert.equal(completed.active,null)
  assert.equal(completed.completedCount,1)
  assert.equal(completed.totalDistanceM,1000)
  assert.equal(completed.totalWeightKg,300)
  assert.equal(completed.offers.length,3)
  assert.equal(applyGameAction(completed,{type:'load',nowMs:200000}),completed)
})
