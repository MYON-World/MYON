import { holidays } from './holidays.mjs'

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
  return new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth()+13,0)).toISOString().slice(0,10)
}

export function normalizeSchedule(input) {
  const name=String(input.name??'').trim(),date=String(input.date??''),allDay=input.allDay===true,time=allDay?'00:00':String(input.time??'')
  if(!name || name.length>100) throw Error('일정 이름을 1~100자로 입력해 주세요.')
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error('날짜와 시간을 확인해 주세요.')
  const start=Date.parse(date+'T'+time+':00+09:00')
  if(!Number.isFinite(start) || dateKey(start)!==date) throw Error('날짜를 확인해 주세요.')
  return {id:String(input.id??''),name,date,time,allDay}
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
  const privateRows=personal.map(item=>{
    const start=Date.parse(item.date+'T'+item.time+':00+09:00')
    const dday=Math.floor((start+KST)/DAY)-today
    const seconds=Math.max(0,Math.ceil((start-nowMs)/1000))
    const state=start>nowMs?'future':item.allDay && nowMs<start+DAY?'active':'past'
    return {...item,key:'personal:'+item.id,personal:true,dday,seconds,remaining:formatRemaining(seconds),state}
  })
  return [...publicRows,...privateRows].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.key.localeCompare(b.key))
}
