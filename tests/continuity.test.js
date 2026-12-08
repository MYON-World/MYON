import test from 'node:test'
import assert from 'node:assert/strict'
import { getMissionContinuity, isMissionUnlocked } from '../core/continuity.js'
import { createInitialWorldState, getAvailableMissions, hydrateWorldState, reduceWorldState } from '../core/world-model.js'

const futureMission = {
  id: 'development-center-future-task',
  title: '앞으로 작성할 장면의 임무',
  placeId: 'development-center',
  requiresCompleted: ['development-center-first-task'],
  requiresEvents: ['system-anomaly-found'],
  requiresTechnologies: ['prototype-001'],
  requiresFlags: ['anomaly-investigated'],
  connections: {
    missions: ['development-center-first-task', 'mission-000800'],
    npcs: ['npc-000001', 'npc-000002'],
    events: ['system-anomaly-found', 'long-ago-event'],
    technologies: ['prototype-001', 'prototype-002'],
    flags: ['anomaly-investigated', 'another-flag'],
  },
}

test('상시 연결은 과거 임무·기억한 NPC·사건·기술·상태를 참조한다', () => {
  let state = createInitialWorldState()
  assert.deepEqual(getMissionContinuity(state, futureMission), {
    completedMissionIds: [], rememberedNpcIds: [], occurredEventIds: [],
    knownTechnologyIds: [], activeFlagIds: [],
  })
  state = reduceWorldState(state, { type: 'player/set-identity', name: '서윤', gender: '여성' })
  state = reduceWorldState(state, { type: 'first/decide', choice: 'alone', seed: 1242, nameVersion: 1 })
  state = reduceWorldState(state, { type: 'npc/remember', id: 'npc-000001', seed: 1501, nameVersion: 1 })
  state = reduceWorldState(state, { type: 'story/event', id: 'system-anomaly-found' })
  state = reduceWorldState(state, { type: 'world/discover-technology', id: 'prototype-001' })
  state.story.flags['anomaly-investigated'] = true
  const resumed = hydrateWorldState(structuredClone(state))
  assert.deepEqual(getMissionContinuity(resumed, futureMission), {
    completedMissionIds: ['development-center-first-task'],
    rememberedNpcIds: ['npc-000001'],
    occurredEventIds: ['system-anomaly-found'],
    knownTechnologyIds: ['prototype-001'],
    activeFlagIds: ['anomaly-investigated'],
  })
  assert.equal(isMissionUnlocked(resumed, futureMission), true)
  assert.equal(resumed.npcs.remembered['npc-000002'], undefined)
})

test('NPC 기억은 진행 조건이 아니며 선택적으로 연결한다', () => {
  let state = createInitialWorldState()
  state = reduceWorldState(state, { type: 'player/set-identity', name: '서윤', gender: '여성' })
  state = reduceWorldState(state, { type: 'first/decide', choice: 'alone', seed: 1242, nameVersion: 1 })
  state = reduceWorldState(state, { type: 'story/event', id: 'system-anomaly-found' })
  state = reduceWorldState(state, { type: 'world/discover-technology', id: 'prototype-001' })
  state.story.flags['anomaly-investigated'] = true
  assert.equal(isMissionUnlocked(state, futureMission), true)
  assert.deepEqual(getMissionContinuity(state, futureMission).rememberedNpcIds, [])
  assert.deepEqual(state.npcs.remembered, {})
})

test('선행 임무·사건·기술·상태는 모두 충족해야 다음 임무가 열린다', () => {
  const state = createInitialWorldState()
  assert.equal(isMissionUnlocked(state, futureMission), false)
  state.missions.completed.push({ id: 'development-center-first-task' })
  assert.equal(isMissionUnlocked(state, futureMission), false)
  state.story.events.push({ id: 'system-anomaly-found' })
  assert.equal(isMissionUnlocked(state, futureMission), false)
  state.discovery.technologies.push('prototype-001')
  assert.equal(isMissionUnlocked(state, futureMission), false)
  state.story.flags['anomaly-investigated'] = true
  assert.equal(isMissionUnlocked(state, futureMission), true)
  assert.equal(isMissionUnlocked(state, { ...futureMission, placeId: 'somewhere-else' }), false)
})

test('연결 없는 임무도 수행 가능하며 기존 첫 임무는 그대로 유지한다', () => {
  const state = createInitialWorldState()
  const result = getMissionContinuity(state, { id: 'standalone-mission' })
  assert.deepEqual(result, {
    completedMissionIds: [], rememberedNpcIds: [], occurredEventIds: [],
    knownTechnologyIds: [], activeFlagIds: [],
  })
  assert.equal(isMissionUnlocked(state, { placeId: 'development-center' }), true)
  assert.equal(getAvailableMissions(state).length, 1)
  assert.equal(getAvailableMissions(state)[0].id, 'development-center-first-task')
})

test('수천 개 전 임무와도 ID만으로 연결되며 콘텐츠 본문은 저장하지 않는다', () => {
  const state = createInitialWorldState()
  state.missions.completed = Array.from({ length: 1000 }, (_, i) => ({
    id: 'mission-' + String(i + 1).padStart(6, '0'),
  }))
  const mission = {
    connections: {
      missions: ['mission-000001', 'mission-000500', 'mission-001000', 'mission-002000'],
    },
  }
  assert.deepEqual(getMissionContinuity(state, mission).completedMissionIds,
    ['mission-000001', 'mission-000500', 'mission-001000'])
  assert.equal(state.missions.completed.every(item => Object.keys(item).length === 1), true)
})

test('구버전 세이브를 지우지 않고 기술 발견 필드만 보완한다', () => {
  const oldSave = {
    discovery: { places: ['development-center'], regions: ['unknown-region'] },
    npcs: { remembered: { 'npc-000001': { seed: 101, nameVersion: 1 } } },
    story: { events: [{ id: 'a-past-event' }] },
  }
  const upgraded = hydrateWorldState(oldSave)
  assert.deepEqual(upgraded.discovery.technologies, [])
  assert.deepEqual(upgraded.discovery.regions, ['unknown-region'])
  assert.equal(upgraded.npcs.remembered['npc-000001'].seed, 101)
  assert.equal(upgraded.story.events[0].id, 'a-past-event')
  const discovered = reduceWorldState(upgraded, { type: 'world/discover-technology', id: 'prototype-001' })
  const repeated = reduceWorldState(discovered, { type: 'world/discover-technology', id: 'prototype-001' })
  assert.deepEqual(repeated.discovery.technologies, ['prototype-001'])
})

test('잘못된 연결 정보는 허용하지 않는다', () => {
  const state = createInitialWorldState()
  assert.throws(() => getMissionContinuity(state, {
    connections: { npcs: 'npc-000001' },
  }), /연결 규칙/)
  assert.throws(() => isMissionUnlocked(state, {
    placeId: 'development-center', requiresEvents: ['', 'event-a'],
  }), /연결 규칙/)
})
