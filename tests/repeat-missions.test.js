import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { repeatMissions, initialRequests, acceptRequest, advanceRequests, requestProgress, missionWiki } from '../src/repeat-missions.js'
test('catalog preserves 40 original requests and 20 fields', async () => {
  const source = await readFile(new URL('../status/archion.md', import.meta.url), 'utf8')
  const rows = [...source.matchAll(/^\| ([^|\n]+\/[^|\n]+) \| ([^|\n]+) \|$/gm)].map(m => [m[1].trim(), m[2].trim()])
  assert.equal(rows.length, 40)
  assert.deepEqual(repeatMissions.map(m => [m.title, m.request]), rows)
  assert.equal(new Set(repeatMissions.map(m => m.id)).size, 40)
  assert.ok(repeatMissions.every(m => m.level === 0))
  assert.equal(missionWiki.length, 20)
})
test('three random unique slots, including newly added candidates', () => {
  const first = initialRequests(() => 0)
  assert.deepEqual(first.available, repeatMissions.slice(0, 3).map(m => m.id))
  const extra = [...repeatMissions, {id:'extra'}]
  assert.equal(initialRequests(() => .99999, extra).available[0], 'extra')
  assert.equal(new Set(first.available).size, 3)
  assert.equal(initialRequests(() => 0, extra.slice(0, 2)).available.length, 2)
})
test('duration is sampled only on acceptance; progress and refill follow deadline', () => {
  const state = initialRequests(() => 0)
  const id = state.available[1]
  const active = acceptRequest(state, id, 1000, () => 0)
  assert.deepEqual(active.available, state.available)
  assert.equal(active.active.end, 11000)
  assert.equal(acceptRequest(active, state.available[0], 1000), active)
  assert.equal(acceptRequest(state, 'unknown', 1000), state)
  assert.equal(requestProgress(active, 6000), 50)
  assert.equal(advanceRequests(active, 10999), active)
  const next = advanceRequests(active, 11000, () => 0)
  assert.equal(next.active, null)
  assert.equal(next.available.length, 3)
  assert.equal(next.available[0], state.available[0])
  assert.equal(next.available[2], state.available[2])
  assert.ok(!next.available.includes(id))
  assert.equal(new Set(next.available).size, 3)
  assert.equal(advanceRequests(next, 12000), next)
  assert.equal(acceptRequest(state, id, 0, () => .99999).active.end, 60000)
})
test('every catalog mission can be accepted, completed and rotated', () => {
  for (let i = 0; i < repeatMissions.length; i++) {
    const state = initialRequests(() => (i + .1) / repeatMissions.length)
    const id = repeatMissions[i].id
    assert.ok(state.available.includes(id))
    const active = acceptRequest(state, id, 0, () => 0)
    const next = advanceRequests(active, 10000, () => 0)
    assert.equal(next.available.length, 3)
    assert.ok(!next.available.includes(id))
  }
})
test('screen has one compact board and no duration or manual completion controls', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  assert.match(app, /v-for="mission in availableMissions"/)
  assert.match(app, /:value="missionProgress"/)
  assert.match(app, /setInterval\(refreshMissions, 200\)/)
  assert.doesNotMatch(app, /story-progress|storyStage|localStorage|장터 안내 수정|업무 완료|새 업무 요청|남은 시간|소요 시간/)
})
