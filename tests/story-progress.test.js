import test from 'node:test'
import assert from 'node:assert/strict'
import { stages, nextStage, availableWiki, linkedMissions, acceptLinked, finishLinked } from '../src/story-progress.js'

test('first response and two mission steps progress once and stop', () => {
  assert.equal(stages[0].action, '좋아, 어디로 옮겼는지 알아보자')
  assert.deepEqual([0, 1, 2, 3].map(nextStage), [1, 2, 3, 3])
  assert.equal(stages[3].action, null)
})
test('linked missions unlock after main mission and complete once', () => {
  const initial = { active: null, done: [] }
  assert.equal(acceptLinked(2, initial, 'sign'), initial)
  assert.equal(acceptLinked(3, initial, 'unknown'), initial)
  const accepted = acceptLinked(3, initial, 'sign')
  assert.equal(accepted.active, 'sign')
  assert.equal(acceptLinked(3, accepted, 'shops'), accepted)
  assert.equal(finishLinked(accepted, 'shops'), accepted)
  const done = finishLinked(accepted, 'sign')
  assert.deepEqual(done, { active: null, done: ['sign'] })
  assert.equal(acceptLinked(3, done, 'sign'), done)
  assert.equal(linkedMissions.length, 3)
})
test('wiki unlocks on acceptance and updates market only after completion', () => {
  assert.deepEqual(availableWiki(0).map(e => e.id), ['myon', 'rion'])
  assert.deepEqual(availableWiki(1).map(e => e.id), ['myon', 'rion', 'market', 'information'])
  assert.equal(availableWiki(2).find(e => e.id === 'market').text, availableWiki(1).find(e => e.id === 'market').text)
  assert.match(availableWiki(3).find(e => e.id === 'market').text, /바로잡았다/)
})
