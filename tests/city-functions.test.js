import test from 'node:test'
import assert from 'node:assert/strict'
import { CITY_FUNCTION_CATALOG } from '../data/city-functions.js'

test('도시 기반 기능 20종은 모두 등장 예정으로 등록된다', () => {
  assert.equal(CITY_FUNCTION_CATALOG.length, 20)
  assert.equal(new Set(CITY_FUNCTION_CATALOG.map(item => item.id)).size, 20)
  assert.equal(new Set(CITY_FUNCTION_CATALOG.map(item => item.name)).size, 20)
  assert.deepEqual(CITY_FUNCTION_CATALOG.map(item => item.name), [
    '행정', '건설', '전력', '수자원', '자원', '산업', '교통', '물류', '통신', '주거',
    '식량', '의료', '안전', '환경', '경제', '교육', '기술', '인구', '문화', '정보',
  ])
  assert(Object.isFrozen(CITY_FUNCTION_CATALOG))
  for (const item of CITY_FUNCTION_CATALOG) {
    assert.equal(item.status, 'upcoming')
    assert.match(item.id, /^[a-z]+$/)
    assert(item.description.length > 0)
    assert(Object.isFrozen(item))
  }
})
