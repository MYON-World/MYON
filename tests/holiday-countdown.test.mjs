import test from 'node:test'
import assert from 'node:assert/strict'
import { upcomingHolidays, formatRemaining, combinedSchedules, normalizeSchedule, maxScheduleDate } from '../src/holiday-countdown.mjs'
const at = date => upcomingHolidays(Date.parse(date))

test('공휴일 날짜순 및 D-day, 남은 시간', () => {
  const rows = at('2026-12-16T04:36:00+09:00')
  assert.equal(rows[0].date, '2026-12-25')
  assert.equal(rows[0].dday, 9)
  assert.equal(rows[0].remaining, '8일 19:24')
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

test('2시간 이하부터 초 표시', () => {
  assert.equal(formatRemaining(7201), '02:00')
  assert.equal(formatRemaining(7200), '02:00:00')
  assert.equal(formatRemaining(7199), '01:59:59')
  assert.equal(formatRemaining(86461), '1일 00:01')
})
test('개인 일정과 공휴일 날짜 및 시간 정렬, 지난 개인 일정 유지', () => {
  const now = Date.parse('2026-12-25T09:00:00+09:00')
  const make = (id,date,time,allDay=false) => normalizeSchedule({id,name:id,date,time,allDay})
  const rows = combinedSchedules(now,[make('b','2026-12-25','11:00'),make('a','2026-12-24','09:00'),make('c','2026-12-25','00:00',true)])
  assert.equal(rows[0].id,'a')
  assert.equal(rows[0].state,'past')
  assert.equal(rows.find(x=>x.id==='b').remaining,'02:00:00')
  assert.equal(rows.find(x=>x.id==='b').dday,0)
  assert.equal(rows.find(x=>x.id==='c').state,'active')
  assert.equal(rows.find(x=>x.key==='holiday:2026-12-25').state,'active')
  assert.equal(rows.find(x=>x.id==='b').state,'future')
})
test('개인 일정 입력 검증 및 달력 범위', () => {
  assert.throws(()=>normalizeSchedule({name:'x',date:'2027-02-30',time:'09:00'}))
  assert.throws(()=>normalizeSchedule({name:' ',date:'2027-02-28',time:'09:00'}))
  assert.equal(normalizeSchedule({name:' x ',date:'2027-02-28',allDay:true}).time,'00:00')
  assert.equal(maxScheduleDate(Date.parse('2026-12-16T04:36:00+09:00')),'2027-12-31')
})
