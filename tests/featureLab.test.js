import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { makeFeature, initialFeatureRun, activateFeature, tickFeature } from '../src/featureLab.js'

test('사용자가 횟수형 기능을 만들고 직접 실행해 완료한다', () => {
  const feature = makeFeature({ name: '  나만의 기능  ', kind: 'counter', target: 3 })
  assert.deepEqual(feature, { name: '나만의 기능', kind: 'counter', target: 3, duration: 0 })
  let run = initialFeatureRun(feature)
  for (let i = 0; i < 3; i++) run = activateFeature(feature, run)
  assert.deepEqual(run, { count: 3, remaining: 0, running: false, done: true })
  assert.deepEqual(activateFeature(feature, run), run)
})

test('사용자가 타이머 기능을 만들고 실행해 완료한다', () => {
  const feature = makeFeature({ name: '나의 타이머', kind: 'timer', duration: 3 })
  let run = initialFeatureRun(feature)
  assert.deepEqual(tickFeature(feature, run), run)
  run = activateFeature(feature, run)
  assert.equal(run.running, true)
  assert.deepEqual(activateFeature(feature, run), run)
  for (let i = 0; i < 3; i++) run = tickFeature(feature, run)
  assert.deepEqual(run, { count: 0, remaining: 0, running: false, done: true })
  assert.deepEqual(tickFeature(feature, run), run)
})

test('잘못된 기능 설정을 거절한다', () => {
  assert.throws(() => makeFeature({ name: '', kind: 'counter', target: 1 }))
  assert.throws(() => makeFeature({ name: 'x', kind: 'counter', target: 0 }))
  assert.throws(() => makeFeature({ name: 'x', kind: 'timer', duration: 61 }))
  assert.throws(() => makeFeature({ name: 'x', kind: 'custom', target: 2 }))
})

test('기존 교통 체험 아래에 유저 제작 폼이 존재한다', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const form = await readFile(new URL('../src/components/FeatureLab.vue', import.meta.url), 'utf8')
  assert.match(app, /<FeatureLab\s*\/>/)
  assert.ok(app.indexOf('<FeatureLab />') > app.indexOf("move('visit-traffic')"))
  assert.match(form, /<form class="lab-form" @submit.prevent="create">/)
  assert.match(form, /기능 만들기/)
  assert.match(form, /개조하기/)
  assert.match(form, /기능 적용/)
  assert.match(form, /localStorage/)
})
