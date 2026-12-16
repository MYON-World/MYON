import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeSchedule, reconcileSchedules, splitSchedules } from '../src/holiday-countdown.mjs'
import { makeScheduleBackup, parseScheduleBackup, mergeScheduleBackup } from '../src/schedule-backup.mjs'

const backupNow=Date.parse('2026-12-16T09:00:00+09:00')
const backupItem=(id,extra={})=>normalizeSchedule({id,name:'근무',date:'2026-12-16',time:'12:00',...extra})
test('백업은 음력, 요일, 공휴일 제외, 반복 생성 커서를 보존한다',()=>{
  const rows=reconcileSchedules([backupItem('day',{repeat:'days',weekdays:[1,3,5],skipHolidays:true}),backupItem('lunar',{lunar:{year:2027,month:1,day:1,leap:false},repeat:'yearly'}),backupItem('single')],backupNow)
  const parsed=parseScheduleBackup(makeScheduleBackup(rows,backupNow))
  assert.deepEqual(parsed,rows)
  assert.deepEqual(reconcileSchedules(parsed,backupNow),rows)
  assert.deepEqual(mergeScheduleBackup(rows,parsed),rows)
})
test('가져오기 병합은 기존 값과 삭제된 반복 회차를 보존한다',()=>{
  const rows=reconcileSchedules([backupItem('r',{repeat:'daily'}),backupItem('single')],backupNow)
  const removed=splitSchedules(rows).schedules.find(x=>x.id.includes(':occurrence:'))
  const local=rows.filter(x=>x.id!==removed.id).map(x=>x.id==='single'?{...x,name:'내 수정'}:x)
  const merged=mergeScheduleBackup(local,parseScheduleBackup(makeScheduleBackup(rows,backupNow)))
  assert.deepEqual(merged,local)
  assert.ok(!reconcileSchedules(merged,backupNow).some(x=>x.id===removed.id))
})
test('새 기기에서 반복 설정과 독립 일정 복원, 만료 일정 정리',()=>{
  const rows=reconcileSchedules([backupItem('r',{repeat:'daily'}),backupItem('single')],backupNow)
  const incoming=parseScheduleBackup(makeScheduleBackup(rows,backupNow))
  const restored=reconcileSchedules(mergeScheduleBackup([],incoming),backupNow+3*86400000)
  assert.ok(!restored.some(x=>x.id==='single'))
  assert.ok(splitSchedules(restored).rules[0].nextDate>splitSchedules(rows).rules[0].nextDate)
})
test('잘못된 백업, 날짜, 중복 ID 및 손상된 반복 커서는 거부',()=>{
  const rows=reconcileSchedules([backupItem('r',{repeat:'daily'}),backupItem('single')],backupNow)
  const json=rs=>makeScheduleBackup(rs,backupNow)
  assert.throws(()=>parseScheduleBackup('{}'))
  assert.throws(()=>parseScheduleBackup('invalid'))
  assert.throws(()=>parseScheduleBackup(json([...rows,rows[0]])))
  assert.throws(()=>parseScheduleBackup(json([{...rows[0],date:'2026-02-30'}])))
  assert.throws(()=>parseScheduleBackup(json(rows.map(x=>x.kind==='repeat-rule'?{...x,nextDate:'2026-12-01'}:x))))
})
