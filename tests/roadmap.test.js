import test from 'node:test'
import assert from 'node:assert/strict'
import { roadmap, changes } from '../src/content.js'

test('공개 개발 로드맵은 미완료 10개를 유지한다', () => {
  assert.equal(roadmap.length, 10)
  assert.equal(new Set(roadmap.map(item => item.key)).size, 10)
  assert.ok(roadmap.every(item => item.title && item.status !== '완료'))
})

test('완료한 개발 내역은 변경 기록에 남는다', () => {
  assert.ok(changes.length >= 2)
  assert.ok(changes.every(entry => /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && entry.text))
})
