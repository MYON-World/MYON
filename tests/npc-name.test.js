import test from 'node:test'
import assert from 'node:assert/strict'
import { NPC_NAME_BANKS } from '../data/npc-names.js'
import { composeNpcIdentity } from '../core/npc-name.js'
import { createInitialWorldState, hydrateWorldState, reduceWorldState } from '../core/world-model.js'

test('이름은 성·이름 앞·이름 뒤 세 글자 조합이다', () => {
  const bank = NPC_NAME_BANKS[1]
  for (let seed = 0; seed < 1000; seed++) {
    const npc = composeNpcIdentity('npc-000001', seed, 1)
    const name = [...npc.name]
    assert.equal(name.length, 3)
    assert(bank.surnames.includes(name[0]))
    assert(bank.givenFirst.includes(name[1]))
    assert(bank.givenLast.includes(name[2]))
    assert(['여성','남성'].includes(npc.gender))
  }
})

test('동일한 생성값과 버전은 접속 후에도 같은 인물을 재현한다', () => {
  const original = composeNpcIdentity('npc-000001', 4201, 1)
  assert.deepEqual(composeNpcIdentity('npc-000001', 4201, 1), original)
  const saved = reduceWorldState(createInitialWorldState(),
    { type:'npc/encounter', id:original.id, seed:4201, nameVersion:1 })
  const loaded = hydrateWorldState(structuredClone(saved))
  assert.deepEqual(composeNpcIdentity(original.id, loaded.npcs.encounters[original.id].seed,
    loaded.npcs.encounters[original.id].nameVersion), original)
  assert.deepEqual(loaded.npcs.encounters[original.id], { seed:4201, nameVersion:1 })
})

test('동명이인도 고유 ID가 다르다', () => {
  const first = composeNpcIdentity('npc-000001', 123, 1)
  const second = composeNpcIdentity('npc-000002', 123, 1)
  assert.equal(first.name, second.name)
  assert.notEqual(first.id, second.id)
})

test('이름과 성별이 다양하게 생성된다', () => {
  const people = Array.from({length:100}, (_,seed)=>composeNpcIdentity('npc-000001',seed,1))
  assert(new Set(people.map(p=>p.name)).size > 20)
  assert.equal(new Set(people.map(p=>p.gender)).size, 2)
})

test('최초 만남이 저장되면 다시 추첨하지 않는다', () => {
  const base = createInitialWorldState()
  const first = reduceWorldState(base, {type:'npc/encounter',id:'npc-000001',seed:10,nameVersion:1})
  const second = reduceWorldState(first, {type:'npc/encounter',id:'npc-000001',seed:20,nameVersion:1})
  assert.deepEqual(second.npcs.encounters['npc-000001'], {seed:10,nameVersion:1})
  assert.equal(base.npcs.encounters['npc-000001'], undefined)
})

test('기존 완료 임무는 NPC 만남 후에도 보존된다', () => {
  const oldState = hydrateWorldState({missions:{active:[],completed:[
    {id:'development-center-first-task',completedAt:'2026-12-08T00:00:00.000Z'}]}})
  const current = reduceWorldState(oldState,{type:'npc/encounter',id:'npc-000001',seed:500,nameVersion:1})
  assert.deepEqual(current.missions.completed,oldState.missions.completed)
  assert.equal(current.npcs.encounters['npc-000001'].seed,500)
})

test('비정상 생성값이나 미지원 버전은 기록하지 않는다', () => {
  const base = createInitialWorldState()
  for(const [seed,nameVersion] of [[-1,1],[2**32,1],[0,2],[1,'1']]) {
    assert.throws(()=>reduceWorldState(base,{type:'npc/encounter',id:'npc-000001',seed,nameVersion}))
  }
  assert.throws(()=>composeNpcIdentity('npc-000001',-3,1))
  assert.deepEqual(base.npcs.encounters,{})
})
