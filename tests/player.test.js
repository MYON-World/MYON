import test from 'node:test'
import assert from 'node:assert/strict'
import { LEVEL_CONTENTS, unlockedContents, selectedContent } from '../src/level-data.js'
import { EXP_PER_LEVEL, STORAGE_KEY, randomDistance, createPlayer, arrive, nextDrive, switchContent, loadPlayer, savePlayer } from '../src/player.js'

test('3~10km 양끝 포함, 8개 정수 거리 랜덤', () => {
  assert.equal(randomDistance(() => 0), 3)
  assert.equal(randomDistance(() => 0.999999999), 10)
  for (let i = 0; i < 8; i++) assert.equal(randomDistance(() => (i+0.1)/8), 3+i)
})

test('시작 즉시 도착, 경험치 +1, 중복 지급 차단', () => {
  const start = createPlayer(() => 0)
  assert.deepEqual(start, { level:1,experience:1,contentId:'taxi',distanceKm:3,arrived:false })
  const end = arrive(start)
  assert.equal(end.arrived, true)
  assert.equal(end.experience, 2)
  assert.equal(arrive(end), end)
  const next = nextDrive(end, () => 0.9999)
  assert.equal(next.distanceKm, 10)
  assert.equal(next.arrived, false)
  assert.equal(next.experience, 2)
  assert.equal(nextDrive(next), next)
})

test('경험치 1000마다 상한 없이 레벨업, 추가 레벨 없어도 택시 유지', () => {
  assert.equal(EXP_PER_LEVEL, 1000)
  let state = createPlayer(() => 0)
  for (let i = 0; i < 2999; i++) {
    state = arrive(state)
    if(i !== 2998) state = nextDrive(state, () => 0)
  }
  assert.equal(state.experience, 3000)
  assert.equal(state.level, 4)
  assert.equal(selectedContent(state.contentId, state.level)?.id, 'taxi')
  assert.deepEqual(unlockedContents(state.level).map(c => c.id), ['taxi'])
  assert.deepEqual(Object.keys(LEVEL_CONTENTS), ['1'])
})

test('콘텐츠 변경 시 레벨 유지, 경험치 1부터, 기존 진행 폐기', () => {
  const data={1:{id:'taxi',title:'택시 운전'},2:{id:'other',title:'새 콘텐츠'}}
  const state={level:3,experience:745,contentId:'taxi',distanceKm:8,arrived:true}
  const newOne=switchContent(state,'other',()=>0,data)
  assert.deepEqual(newOne, {level:3,experience:1,contentId:'other',distanceKm:null,arrived:false})
  assert.deepEqual(switchContent(newOne,'taxi',()=>0,data), {level:3,experience:1,contentId:'taxi',distanceKm:3,arrived:false})
  assert.equal(switchContent(state,'unknown',()=>0,data),state)
  assert.equal(switchContent(state,'taxi',()=>0,data),state)
})

test('현재 진행과 레벨만 저장하고 새로고침 시 복원', () => {
  const map = new Map()
  const store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
  const saved=arrive({...createPlayer(()=>0),level:11,experience:1020})
  assert.equal(savePlayer(store,saved),true)
  assert.deepEqual(loadPlayer(store,()=>0),saved)
  assert.ok(map.has(STORAGE_KEY))
  map.set(STORAGE_KEY,'{broken')
  assert.deepEqual(loadPlayer(store,()=>0),createPlayer(()=>0))
  assert.equal(savePlayer({setItem(){throw Error('storage denied')}},saved),false)
})
