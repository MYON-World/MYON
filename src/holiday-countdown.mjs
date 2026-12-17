import { lunarToSolar, solarToLunar, nextLunarDate } from './lunar-calendar.mjs'
import { holidays } from './holidays.mjs'
import { MAX_MONTH_OFFSET } from './month-calendar.mjs'

const DAY = 86400000, KST = 9 * 3600000

export function formatRemaining(seconds) {
  const pad=n=>String(n).padStart(2,'0')
  const days=Math.floor(seconds/86400)
  const parts=[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60]
  if(seconds<=7200) parts.push(seconds%60)
  return (days ? days+'일 ' : '')+parts.map(pad).join(':')
}

export function dateKey(nowMs) { return new Date(nowMs+KST).toISOString().slice(0,10) }

export function maxScheduleDate(nowMs) {
  const local=new Date(nowMs+KST)
  return new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth()+MAX_MONTH_OFFSET+1,0)).toISOString().slice(0,10)
}

export function normalizeSchedule(input) {
  const lunar=input.lunar?{year:Number(input.lunar.year),month:Number(input.lunar.month),day:Number(input.lunar.day),leap:input.lunar.leap===true}:null
  const converted=lunar?lunarToSolar(lunar):null
  if(lunar&&!converted)throw Error('음력 날짜 또는 윤달을 확인해 주세요. 지원 범위는 양력 2050년까지입니다.')
  if(lunar&&!['none','yearly'].includes(input.repeat??'none'))throw Error('음력 일정은 단독 또는 매년 반복만 지원합니다.')
  const name=String(input.name??'').trim(),date=converted||String(input.date??''),allDay=input.allDay===true,time=allDay?'00:00':String(input.time??'')
  if(!name || name.length>100) throw Error('일정 이름을 1~100자로 입력해 주세요.')
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error('날짜와 시간을 확인해 주세요.')
  const start=Date.parse(date+'T'+time+':00+09:00')
  if(!Number.isFinite(start) || dateKey(start)!==date) throw Error('날짜를 확인해 주세요.')
  const endTime=allDay?'':String(input.endTime??'')
  const endDate=String(input.endDate||date)
  if((endTime||input.endDate)&&(!validDate(endDate)||endDate<date))throw Error('종료 날짜를 확인해 주세요.')
  if(endTime && (!/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(endTime) || (endDate===date&&endTime<=time)))throw Error('종료 시간은 시작 시간 이후로 선택해 주세요.')
  return {id:String(input.id??''),name,date,time,allDay,...(endTime?{endTime}:{}),...((endTime||allDay)&&input.endDate?{endDate}:{}),...repeatSettings(input,date),...(lunar?{lunar}:{})}
}

export function upcomingHolidays(nowMs, entries = holidays) {
  const today=Math.floor((nowMs+KST)/DAY),limit=maxScheduleDate(nowMs)
  return Object.entries(entries).sort(([a],[b])=>a.localeCompare(b)).flatMap(([date,name])=>{
    const start=Date.parse(date+'T00:00:00+09:00'),day=Math.floor((start+KST)/DAY)
    if(day<today || date>limit) return []
    const seconds=Math.max(0,Math.ceil((start-nowMs)/1000))
    return [{date,name,dday:day-today,seconds,remaining:formatRemaining(seconds)}]
  })
}

export function combinedSchedules(nowMs, personal = [], entries = holidays) {
  const today=Math.floor((nowMs+KST)/DAY)
  const publicRows=upcomingHolidays(nowMs,entries).map(item=>({...item,key:'holiday:'+item.date,time:'00:00',allDay:true,personal:false,state:item.dday===0?'active':'future'}))
  const privateRows=personal.filter(item=>nowMs<expiresAt(item)+DAY).map(item=>{
    const start=Date.parse(item.date+'T'+item.time+':00+09:00')
    const dday=Math.floor((start+KST)/DAY)-today
    const seconds=Math.max(0,Math.ceil((start-nowMs)/1000))
    const end=item.endTime||item.endDate?expiresAt(item):null
    const state=start>nowMs?'future':end!==null&&nowMs<end?'active':item.allDay&&nowMs<start+DAY?'active':'past'
    const deletionSeconds=Math.max(0,Math.ceil((expiresAt(item)+DAY-nowMs)/1000))
    return {...item,key:'personal:'+item.id,personal:true,dday,seconds,remaining:formatRemaining(seconds),state,deletionSeconds,deletionRemaining:formatRemaining(deletionSeconds),...(end!==null?{endRemaining:formatRemaining(Math.max(0,Math.ceil((end-nowMs)/1000)))}:{})}
  })
  return [...publicRows,...privateRows].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.key.localeCompare(b.key))
}

