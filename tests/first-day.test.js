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
    bond: 'friend', moments: ['first-meeting'],
  })
  assert.deepEqual(missionIds(state), [
    'development-center-first-task', 'development-center-guided-tour',
  ])
  assert.throws(() => decide(state, 'alone', 0), /이미 결정/)
  const progressed = reduceWorldState(state, { type:'first/tour-step', step:1 })
  assert.deepEqual(progressed.npcs.relations['npc-000001'].moments,
    ['first-meeting', 'guided-tour-1'])
})

test('기억한 이성 첫 NPC는 관계의 가능성이 열리고 안내 장면들이 기록된다', () => {
  const npc = composeNpcIdentity('npc-000001', 10, 1)
  const gender = npc.gender === '남성' ? '여성' : '남성'
  let state = decide(begin(gender), 'together', 10)
  assert.deepEqual(state.npcs.relations['npc-000001'], {
    bond: 'interest', moments: ['first-meeting'],
  })
  assert.throws(() => reduceWorldState(state,
    { type:'mission/finish', id:'development-center-guided-tour' }), /안내가 끝나지/)
  for(let step=1;step<=3;step++) {
    state = reduceWorldState(state, { type:'first/tour-step', step })
  }
  const repeated = reduceWorldState(state, { type:'first/tour-step', step:3 })
  assert.deepEqual(repeated.npcs.relations['npc-000001'].moments,
    ['first-meeting', 'guided-tour-1', 'guided-tour-2', 'guided-tour-3'])
  assert.equal(repeated.npcs.relations['npc-000001'].affinity, undefined)
  assert.equal(repeated.npcs.relations['npc-000001'].trust, undefined)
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

test('과거 저장의 관계 수치는 사건 기록으로 이관하며 다른 진행 정보는 유지한다', () => {
  const saved = {
    player: { name: '서하늘', gender: '여성' },
    missions: { completed: [{ id: 'development-center-first-task' }] },
    story: { flags: { 'first-meeting-choice': 'together', 'first-tour-step': 2 } },
    npcs: {
      remembered: { 'npc-000001': { seed: 12, nameVersion: 1 } },
      relations: { 'npc-000001': { bond: 'interest', affinity: 3, trust: 0 } },
    },
  }
  const upgraded = hydrateWorldState(saved)
  assert.deepEqual(upgraded.npcs.relations['npc-000001'], {
    bond: 'interest',
    moments: ['first-meeting', 'guided-tour-1', 'guided-tour-2'],
  })
  assert.equal(upgraded.npcs.remembered['npc-000001'].seed, 12)
  assert.equal(upgraded.story.flags['first-tour-step'], 2)
  assert.deepEqual(hydrateWorldState(upgraded), upgraded)
})

test('관계나 연애를 선택하지 않아도 첫 출근과 탐색 임무가 정상적으로 완료된다', () => {
  let state = decide(begin(), 'alone', 444)
  assert.deepEqual(state.npcs.relations, {})
  state = reduceWorldState(state, {
    type: 'mission/finish', id: 'development-center-self-tour',
  })
  assert(state.missions.completed.some(item => item.id === 'development-center-self-tour'))
  assert.deepEqual(state.npcs.remembered, {})
  assert.deepEqual(state.npcs.relations, {})
})

test('기억한 이성 NPC의 관심은 연애 확정이나 임무 통과 조건이 아니다', () => {
  const identity = composeNpcIdentity('npc-000001', 61, 1)
  const opposite = identity.gender === '남성' ? '여성' : '남성'
  let state = decide(begin(opposite), 'together', 61)
  assert.equal(state.npcs.relations['npc-000001'].bond, 'interest')
  assert.equal(state.npcs.relations['npc-000001'].romance, undefined)
  assert.equal(state.npcs.relations['npc-000001'].partner, undefined)
  for (let step = 1; step <= 3; step++) {
    state = reduceWorldState(state, { type: 'first/tour-step', step })
  }
  state = reduceWorldState(state, { type: 'mission/finish', id: 'development-center-guided-tour' })
  assert(state.missions.completed.some(item => item.id === 'development-center-guided-tour'))
})
