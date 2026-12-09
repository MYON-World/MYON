import test from 'node:test'
import assert from 'node:assert/strict'
import { stages, nextStage, loadStage, saveStage, availableWiki, SAVE_KEY } from '../src/story-progress.js'

test('first response and two mission steps progress once and stop', () => {
  assert.equal(stages[0].action, '좋아, 어디로 옮겼는지 알아보자')
  assert.deepEqual([0, 1, 2, 3].map(nextStage), [1, 2, 3, 3])
  assert.equal(stages[3].action, null)
})
test('saved progress resumes; malformed data and unavailable storage are safe', () => {
  const map = new Map()
  const storage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) }
  assert.equal(loadStage(storage), 0)
  assert.equal(saveStage(storage, 2), true)
  assert.equal(loadStage(storage), 2)
  map.set(SAVE_KEY, 'invalid')
  assert.equal(loadStage(storage), 0)
  map.set(SAVE_KEY, '99')
  assert.equal(loadStage(storage), 0)
  assert.equal(loadStage(null), 0)
  assert.equal(saveStage(null, 2), false)
})
test('wiki unlocks on acceptance and updates market only after completion', () => {
  assert.deepEqual(availableWiki(0).map(e => e.id), ['myon', 'rion'])
  assert.deepEqual(availableWiki(1).map(e => e.id), ['myon', 'rion', 'market', 'information'])
  assert.equal(availableWiki(2).find(e => e.id === 'market').text, availableWiki(1).find(e => e.id === 'market').text)
  assert.match(availableWiki(3).find(e => e.id === 'market').text, /바로잡았다/)
})
