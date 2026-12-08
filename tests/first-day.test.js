import test from 'node:test'
import assert from 'node:assert/strict'
import { composeNpcIdentity } from '../core/npc-name.js'
import { createInitialWorldState, getAvailableMissions, hydrateWorldState, reduceWorldState } from '../core/world-model.js'

const begin = (gender = '여성') => reduceWorldState(createInitialWorldState(), {
  type: 'player/set-identity', name: '서하늘', gender,
})
const decide = (state, choice, seed) =>
  reduceWorldState(state, { type: 'first/decide', choice, seed, nameVersion: 1 })
const missionIds = state => getAvailableMissions(state).map(m => m.id)

test('첫 이름·성별 설정 후에만 첫 만남을 결정할 수 있다', () => {
  assert.throws(() => decide(createInitialWorldState(), 'together', 2), /자기소개/)
  const state = begin()
  assert.deepEqual(missionIds(state), ['development-center-first-task'])
  assert.throws(() => reduceWorldState(state,
    { type:'mission/finish', id:'development-center-first-task' }), /첫 NPC/)
})

test('기억한 동성 첫 NPC는 친구가 되며 동행 임무만 열린다', () => {
  const npc = composeNpcIdentity('npc-000001', 0, 1)
  const state = decide(begin(npc.gender), 'together', 0)
  assert.deepEqual(state.npcs.remembered['npc-000001'], { seed:0, nameVersion:1 })
  assert.equal(state.npcs.hidden['npc-000001'], undefined)
  assert.deepEqual(state.npcs.relations['npc-000001'], {
    bond: 'friend', affinity:0, trust:1,
  })
  assert.deepEqual(missionIds(state), [
    'development-center-first-task', 'development-center-guided-tour',
  ])
  assert.throws(() => decide(state, 'alone', 0), /이미 결정/)
  const progressed = reduceWorldState(state, { type:'first/tour-step', step:1 })
  assert.equal(progressed.npcs.relations['npc-000001'].trust, 2)
  assert.equal(progressed.npcs.relations['npc-000001'].affinity, 0)
})

test('기억한 이성 첫 NPC는 호감 관계 가능성이 열리고, 안내 단계마다 호감도가 상승한다', () => {
  const npc = composeNpcIdentity('npc-000001', 10, 1)
  const gender = npc.gender === '남성' ? '여성' : '남성'
  let state = decide(begin(gender), 'together', 10)
  assert.deepEqual(state.npcs.relations['npc-000001'], {
    bond: 'interest', affinity:1, trust:0,
  })
  assert.throws(() => reduceWorldState(state,
    { type:'mission/finish', id:'development-center-guided-tour' }), /안내가 끝나지/)
  for(let step=1;step<=3;step++) {
    state = reduceWorldState(state, { type:'first/tour-step', step })
  }
  const repeated = reduceWorldState(state, { type:'first/tour-step', step:3 })
  assert.equal(repeated.npcs.relations['npc-000001'].affinity, 4)
  assert.equal(repeated.npcs.relations['npc-000001'].trust, 0)
  assert.deepEqual(repeated.story.flags['first-tour-step'], 3)
  state = reduceWorldState(repeated, { type:'mission/finish', id:'development-center-guided-tour' })
  assert(state.missions.completed.some(m => m.id === 'development-center-guided-tour'))
  assert.deepEqual(state.npcs.remembered['npc-000001'], { seed:10, nameVersion:1 })
  assert.throws(() => reduceWorldState(state, { type:'first/tour-step', step:3 }), /이미 완료/)
})

test('첫 NPC 거절은 비공개로만 시드를 기록하고 혼자 탐색을 연다', () => {
  let state = decide(begin(), 'alone', 550)
  assert.deepEqual(state.npcs.hidden['npc-000001'], { seed:550, nameVersion:1 })
  assert.deepEqual(state.npcs.remembered, {})
  assert.deepEqual(state.npcs.relations, {})
  assert.deepEqual(missionIds(state), [
    'development-center-first-task', 'development-center-self-tour',
  ])
  assert.throws(() => reduceWorldState(state, {
    type: 'mission/finish', id: 'development-center-guided-tour',
  }), /진행 조건/)
  const loaded = hydrateWorldState(structuredClone(state))
  assert.deepEqual(composeNpcIdentity('npc-000001',
    loaded.npcs.hidden['npc-000001'].seed, 1),
    composeNpcIdentity('npc-000001', 550, 1))
  state = reduceWorldState(loaded,
    { type: 'mission/finish', id: 'development-center-self-tour' })
  assert(state.missions.completed.some(m => m.id === 'development-center-self-tour'))
  assert.deepEqual(state.npcs.remembered, {})
})

test('거절은 미래 악역 확정이 아니라 관계 미결 기록만 남긴다', () => {
  const state = decide(begin(), 'alone', 3399)
  assert.equal(state.npcs.hidden['npc-000001'].role, undefined)
  assert.equal(state.npcs.hidden['npc-000001'].villain, undefined)
  assert.equal(state.npcs.hidden['npc-000001'].bond, undefined)
})

test('기존 첫 임무 완료 세이브와 과거 NPC 기록도 유지한다', () => {
  const old = hydrateWorldState({
    player:{name:'하나',gender:'여성'},
    missions:{completed:[{id:'development-center-first-task',completedAt:'2026-12-07T00:00:00Z'}]},
    npcs:{encounters:{'npc-000001':{seed:77,nameVersion:1}}},
  })
  assert.equal(old.story.flags['first-meeting-choice'], undefined)
  assert.equal(old.missions.completed.length, 1)
  const newState = decide(old, 'alone', 55)
  assert.equal(newState.npcs.hidden['npc-000001'].seed, 77)
  assert.equal(newState.missions.completed.length, 1)
  assert(missionIds(newState).includes('development-center-self-tour'))
})
