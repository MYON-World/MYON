import test from 'node:test'
import assert from 'node:assert/strict'
import { createFreightState, acceptFreight, advanceFreight, freightProgress } from '../src/test-freight.js'
test('local freight mission starts once, advances with elapsed time, and completes once', () => {
  let state = createFreightState()
  assert.equal(state.offers.length,3)
  state = acceptFreight(state,1,1000)
  assert.equal(state.active.endMs,31000)
  assert.equal(acceptFreight(state,2,2000),state)
  assert.deepEqual(freightProgress(state.active,16000),{percent:50,remaining:15})
  assert.equal(advanceFreight(state,30999),state)
  state = advanceFreight(state,31000)
  assert.equal(state.completed,1)
  assert.equal(state.active,null)
  assert.equal(state.offers.length,3)
  assert.equal(advanceFreight(state,100000),state)
  assert.equal(acceptFreight(state,999,100000),state)
})
