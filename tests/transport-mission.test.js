import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createTransportMission, acceptTransportMission, moveTransport, refreshTransportMission, remainingMissionSeconds, MISSION_WAIT_MS, readOpening } from '../src/transport-mission.js'

test('opening is the exact approved narration and dialogue without a story number', async () => {
  const text = await readFile(new URL('../story/0.md', import.meta.url), 'utf8')
  assert.deepEqual(readOpening(text), {
    narration: '세상의 편의를 위해 수많은 분야의 리온이 개발되었다.',
    speaker: '카이렌 박사',
    dialogue: '이번에 교통리온을 개발했네. 잘 작동하는지 확인해 주게.'
  })
})

test('first mission completes instantly and the repeat appears only after ten seconds', () => {
  const initial = createTransportMission()
  assert.deepEqual(initial, { kind: 'check', phase: 'offered', completed: false })
  assert.equal(moveTransport(initial, 1234), initial)
  const accepted = acceptTransportMission(initial)
  assert.equal(accepted.phase, 'accepted')
  assert.equal(acceptTransportMission(accepted), accepted)
  const waiting = moveTransport(accepted, 1234)
  assert.equal(MISSION_WAIT_MS, 10000)
  assert.deepEqual(waiting, { kind: 'repeat', phase: 'waiting', completed: true, nextAt: 11234 })
  assert.equal(acceptTransportMission(waiting), waiting)
  assert.equal(moveTransport(waiting, 1235), waiting)
  assert.equal(remainingMissionSeconds(waiting, 1234), 10)
  assert.equal(remainingMissionSeconds(waiting, 2234), 9)
  assert.equal(remainingMissionSeconds(waiting, 11233), 1)
  assert.equal(refreshTransportMission(waiting, 11233), waiting)
  const offered = refreshTransportMission(waiting, 11234)
  assert.deepEqual(offered, { kind: 'repeat', phase: 'offered', completed: true })
  assert.equal(remainingMissionSeconds(offered, 11234), 0)
  assert.deepEqual(refreshTransportMission(waiting, 90000), offered)
})

test('every repeat requires a fresh acceptance and full ten-second wait', () => {
  let state = createTransportMission()
  let now = 100000
  for (let i = 0; i < 1000; i++) {
    assert.equal(moveTransport(state, now), state)
    state = acceptTransportMission(state)
    assert.equal(state.phase, 'accepted')
    assert.equal(state.completed, false)
    state = moveTransport(state, now)
    assert.equal(state.phase, 'waiting')
    assert.equal(state.completed, true)
    assert.equal(state.nextAt, now + 10000)
    assert.equal(refreshTransportMission(state, now + 9999), state)
    now += 10000
    state = refreshTransportMission(state, now)
    assert.deepEqual(state, { kind: 'repeat', phase: 'offered', completed: true })
  }
  assert.equal(createTransportMission().kind, 'check')
})

test('app uses the shared mission and new story only, without legacy registration or saves', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const component = await readFile(new URL('../src/components/TransportMission.vue', import.meta.url), 'utf8')
  assert.match(app, /story\/0\.md\?raw/)
  assert.match(app, /<TransportMission :mission="mission" :remaining-seconds="remainingSeconds" @accept="acceptMission" @move="move"/)
  assert.doesNotMatch(app, /StartRegistration|FieldActivities|world-regions|localStorage|loadFlow|saveFlow/)
  assert.match(component, /임무 완료/)
  assert.match(component, /다음 임무 등장까지/)
  assert.match(app, /clearTimeout\(missionTimer\)/)
  assert.match(component, /임무 수락/)
  assert.match(component, />이동</)
  assert.doesNotMatch(component, /setTimeout|setInterval/)
})
