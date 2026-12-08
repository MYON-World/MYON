import test from 'node:test'
import assert from 'node:assert/strict'
import { NPC_NAME_BANKS } from '../data/npc-names.js'
import { composeNpcIdentity } from '../core/npc-name.js'
import { createInitialWorldState, hydrateWorldState, reduceWorldState, getAvailableMissions } from '../core/world-model.js'

test('성 + 이름 앞 + 이름 뒤 조합으로 세 글자 이름을 만든다', () => {
  const bank = NPC_NAME_BANKS[1]
  for (let seed = 0; seed < 1000; seed++) {
    const npc = composeNpcIdentity('npc-000001', seed, 1)
    const name = [...npc.name]
    assert.equal(name.length, 3)
    assert(bank.surnames.includes(name[0]))
    assert(bank.givenFirst.includes(name[1]))
    assert(bank.givenLast.includes(name[2]))
    assert(['여성', '남성'].includes(npc.gender))
  }
})

test('첫 NPC를 기억하지 않아도 일반 기억 목록에는 남지 않고 비공개로 보존된다', () => {
  let state = createInitialWorldState()
  state = reduceWorldState(state, { type: 'player/set-identity', name: '나래', gender: '여성' })
  state = reduceWorldState(state, { type: 'first/decide', choice: 'alone', seed: 1242, nameVersion: 1 })
  assert.deepEqual(state.npcs.remembered, {})
  assert.deepEqual(state.npcs.encounters, {})
  assert.deepEqual(state.npcs.hidden['npc-000001'], { seed: 1242, nameVersion: 1 })
  assert.equal(state.missions.completed.length, 1)
  assert.equal(state.player.name, '나래')
})

test('기억한 인물만 시드·버전으로 재현하고 다시 추첨하지 않는다', () => {
  const seed = 4201
  const original = composeNpcIdentity('npc-000001', seed, 1)
  const state = reduceWorldState(createInitialWorldState(), {
    type: 'npc/remember', id: original.id, seed, nameVersion: 1,
  })
  const loaded = hydrateWorldState(structuredClone(state))
  const record = loaded.npcs.remembered[original.id]
  assert.deepEqual(record, { seed, nameVersion: 1 })
  assert.deepEqual(composeNpcIdentity(original.id, record.seed, record.nameVersion), original)
  const afterDuplicate = reduceWorldState(loaded, {
    type: 'npc/remember', id: original.id, seed: 11, nameVersion: 1,
  })
  assert.deepEqual(afterDuplicate.npcs.remembered[original.id], record)
})

test('동명이인도 서로 다른 NPC 식별자를 사용한다', () => {
  const first = composeNpcIdentity('npc-000001', 12, 1)
  const second = composeNpcIdentity('npc-000002', 12, 1)
  assert.equal(first.name, second.name)
  assert.notEqual(first.id, second.id)
})

test('유저 이름과 성별은 한 번 설정하면 수정되지 않는다', () => {
  const state = reduceWorldState(createInitialWorldState(), {
    type: 'player/set-identity', name: '  이나래  ', gender: '여성',
  })
  assert.equal(state.player.name, '이나래')
  assert.equal(state.player.gender, '여성')
  assert.throws(() => reduceWorldState(state, {
    type: 'player/set-identity', name: '김하늘', gender: '남성',
  }), /이미 설정/)
})

test('과거 저장한 NPC도 유저가 기억할 때까지 자동으로 정식 등록하지 않는다', () => {
  const oldState = hydrateWorldState({
    npcs: { encounters: { 'npc-000001': { seed: 320, nameVersion: 1 } } },
  })
  assert.deepEqual(oldState.npcs.remembered, {})
  const recalled = reduceWorldState(oldState, {
    type: 'npc/remember', id: 'npc-000001', seed: 321, nameVersion: 1,
  })
  assert.deepEqual(recalled.npcs.remembered['npc-000001'], { seed: 320, nameVersion: 1 })
  assert.equal(recalled.npcs.encounters['npc-000001'], undefined)
})

test('과거 자동 저장 엑스트라는 기억하지 않고 종료하면 정리된다', () => {
  const oldState = hydrateWorldState({
    npcs: { encounters: { 'npc-000001': { seed: 340, nameVersion: 1 } } },
  })
  const released = reduceWorldState(oldState, { type: 'npc/dismiss-legacy', id: 'npc-000001' })
  assert.deepEqual(released.npcs.encounters, {})
  assert.deepEqual(released.npcs.remembered, {})
})

test('이름 조합 규칙은 다양하고 불법 생성값은 저장하지 않는다', () => {
  const people = Array.from({ length: 100 }, (_, seed) =>
    composeNpcIdentity('npc-000001', seed, 1))
  assert(new Set(people.map(x => x.name)).size > 20)
  assert.equal(new Set(people.map(x => x.gender)).size, 2)
  const state = createInitialWorldState()
  for (const [seed, nameVersion] of [[-1, 1], [2**32, 1], [0, 2], [1, '1']]) {
    assert.throws(() => reduceWorldState(state,
      { type: 'npc/remember', id: 'npc-000001', seed, nameVersion }))
  }
  assert.deepEqual(state.npcs.remembered, {})
})

test('임무 목록은 선행 임무 완료 상태에 따라 결정된다', () => {
  const initial = createInitialWorldState()
  assert(getAvailableMissions(initial).some(m => m.id === 'development-center-first-task'))
  const named = reduceWorldState(initial, { type: 'player/set-identity', name: '하윤', gender: '여성' })
  const completed = reduceWorldState(named, { type: 'first/decide', choice: 'alone', seed: 1242, nameVersion: 1 })
  assert(getAvailableMissions(completed).some(m => m.id === 'development-center-first-task'))
  assert(completed.missions.completed.some(m => m.id === 'development-center-first-task'))
})