export const REPEAT_LABELS = {"none":"반복 안 함","daily":"매일","weekdays":"평일","days":"요일 선택","weekly":"매주","monthly":"매월","yearly":"매년"}

export function dateDay(date){return Date.parse(date+'T00:00:00Z')/DAY}

export function dayDate(day){return new Date(day*DAY).toISOString().slice(0,10)}

export function expiresAt(item){return Date.parse((item.endDate||item.date)+'T'+(item.endTime||item.time)+':00+09:00')+(item.allDay?DAY:0)}

export function validDate(date){return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(dateDay(date))&&dayDate(dateDay(date))===date}

export function repeatSettings(input,date){
  const repeat=input.repeat??'none',repeatUntil=repeat==='none'?'':String(input.repeatUntil??'');
  if(!Object.hasOwn(REPEAT_LABELS,repeat))throw Error('반복 주기를 확인해 주세요.')
  if(repeatUntil&&(!validDate(repeatUntil)||repeatUntil<date))throw Error('반복 종료일은 일정 날짜 이후로 선택해 주세요.')
  if(repeat==='weekdays'&&[0,6].includes(new Date(date+'T00:00:00Z').getUTCDay()))throw Error('평일 반복은 월요일부터 금요일 사이의 날짜를 선택해 주세요.')
  const weekdays=repeat==='days'&&Array.isArray(input.weekdays)?[...new Set(input.weekdays.filter(x=>Number.isInteger(x)&&x>=0&&x<=6))].sort((a,b)=>a-b):[]
  if(repeat==='days'&&!weekdays.length)throw Error('반복할 요일을 하나 이상 선택해 주세요.')
  return {repeat,repeatUntil,anchorDate:repeat!=='none'&&validDate(input.anchorDate??'')?input.anchorDate:date,...(repeat==='days'?{weekdays}:{}),...(repeat!=='none'&&input.skipHolidays===true?{skipHolidays:true}:{})}
}

export function nextOccurrence(item,afterDate=item.date){
  const repeat=item.repeat??'none'
  if(repeat==='none'||item.archived)return null
  const current=dateDay(item.date),after=Math.max(current,dateDay(afterDate))
  let next
  if(repeat==='yearly'&&item.lunar){
    next=nextLunarDate(item.lunar,dayDate(after))
    if(!next)return null
  }else if(repeat==='days'){
    const days=Array.isArray(item.weekdays)?item.weekdays.filter(x=>Number.isInteger(x)&&x>=0&&x<=6):[]
    if(!days.length)return null
    let n=after+1
    while(!days.includes(new Date(n*DAY).getUTCDay()))n++
    next=dayDate(n)
  }else if(repeat==='daily'||repeat==='weekdays'){
    let n=after+1
    if(repeat==='weekdays')while([0,6].includes(new Date(n*DAY).getUTCDay()))n++
    next=dayDate(n)
  }else if(repeat==='weekly'){
    next=dayDate(current+(Math.floor((after-current)/7)+1)*7)
  }else{
    const anchor=new Date((validDate(item.anchorDate??'')?item.anchorDate:item.date)+'T00:00:00Z')
    const a=new Date(after*DAY)
    let year=a.getUTCFullYear(),month=a.getUTCMonth()
    if(repeat==='yearly')month=anchor.getUTCMonth()
    const candidate=()=>new Date(Date.UTC(year,month,Math.min(anchor.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate()))).toISOString().slice(0,10)
    next=candidate()
    if(dateDay(next)<=after){
      if(repeat==='yearly')year++
      else if(++month===12){year++;month=0}
      next=candidate()
    }
  }
  return item.repeatUntil&&next>item.repeatUntil?null:next
}

