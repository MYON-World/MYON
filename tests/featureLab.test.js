import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { makeFeature, initialFeatureValues, runFeature } from '../src/featureLab.js'

const base = {
  name: '교통 수익 계산기',
  mode: 'calculate',
  fields: [{ id: 'v1', label: '운행 횟수', type: 'number' }, { id: 'v2', label: '회당 수익', type: 'number' }],
  expression: 'v1 * v2 + 100',
  resultLabel: '총 수익',
  message: ''
}

test('사용자 정의 계산 기능을 생성해 실행한다', () => {
  const feature = makeFeature(base)
  assert.deepEqual(initialFeatureValues(feature), { v1: 0, v2: 0 })
  const result = runFeature(feature, { v1: 4, v2: 120 })
  assert.deepEqual(result, { type: 'number', value: 580, text: '총 수익: 580' })
  assert.equal(runFeature(makeFeature({ ...base, expression: '(v1 + 5) / v2' }), { v1: 5, v2: 2 }).value, 5)
})

test('사용자 정의 조건과 메시지 기능을 실행한다', () => {
  const decision = makeFeature({
    ...base, mode: 'decision', expression: 'v1 >= v2',
    yesText: '성공', noText: '실패'
  })
  assert.equal(runFeature(decision, { v1: 7, v2: 6 }).text, '성공')
  assert.equal(runFeature(decision, { v1: 5, v2: 6 }).text, '실패')
  const message = makeFeature({
    ...base, name: '임무 문장', mode: 'message',
    fields: [
      { id: 'v1', label: '임무', type: 'text' },
      { id: 'v2', label: '지역', type: 'choice', options: ['도시', '항구', '우주'] }
    ],
    expression: '', message: '{v2}에서 {v1} 임무를 시작했어요.'
  })
  assert.deepEqual(initialFeatureValues(message), { v1: '', v2: '도시' })
  assert.equal(runFeature(message, { v1: '택배', v2: '항구' }).text, '항구에서 택배 임무를 시작했어요.')
})

test('잘못된 계산식과 입력을 안전하게 거절한다', () => {
  assert.throws(() => makeFeature({ ...base, expression: 'alert(1)' }))
  assert.throws(() => makeFeature({ ...base, expression: 'v3 * 2' }))
  assert.throws(() => makeFeature({ ...base, fields: [base.fields[0], base.fields[0]] }))
  assert.throws(() => runFeature(makeFeature(base), { v1: '', v2: 2 }))
  assert.throws(() => runFeature(makeFeature({ ...base, expression: 'v1 / v2' }), { v1: 4, v2: 0 }))
})

test('기존 교통 체험 아래에 직접 설계하는 폼이 연결되어 있다', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const view = await readFile(new URL('../src/components/FeatureLab.vue', import.meta.url), 'utf8')
  assert.match(app, /<FeatureLab\s*\/>/)
  assert.ok(app.indexOf('<FeatureLab />') > app.indexOf("move('visit-traffic')"))
  assert.match(view, /<form class="lab-form" @submit.prevent="create">/)
  assert.match(view, /입력 항목 추가/)
  assert.match(view, /계산식/)
  assert.match(view, /실행하기/)
  assert.match(view, /기능 만들기/)
  assert.match(view, /개조하기/)
  assert.match(view, /기능 적용/)
  assert.match(view, /localStorage/)
})
