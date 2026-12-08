import test from 'node:test'
import assert from 'node:assert/strict'
import { PREFERRED_JOBS, isCharacterComplete, getCharacterAge } from '../core/character-profile.js'
import { createInitialWorldState, hydrateWorldState, reduceWorldState } from '../core/world-model.js'

test('새 유저는 캐릭터 설정을 완료하기 전까지 미생성 상태다', () => {
  const state = createInitialWorldState()
  assert.equal(isCharacterComplete(state.player), false)
  assert.equal(state.player.ageAtCreation, null)
  assert.equal(state.player.ageStartedAt, null)
  assert.equal(state.player.preferredJob, null)
})

test('이름 성별 나이 선호 직업이 한 번에 생성되고 보존된다', () => {
  const initial = createInitialWorldState()
  const next = reduceWorldState(initial, {
    type: 'player/create-character', name: '  김정민  ', gender: '남성', age: 36, preferredJob: '운송·교통',
  })
  assert.equal(initial.player.name, null)
  assert.equal(next.player.name, '김정민')
  assert.equal(next.player.gender, '남성')
  assert.equal(next.player.ageAtCreation, 36)
  assert.equal(next.player.preferredJob, '운송·교통')
  assert.ok(Number.isFinite(Date.parse(next.player.ageStartedAt)))
  assert.equal(isCharacterComplete(next.player), true)
  assert.deepEqual(hydrateWorldState(next), next)
  assert.throws(() => reduceWorldState(next, {
    type: 'player/create-character', name: '다시', gender: '여성', age: 18, preferredJob: '미정',
  }), /이미 생성/)
})

test('입력값 검증과 구버전 신분 보존', () => {
  const initial = createInitialWorldState()
  for (const bad of [
    { name:' ', gender:'여성', age:18, preferredJob:'미정' },
    { name:'하늘', gender:'기타', age:18, preferredJob:'미정' },
    { name:'하늘', gender:'여성', age:0, preferredJob:'미정' },
    { name:'하늘', gender:'여성', age:18.5, preferredJob:'미정' },
    { name:'하늘', gender:'여성', age:18, preferredJob:'없는 직업' },
  ]) {
    assert.throws(() => reduceWorldState(initial, {type:'player/create-character',...bad}))
  }
  assert.equal(PREFERRED_JOBS.length, 6)
  const legacy = hydrateWorldState({player:{name:'하나',gender:'여성'}})
  assert.equal(isCharacterComplete(legacy.player), false)
  const updated = reduceWorldState(legacy, {
    type:'player/create-character',name:'하나',gender:'여성',age:18,preferredJob:'미정',
  })
  assert.equal(isCharacterComplete(updated.player), true)
})

test('현실 시간의 생성 기념일마다 한 살 증가한다', () => {
  const player = {
    name:'하나',gender:'여성',ageAtCreation:36,
    ageStartedAt:'2026-12-08T03:00:00.000Z',preferredJob:'운송·교통',
  }
  assert.equal(getCharacterAge(player,'2026-12-08T03:00:00.000Z'),36)
  assert.equal(getCharacterAge(player,'2027-12-08T02:59:59.999Z'),36)
  assert.equal(getCharacterAge(player,'2027-12-08T03:00:00.000Z'),37)
  assert.equal(getCharacterAge(player,'2029-12-08T03:00:00.000Z'),39)
  assert.equal(getCharacterAge(null),null)
})
