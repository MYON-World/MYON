import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const load = path => JSON.parse(readFileSync(new URL('../data/geography/korea/' + path, import.meta.url), 'utf8'))
const index = load('index.json')

test('한국 지역 기준점 17개 시도 파일과 출처를 보존한다', () => {
  assert.equal(index.legalAreaSource.type, 'legal-area-centroid')
  assert.equal(index.legalAreaSource.provinceCount, 17)
  assert.equal(index.legalAreaSource.pointCount, 19574)
  assert.equal(index.legalAreaSource.files.length, 17)
  let points = 0
  const kinds = {}
  const inspect = node => {
    points += 1
    kinds[node.k] = (kinds[node.k] || 0) + 1
    assert.equal(typeof node.n, 'string')
    assert(node.n.length > 0)
    assert(Number.isFinite(node.lat) && node.lat > 32 && node.lat < 40)
    assert(Number.isFinite(node.lng) && node.lng > 123 && node.lng < 133)
    for (const child of node.c || []) inspect(child)
  }
  for (const source of index.legalAreaSource.files) {
    const provinceFile = source.path.replace('data/geography/korea/', '')
    const root = load(provinceFile)
    assert.equal(root.n, source.name)
    assert.equal(root.k, 'sido')
    inspect(root)
  }
  assert.equal(points, index.legalAreaSource.pointCount)
  assert.deepEqual(kinds, index.legalAreaSource.countsByKind)
})

test('실제 행정복지센터 좌표는 법정동 기준점과 별도 보관한다', () => {
  const data = load('offices/namhae-2026-09.json')
  assert.equal(index.officeSource.status, 'partial')
  assert.equal(data.type, 'official-administrative-office-points')
  assert.equal(data.offices.length, 10)
  assert.equal(index.officeSource.verifiedOfficeCount, 10)
  for (const office of data.offices) {
    assert(office.name.includes('행정복지센터'))
    assert(office.address.startsWith('경상남도 남해군'))
    assert(office.lat > 34 && office.lat < 36)
    assert(office.lng > 127 && office.lng < 129)
  }
  assert.equal(index.regionToOfficeLink.status, 'not-yet-joined')
})
