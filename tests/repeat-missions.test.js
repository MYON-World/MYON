import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { repeatMissions, initialRequests, acceptRequest, finishRequest, refillRequests, missionWiki } from '../src/repeat-missions.js'

test('40 Lv0 requests match Archion source exactly', async () => {
  const source = await readFile(new URL('../status/archion.md', import.meta.url), 'utf8')
  const rows = [...source.matchAll(/^\| ([^|\n]+\/[^|\n]+) \| ([^|\n]+) \|$/gm)].map(m => [m[1].trim(), m[2].trim()])
  assert.equal(rows.length, 40)
  assert.deepEqual(repeatMissions.map(m => [m.title, m.request]), rows)
  assert.equal(new Set(repeatMissions.map(m => m.id)).size, 40)
  assert.ok(repeatMissions.every(m => m.level === 0))
  assert.equal(missionWiki.length, 20)
  assert.equal(initialRequests().available.length, 40)
})
test('every request can be accepted and finished without time or funds', () => {
  let state = initialRequests()
  for (const mission of repeatMissions) {
    assert.equal(finishRequest(state, mission.id), state)
    const accepted = acceptRequest(state, mission.id)
    assert.equal(accepted.active, mission.id)
    assert.equal(acceptRequest(accepted, mission.id), accepted)
    assert.equal(finishRequest(accepted, 'wrong'), accepted)
    state = finishRequest(accepted, mission.id)
    assert.equal(state.active, null)
    assert.ok(!state.available.includes(mission.id))
    assert.equal(finishRequest(state, mission.id), state)
  }
  assert.deepEqual(state, { available: [], active: null })
  assert.deepEqual(refillRequests(state), initialRequests())
})
test('refill never duplicates the active request', () => {
  const state = acceptRequest(initialRequests(), repeatMissions[0].id)
  const refilled = refillRequests(state)
  assert.equal(refilled.active, state.active)
  assert.equal(refilled.available.length, 39)
  assert.ok(!refilled.available.includes(state.active))
})
test('current screen uses repeat requests, not retired market story', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  assert.match(app, /v-for="mission in availableMissions"/)
  assert.match(app, /@click="finishMission\(activeMission.id\)"/)
  assert.doesNotMatch(app, /story-progress|storyStage|localStorage|장터 안내 수정/)
})
