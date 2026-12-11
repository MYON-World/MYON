import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { initialRequests, acceptRequest, advanceRequests, requestProgress, searchProgress } from '../src/repeat-missions.js'
import { MISSION_SAVE_KEY, loadMissionState, saveMissionState } from '../src/mission-save.js'

function memoryStorage() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}

test('saved board keeps order and active mission deadline after reload', () => {
  const storage = memoryStorage()
  const initial = initialRequests(() => 0)
  assert.equal(loadMissionState(storage), null)
  assert.equal(saveMissionState(initial, storage), true)
  assert.deepEqual(loadMissionState(storage), initial)
  const active = acceptRequest(initial, initial.available[1], 1000, () => 0)
  saveMissionState(active, storage)
  const restored = loadMissionState(storage)
  assert.deepEqual(restored, active)
  assert.equal(requestProgress(restored, 6000), 50)
  const pending = advanceRequests(restored, 16000, () => 0)
  assert.equal(searchProgress(pending, 16000), 50)
  saveMissionState(pending, storage)
  assert.deepEqual(loadMissionState(storage), pending)
  const filled = advanceRequests(loadMissionState(storage), 21000, () => 0)
  assert.deepEqual(filled.available.slice(0, 2), pending.available)
  assert.equal(filled.available.length, 3)
  assert.equal(filled.search, null)
  assert.deepEqual(advanceRequests(restored, 50000, () => 0), filled)
})

test('active mission and previous search are both restored', () => {
  const storage = memoryStorage()
  const initial = initialRequests(() => 0)
  const pending = advanceRequests(acceptRequest(initial, initial.available[1], 0, () => 0), 10000, () => 0)
  const active = acceptRequest(pending, pending.available[0], 10000, () => 0)
  saveMissionState(active, storage)
  assert.deepEqual(loadMissionState(storage), active)
  assert.deepEqual(advanceRequests(loadMissionState(storage), 40000, () => 0), advanceRequests(active, 40000, () => 0))
})

test('invalid, incompatible and unavailable storage is handled without throwing', () => {
  const storage = memoryStorage()
  const initial = initialRequests(() => 0)
  for (const state of [
    { ...initial, available: [initial.available[0], initial.available[0], initial.available[2]] },
    { ...initial, available: ['unknown', ...initial.available.slice(1)] },
    { ...initial, active: { id: initial.available[0], start: 0, end: 1 } },
    { ...initial, search: undefined }
  ]) {
    saveMissionState(state, storage)
    assert.equal(loadMissionState(storage), null)
  }
  storage.setItem(MISSION_SAVE_KEY, '{broken')
  assert.equal(loadMissionState(storage), null)
  storage.setItem(MISSION_SAVE_KEY, JSON.stringify({ version: 2, state: initial }))
  assert.equal(loadMissionState(storage), null)
  const blocked = { getItem() { throw Error('blocked') }, setItem() { throw Error('blocked') } }
  assert.equal(loadMissionState(blocked), null)
  assert.equal(saveMissionState(initial, blocked), false)
})

test('app restores after update checks and writes only on state transitions', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  assert.ok(app.indexOf("if (decision === 'blocked')") < app.indexOf('loadFlow(undefined, missionNow.value)'))
  assert.ok(app.indexOf('appOpened.value = true') < app.indexOf('loadFlow(undefined, missionNow.value)'))
  assert.ok(app.indexOf('function finishRegistration(profile)') < app.indexOf('loadFlow(undefined, missionNow.value)'))
  assert.match(app, /if \(next === requests\.value\) return\s+requests\.value = next\s+saveFlow\(next\)/)
  assert.match(app, /requestAnimationFrame\(/)
  assert.match(app, /cancelAnimationFrame\(/)
  assert.match(app, /addEventListener\('visibilitychange', refreshMissions\)/)
})