export function standalone(item,id=item.id,date=item.date){
  const lunar=item.lunar?solarToLunar(date):null
  return {id,name:item.name,date,time:item.time,allDay:item.allDay,...(item.endTime?{endTime:item.endTime}:{}),...(item.endDate?{endDate:dayDate(dateDay(date)+dateDay(item.endDate)-dateDay(item.date))}:{}),...(lunar?{lunar}:{})}
}

export function makeRepeatRule(item){
  return {id:'rule:'+item.id,kind:'repeat-rule',name:item.name,date:item.date,time:item.time,allDay:item.allDay,...(item.endTime?{endTime:item.endTime}:{}),...(item.endDate?{endDate:item.endDate}:{}),repeat:item.repeat,repeatUntil:item.repeatUntil||'',anchorDate:item.anchorDate||item.date,nextDate:item.date,...(item.lunar?{lunar:{...item.lunar}}:{}),...(item.repeat==='days'?{weekdays:[...item.weekdays]}:{}),...(item.skipHolidays===true?{skipHolidays:true}:{})}
}

// The generated window is independent of its source rule, including deleted occurrences.
export function mutateRepeatRule(records, mutation, nowMs){
  const old=records.find(x=>x.id===mutation.id&&x.kind==='repeat-rule')
  if(!old)throw Error('반복 설정이 이미 종료되었거나 삭제되었습니다.')
  const settings=x=>JSON.stringify([x.name,x.date,x.time,x.endTime||'',x.endDate||'',x.allDay,x.repeat,x.repeatUntil||'',x.anchorDate||x.date,x.weekdays||[],x.skipHolidays===true,x.lunar||null])
  if(mutation.expected&&settings(old)!==settings(mutation.expected))throw Error('반복 설정이 이미 변경되었습니다. 다시 선택해 주세요.')
  const rest=records.filter(x=>x.id!==old.id)
  if(mutation.type==='stop-repeat')return rest
  const item=normalizeSchedule(mutation.item)
  if(item.repeat==='none')throw Error('반복 주기를 선택해 주세요.')
  const updated={...makeRepeatRule(item),id:old.id}
  // Never rewind into the already processed 7-day window, even for deleted rows.
  const earliest=dayDate(dateDay(dateKey(nowMs))+8)
  const cursor=item.date>=earliest?item.date:nextOccurrence(updated,dayDate(dateDay(earliest)-1))
  if(!cursor||(updated.repeatUntil&&cursor>updated.repeatUntil))return rest
  return [...rest,{...updated,nextDate:cursor}]
}

export function reconcileSchedules(records,nowMs){
  const output=new Map(),rules=[]
  const horizon=dayDate(dateDay(dateKey(nowMs))+7)
  // The oldest potentially retained all-day occurrence is two dates before today.
  const cutoff=dateKey(nowMs-2*DAY)
  for(const item of records){
    if(item.kind==='repeat-rule'){rules.push(item);continue}
    if(!item.archived&&item.repeat&&item.repeat!=='none'){
      // Upgrade the old single-next-occurrence format without changing its anchor.
      rules.push(makeRepeatRule(item));continue
    }
    if(!Number.isFinite(expiresAt(item))||nowMs<expiresAt(item)+DAY)output.set(item.id,standalone(item))
  }
  for(const rule of rules){
    let cursor=rule.nextDate
    if(!validDate(cursor)){output.set(rule.id,rule);continue}
    const ruleCutoff=dayDate(dateDay(cutoff)-(rule.endDate?dateDay(rule.endDate)-dateDay(rule.date):0))
    if(cursor<ruleCutoff)cursor=nextOccurrence({...rule,date:cursor},dayDate(dateDay(ruleCutoff)-1))
    while(cursor&&cursor<=horizon&&(!rule.repeatUntil||cursor<=rule.repeatUntil)){
      const id=rule.id+':occurrence:'+cursor
      const item=standalone(rule,id,cursor)
      const selected=rule.repeat!=='days'||(Array.isArray(rule.weekdays)&&rule.weekdays.includes(new Date(cursor+'T00:00:00Z').getUTCDay()))
      const excluded=rule.skipHolidays===true&&Object.hasOwn(holidays,cursor)
      if(selected&&!excluded&&nowMs<expiresAt(item)+DAY&&!output.has(id))output.set(id,item)
      cursor=nextOccurrence({...rule,date:cursor})
    }
    if(cursor&&(!rule.repeatUntil||cursor<=rule.repeatUntil))output.set(rule.id,{...rule,nextDate:cursor})
  }
  return [...output.values()]
}

