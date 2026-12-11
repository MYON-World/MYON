import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createTransportMission, acceptTransportMission, moveTransport, readOpening } from '../src/transport-mission.js'

test('opening is the exact approved narration and dialogue without a story number', async () => {
  const text = await readFile(new URL('../story/0.md', import.meta.url), 'utf8')
  assert.deepEqual(readOpening(text), {
    narration: '세상의 편의를 위해 수많은 분야의 리온이 개발되었다.',
    speaker: '카이렌 박사',
    dialogue: '이번에 교통리온을 개발했네. 잘 작동하는지 확인해 주게.'
  })
})

test('first mission requires acceptance then instant movement; new repeat is offered immediately', () => {
  const initial = createTransportMission()
  assert.deepEqual(initial, { kind: 'check', phase: 'offered', completed: false })
  assert.equal(moveTransport(initial), initial)
  const accepted = acceptTransportMission(initial)
  assert.equal(accepted.phase, 'accepted')
  assert.equal(acceptTransportMission(accepted), accepted)
  assert.deepEqual(moveTransport(accepted), { kind: 'repeat', phase: 'offered', completed: true })
})

test('every repeat requires a fresh acceptance, with no delay or resource cost', () => {
  let state = moveTransport(acceptTransportMission(createTransportMission()))
  for (let i = 0; i < 1000; i++) {
    assert.equal(moveTransport(state), state)
    state = acceptTransportMission(state)
    assert.deepEqual(state, { kind: 'repeat', phase: 'accepted', completed: false })
    state = moveTransport(state)
    assert.deepEqual(state, { kind: 'repeat', phase: 'offered', completed: true })
  }
  assert.equal(createTransportMission().kind, 'check')
})

test('app uses the shared mission and new story only, without legacy registration or saves', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const component = await readFile(new URL('../src/components/TransportMission.vue', import.meta.url), 'utf8')
  assert.match(app, /story\/0\.md\?raw/)
  assert.match(app, /<TransportMission :mission="mission" @accept="acceptMission" @move="move"/)
  assert.doesNotMatch(app, /StartRegistration|FieldActivities|world-regions|localStorage|loadFlow|saveFlow/)
  assert.match(component, /임무 완료/)
  assert.match(component, /임무 수락/)
  assert.match(component, />이동</)
  assert.doesNotMatch(component, /setTimeout|setInterval/)
})
