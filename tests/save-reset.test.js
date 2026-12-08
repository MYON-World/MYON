import test from 'node:test'
import assert from 'node:assert/strict'
import { SAVE_DB_NAME, SAVE_SLOT_KEY, SAVE_SCHEMA_VERSION } from '../core/world-state.js'
import { createInitialWorldState } from '../core/world-model.js'

test('첫 출근 재시작 저장소는 과거의 데이터베이스와 완전히 분리된다', () => {
  assert.notEqual(SAVE_DB_NAME, 'myon-build-season-v1')
  assert.notEqual(SAVE_DB_NAME, 'myon-reon-first-day-v2')
  assert.equal(SAVE_DB_NAME, 'myon-reon-first-day-fresh-v3')
  assert.equal(SAVE_SLOT_KEY, 'current')
  assert.equal(SAVE_SCHEMA_VERSION, 1)
})

test('새 슬롯의 첫 유저 상태에는 이름, 관계, 과거 완료 임무가 없다', () => {
  const state = createInitialWorldState()
  assert.equal(state.player.name, null)
  assert.equal(state.player.gender, null)
  assert.deepEqual(state.missions.completed, [])
  assert.deepEqual(state.npcs.remembered, {})
  assert.deepEqual(state.npcs.hidden, {})
  assert.deepEqual(state.story.flags, {})
  assert.equal(state.location.placeId, 'development-center')
})