export function splitSchedules(records){
  return {schedules:records.filter(x=>x.kind!=='repeat-rule'),rules:records.filter(x=>x.kind==='repeat-rule')}
}

export function nextLifecycleAt(records,rules=[]){
  let next=Infinity
  for(const item of records){
    const expiry=expiresAt(item)+DAY
    if(Number.isFinite(expiry))next=Math.min(next,expiry)
  }
  for(const rule of rules){
    const day=dateDay(rule.nextDate)
    if(Number.isFinite(day))next=Math.min(next,(day-7)*DAY-KST)
  }
  return next
}

// Display-only projection; storage and occurrence generation remain independent.
export function displaySchedules(nowMs, personal=[], entries=holidays) {
  const rows=combinedSchedules(nowMs,personal,entries)
  const actionAt=row=>row.state==='past'?expiresAt(row)+DAY:row.state==='active'?(expiresAt(row)):Date.parse(row.date+'T'+row.time+':00+09:00')
  return rows.filter(row=>row.state==='past'||row.dday<=30)
    .map(row=>({...row,actionAt:actionAt(row),ddayLabel:row.state==='future'&&row.dday>0?'D-'+row.dday:''}))
    .sort((a,b)=>a.actionAt-b.actionAt||a.key.localeCompare(b.key))
}
// displaySchedules already orders each group by its next timestamp.
export function mobileScheduleCards(nowMs, personal=[], entries=holidays) {
  const rows = displaySchedules(nowMs, personal, entries)
  const priority = row => row.state === 'past' ? 2 : row.state === 'active' && !row.endRemaining ? 1 : 0
  return rows.sort((a,b) => priority(a) - priority(b))
}
export function nextUpcoming(nowMs, personal=[], entries=holidays) {
  const candidates=combinedSchedules(nowMs,personal,entries).flatMap(row=>{
    if(row.state==='future')return [{...row,actionAt:Date.parse(row.date+'T'+row.time+':00+09:00'),ddayLabel:row.dday>0?'D-'+row.dday:''}]
    if(row.personal&&row.state==='active'&&(row.endTime||row.endDate))return [{...row,actionAt:expiresAt(row),remaining:row.endRemaining,ddayLabel:'종료까지'}]
    return []
  })
  return candidates.sort((a,b)=>a.actionAt-b.actionAt||a.key.localeCompare(b.key))[0]||null
}
export function scheduleChanges(previous, current, beforeMs, nowMs) {
  if(!Number.isFinite(beforeMs)||beforeMs<=0||beforeMs>=nowMs)return []
  const before=new Map(displaySchedules(beforeMs,previous).map(x=>[x.key,x]))
  const after=new Map(displaySchedules(nowMs,current).map(x=>[x.key,x]))
  const changes=[]
  for(const [key,item] of before){
    const next=after.get(key)
    if(!next)changes.push({key,name:item.name,label:item.personal?'삭제 완료':'일정 종료',kind:'removed'})
    else if(item.state!==next.state)changes.push({key,name:item.name,label:next.state==='past'?'삭제 예정':'진행 중',kind:'changed'})
  }
  for(const [key,item] of after)if(!before.has(key))changes.push({key,name:item.name,label:item.state==='past'?'삭제 예정':'일정 추가',kind:'added'})
  const weekStart=ms=>{const d=dateDay(dateKey(ms));return d-new Date(d*DAY).getUTCDay()}
  const weeks=(weekStart(nowMs)-weekStart(beforeMs))/7
  if(weeks>0)changes.unshift({key:'week',name:'달력',label:weeks+'주 갱신',kind:'changed'})
  return changes
}
