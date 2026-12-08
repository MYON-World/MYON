import test from 'node:test'
import assert from 'node:assert/strict'
import { createInitialWorldState, hydrateWorldState, reduceWorldState } from '../core/world-model.js'

test('신입 유저는 소속 지역을 모른 채 개발센터에서 시작한다', () => {
  const state = createInitialWorldState()
  assert.equal(state.player.role, '신입')
  assert.equal(state.location.placeId, 'development-center')
  assert.equal(state.location.regionId, null)
  assert.deepEqual(state.discovery.places, ['development-center'])
  assert.deepEqual(state.discovery.regions, [])
})

test('기존 세이브를 지우지 않고 초기 필드만 추가한다', () => {
  const state = hydrateWorldState({ legacyBookmark: 'keep', story: { oldChoice: 'preserve' } })
  assert.equal(state.legacyBookmark, 'keep')
  assert.equal(state.story.oldChoice, 'preserve')
  assert.deepEqual(hydrateWorldState(state), state)
})

test('메뉴·계층 선택은 유저 상태로 이어진다', () => {
  let state = createInitialWorldState()
  state = reduceWorldState(state, { type: 'ui/tab', tab: 'control' })
  state = reduceWorldState(state, { type: 'ui/control-path', path: ['reon', 'system'] })
  state = reduceWorldState(state, { type: 'ui/control-detail', id: 'reon-status' })
  assert.deepEqual(state.ui, { tab: 'control', controlPath: ['reon', 'system'], selectedControlId: 'reon-status' })
})

test('발견과 스토리 사건은 중복 기록하지 않는다', () => {
  let state = createInitialWorldState()
  for (let i = 0; i < 2; i++) {
    state = reduceWorldState(state, { type: 'world/discover-region', id: 'region-001' })
    state = reduceWorldState(state, { type: 'story/event', id: 'event-001', data: { choice: 'A' } })
  }
  assert.deepEqual(state.discovery.regions, ['region-001'])
  assert.equal(state.story.events.length, 1)
})

test('임무 당시 내용과 규칙 버전이 변경되지 않는다', () => {
  const state = reduceWorldState(createInitialWorldState(), {
    type: 'mission/accept', id: 'mission-001', title: '첫 업무', ruleRevision: 'old-revision',
    snapshot: { detail: '기존 임무 규칙' },
  })
  state.missions.active[0].snapshot.detail = '기존 임무 규칙'
  const completed = reduceWorldState(state, { type: 'mission/complete', id: 'mission-001' })
  assert.equal(completed.missions.completed[0].ruleRevision, 'old-revision')
  assert.equal(completed.missions.completed[0].snapshot.detail, '기존 임무 규칙')
  assert.equal(completed.missions.active.length, 0)
})

test('미발견 지역으로 순간 이동하거나 임의 데이터 변경할 수 없다', () => {
  const state = createInitialWorldState()
  assert.throws(() => reduceWorldState(state, { type: 'travel/start', destinationId: 'hidden', vehicle: '버스', ruleRevision: 'v1' }))
  assert.throws(() => reduceWorldState(state, { type: 'unknown/action' }))
  assert.equal(state.location.placeId, 'development-center')
})

test('잘못된 기존 세이브는 초기화로 덮어쓰지 않는다', () => {
  assert.throws(() => hydrateWorldState({ discovery: { places: 'broken' } }))
})

test('첫 임무는 개발센터에서만 가능하고 완료 ID만 저장된다', () => {
  const base = createInitialWorldState()
  assert.throws(() => reduceWorldState(base,
    { type: 'mission/finish', id: 'development-center-first-task' }), /유저 정보를 설정/)
  const introduced = reduceWorldState(base,
    { type: 'player/set-identity', name: '하늘', gender: '여성' })
  assert.throws(() => reduceWorldState(introduced,
    { type: 'mission/finish', id: 'development-center-first-task' }), /첫 NPC/)
  const completed = reduceWorldState(introduced,
    { type: 'first/decide', choice: 'alone', seed: 4321, nameVersion: 1 })
  assert.deepEqual(Object.keys(completed.missions.completed[0]).sort(), ['completedAt', 'id'])
  assert.equal(completed.missions.completed[0].id, 'development-center-first-task')
  assert.deepEqual(completed.npcs.remembered, {})
  assert.deepEqual(completed.npcs.encounters, {})
  assert.equal(reduceWorldState(completed, { type: 'mission/finish', id: 'development-center-first-task' })
    .missions.completed.length, 1)
  assert.deepEqual(base.missions.completed, [])
  assert.throws(() => reduceWorldState(base, { type: 'mission/finish', id: 'nonexistent' }))
})

test('초기에는 목적지가 발견되어도 이동 경로가 없어 이동할 수 없다', () => {
  const state = reduceWorldState(createInitialWorldState(),
    { type: 'world/discover-place', id: 'another-facility' })
  assert.throws(() => reduceWorldState(state, {
    type: 'travel/start', destinationId: 'another-facility',
    vehicle: '버스', ruleRevision: 'v1',
  }), /이동 가능한 경로/)
  assert.equal(state.travel.active, null)
})
