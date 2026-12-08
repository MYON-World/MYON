import test from 'node:test'
import assert from 'node:assert/strict'
import { MISSION_CATALOG } from '../data/mission-catalog.js'
import { createInitialWorldState, getAvailableMissions, hydrateWorldState, reduceWorldState } from '../core/world-model.js'

test('초기 임무는 이름·성별 등록 하나이며 센터 둘러보기는 등장하지 않는다', () => {
  const state = createInitialWorldState()
  assert.deepEqual(MISSION_CATALOG.map(mission => mission.id), ['development-center-first-task'])
  assert.deepEqual(getAvailableMissions(state).map(mission => mission.title), ['낯선 첫 출근'])
  assert.equal(MISSION_CATALOG[0].encounterNpcId, undefined)
  assert.equal(MISSION_CATALOG.some(mission => /둘러보기|안내받기/.test(mission.title)), false)
})

test('첫 출근 완료 후 임무 대기, NPC는 자동으로 생성·기억되지 않는다', () => {
  let state = createInitialWorldState()
  assert.throws(() => reduceWorldState(state,
    { type: 'mission/finish', id: 'development-center-first-task' }), /유저 정보를 설정/)
  state = reduceWorldState(state, { type: 'player/set-identity', name: '서하늘', gender: '여성' })
  state = reduceWorldState(state, { type: 'mission/finish', id: 'development-center-first-task' })
  assert.deepEqual(getAvailableMissions(state).map(mission => mission.id), ['development-center-first-task'])
  assert.equal(state.missions.completed.length, 1)
  assert.deepEqual(state.npcs.remembered, {})
  assert.deepEqual(state.npcs.hidden, {})
  assert.deepEqual(state.npcs.relations, {})
  assert.equal(state.story.flags['first-meeting-choice'], undefined)
  assert.throws(() => reduceWorldState(state,
    { type: 'mission/finish', id: 'development-center-self-tour' }), /현재 장소/)
})

test('기존 저장의 유저 및 NPC 정보를 초기화하지 않는다', () => {
  const state = hydrateWorldState({
    player: { name: '하나', gender: '남성' },
    missions: { completed: [{ id: 'development-center-first-task' }] },
    npcs: { remembered: { 'npc-000001': { seed: 101, nameVersion: 1 } } },
  })
  assert.equal(state.player.name, '하나')
  assert.equal(state.missions.completed.length, 1)
  assert.equal(state.npcs.remembered['npc-000001'].seed, 101)
  assert.deepEqual(hydrateWorldState(state), state)
})
