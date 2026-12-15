import test from 'node:test'
import assert from 'node:assert/strict'
import { upcomingHolidays, formatRemaining, combinedSchedules, normalizeSchedule, maxScheduleDate, nextOccurrence, reconcileSchedules, nextLifecycleAt } from '../src/holiday-countdown.mjs'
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
test('개인 일정과 공휴일 정렬, 삭제 기한 지난 일정 제외', () => {
  const now = Date.parse('2026-12-25T09:00:00+09:00')
  const make = (id,date,time,allDay=false) => normalizeSchedule({id,name:id,date,time,allDay})
  const rows = combinedSchedules(now,[make('b','2026-12-25','11:00'),make('a','2026-12-24','09:01'),make('c','2026-12-25','00:00',true)])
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

const local = x => Date.parse(x+'+09:00')
const makeRepeat = (date, repeat='daily', repeatUntil='', allDay=false) => normalizeSchedule({id:'r',name:'회의',date,time:'09:00',allDay,repeat,repeatUntil})
test('반복 회차 독립 만료, 24시간 경계, 중복 방지', () => {
  let rows = reconcileSchedules([makeRepeat('2026-12-16')],local('2026-12-16T09:00:00'))
  assert.equal(rows.length,2)
  assert.ok(rows.some(x=>x.archived && x.date==='2026-12-16'))
  assert.ok(rows.some(x=>!x.archived && x.date==='2026-12-17'))
  assert.deepEqual(reconcileSchedules(rows,local('2026-12-16T09:00:00')),rows)
  const pending = combinedSchedules(local('2026-12-16T09:00:00'),rows,{}).find(x=>x.state==='past')
  assert.equal(pending.deletionSeconds,86400)
  rows = reconcileSchedules(rows,local('2026-12-17T09:00:00'))
  assert.equal(rows.length,2)
  assert.ok(!rows.some(x=>x.date==='2026-12-16'))
})
test('종료일 포함 및 장기 미접속 처리', () => {
  let rows = reconcileSchedules([makeRepeat('2026-12-16','daily','2026-12-17')],local('2026-12-17T10:00:00'))
  assert.equal(rows.length,1)
  assert.equal(rows[0].date,'2026-12-17')
  assert.equal(rows[0].archived,true)
  assert.deepEqual(reconcileSchedules(rows,local('2026-12-18T09:00:00')),[])
  rows = reconcileSchedules([makeRepeat('2026-12-16')],local('2027-05-01T10:00:00'))
  assert.deepEqual(rows.map(x=>x.date),['2027-05-01','2027-05-02'])
})
test('반복 주기와 월말 및 윤년 원래 날짜 복원', () => {
  let item=makeRepeat('2027-01-31','monthly')
  assert.equal(nextOccurrence(item),'2027-02-28')
  assert.equal(nextOccurrence({...item,date:'2027-02-28'}),'2027-03-31')
  item=makeRepeat('2028-02-29','yearly')
  assert.equal(nextOccurrence(item),'2029-02-28')
  assert.equal(nextOccurrence({...item,date:'2031-02-28'}),'2032-02-29')
  assert.equal(nextOccurrence(makeRepeat('2026-12-18','weekdays')),'2026-12-21')
  assert.equal(nextOccurrence(makeRepeat('2026-12-16','weekly')),'2026-12-23')
  assert.throws(()=>makeRepeat('2026-12-16','daily','2026-12-15'))
})
test('종일 일정 다음 자정 만료 및 일반 일정 실제 제거', () => {
  const item=makeRepeat('2026-12-16','daily','',true)
  assert.equal(reconcileSchedules([item],local('2026-12-16T23:59:59')).length,1)
  assert.equal(reconcileSchedules([item],local('2026-12-17T00:00:00')).length,2)
  const once=makeRepeat('2026-12-16','none')
  assert.equal(nextLifecycleAt([once]),local('2026-12-17T09:00:00'))
  assert.equal(reconcileSchedules([once],local('2026-12-17T08:59:59')).length,1)
  assert.deepEqual(reconcileSchedules([once],local('2026-12-17T09:00:00')),[])
})
