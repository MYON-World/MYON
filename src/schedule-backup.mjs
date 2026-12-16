import { normalizeSchedule, validDate, standalone, makeRepeatRule } from './holiday-countdown.mjs'

export const BACKUP_MAX_BYTES = 10 * 1024 * 1024
const FORMAT = 'myon-personal-schedules'
const invalid = () => new Error('올바른 일정관리 백업 파일이 아닙니다.')

export function makeScheduleBackup(records, nowMs) {
  return JSON.stringify({format:FORMAT,version:1,exportedAt:new Date(nowMs).toISOString(),records},null,2)
}

export function parseScheduleBackup(text) {
  let value
  try { value=JSON.parse(text) } catch { throw invalid() }
  if(!value || value.format!==FORMAT || value.version!==1 || !Array.isArray(value.records) || value.records.length>10000)throw invalid()
  const seen=new Set()
  return value.records.map(row=>{
    if(!row || typeof row!=='object' || Array.isArray(row) || typeof row.id!=='string' || !row.id || row.id.length>512 || seen.has(row.id) ||
       typeof row.name!=='string' || typeof row.date!=='string' || !validDate(row.date) || typeof row.time!=='string' || typeof row.allDay!=='boolean' ||
       (row.kind!==undefined&&row.kind!=='repeat-rule'))throw invalid()
    seen.add(row.id)
    if(row.lunar!==undefined&&(!row.lunar||!['year','month','day'].every(k=>Number.isInteger(row.lunar[k]))||typeof row.lunar.leap!=='boolean'))throw invalid()
    const isRule=row.kind==='repeat-rule'
    if(isRule){
      if(!row.id.startsWith('rule:') || row.repeat==='none'||typeof row.repeat!=='string' || !validDate(row.anchorDate) || !validDate(row.nextDate) ||
         row.nextDate<row.date || typeof row.repeatUntil!=='string' || (row.repeatUntil&&row.nextDate>row.repeatUntil) ||
         (row.repeat==='days'&&(!Array.isArray(row.weekdays)||!row.weekdays.length||row.weekdays.some(x=>!Number.isInteger(x)||x<0||x>6))) ||
         (row.skipHolidays!==undefined&&typeof row.skipHolidays!=='boolean'))throw invalid()
    }else if(row.repeat&&row.repeat!=='none')throw invalid()
    let item
    try{item=normalizeSchedule({...row,repeat:isRule?row.repeat:'none'})}catch{throw invalid()}
    if(item.date!==row.date||item.time!==row.time)throw invalid()
    if(isRule)return {...makeRepeatRule(item),id:row.id,nextDate:row.nextDate}
    return standalone(item)
  })
}

// Existing records win on ID conflicts. A stale backup must not rewind a live
// recurrence cursor or resurrect a deleted occurrence already processed locally.
export function mergeScheduleBackup(current,incoming) {
  const records=new Map(current.map(row=>[row.id,row]))
  const liveRules=new Map(current.filter(row=>row.kind==='repeat-rule').map(row=>[row.id,row]))
  for(const row of incoming){
    if(records.has(row.id))continue
    if(row.kind!=='repeat-rule'){
      const marker=row.id.lastIndexOf(':occurrence:')
      if(marker!==-1){
        const rule=liveRules.get(row.id.slice(0,marker))
        const occurrence=row.id.slice(marker+12)
        if(rule&&validDate(occurrence)&&occurrence<rule.nextDate)continue
      }
    }
    records.set(row.id,row)
  }
  return [...records.values()]
}
