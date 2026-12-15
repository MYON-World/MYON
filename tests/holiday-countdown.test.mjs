import test from 'node:test'
import assert from 'node:assert/strict'
import { upcomingHolidays } from '../src/holiday-countdown.mjs'
const at = date => upcomingHolidays(Date.parse(date))

test('공휴일 날짜순 및 D-day, 남은 시간', () => {
  const rows = at('2026-12-16T04:36:00+09:00')
  assert.equal(rows[0].date, '2026-12-25')
  assert.equal(rows[0].dday, 9)
  assert.equal(rows[0].remaining, '8일 19:24:00')
  assert.equal(rows[1].dday, 16)
  assert.deepEqual(rows.map(x => x.date), rows.map(x => x.date).sort())
})
test('시작 직전과 자정', () => {
  const before = at('2026-12-24T23:59:59.100+09:00')[0]
  assert.equal(before.dday, 1)
  assert.equal(before.seconds, 1)
  const today = at('2026-12-25T00:00:00+09:00')[0]
  assert.equal(today.dday, 0)
  assert.equal(today.seconds, 0)
})
test('공휴일 당일 유지, 다음 자정 제외', () => {
  assert.equal(at('2026-12-25T23:59:59+09:00')[0].date, '2026-12-25')
  assert.equal(at('2026-12-26T00:00:00+09:00')[0].date, '2027-01-01')
})
test('현재 월에서 12개월 후까지, 자료 미등록 시 빈 목록', () => {
  const now = Date.parse('2026-12-16T04:36:00+09:00')
  assert.deepEqual(upcomingHolidays(now, {'2028-01-01':'범위 밖','2027-12-31':'범위 안'}).map(x=>x.name), ['범위 안'])
  assert.deepEqual(at('2028-01-01T00:00:00+09:00'), [])
})
