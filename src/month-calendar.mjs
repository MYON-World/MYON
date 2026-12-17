import { solarToLunar, lunarLabel } from './lunar-calendar.mjs'
import { holidays, holidayDataThrough } from './holidays.mjs'

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric'
})
export const MAX_MONTH_OFFSET = 240
export function clampMonthOffset(offset) {
  return Math.max(0, Math.min(MAX_MONTH_OFFSET, Number.isFinite(offset) ? Math.trunc(offset) : 0))
}
export function monthCalendar(nowMs=Date.now(),offset=0,fullMonth=false){
  const parts=Object.fromEntries(formatter.formatToParts(nowMs).map(({type,value})=>[type,value]))
  const currentYear=Number(parts.year),currentMonth=Number(parts.month),actualDay=Number(parts.day)
  const monthOffset=clampMonthOffset(offset)
  const rolling=monthOffset===0&&!fullMonth
  const anchor=new Date(Date.UTC(currentYear,currentMonth-1+monthOffset,rolling?actualDay:1))
  const year=anchor.getUTCFullYear(),month=anchor.getUTCMonth()+1
  const today=monthOffset===0?actualDay:null
  const start=Date.UTC(year,month-1,anchor.getUTCDate()-anchor.getUTCDay())
  const todayKey=new Date(Date.UTC(currentYear,currentMonth-1,actualDay)).toISOString().slice(0,10)
  const length=rolling?7:Math.ceil((anchor.getUTCDay()+new Date(Date.UTC(year,month,0)).getUTCDate())/7)*7
  const cells=Array.from({length},(_,i)=>{
    const nextWeek=rolling&&i<anchor.getUTCDay()-1
    const date=new Date(start+(i+(nextWeek?7:0))*86400000)
    const key=date.toISOString().slice(0,10)
    const cellYear=date.getUTCFullYear(),cellMonth=date.getUTCMonth()+1,day=date.getUTCDate()
    const yearBoundary=(day===1&&cellMonth===1)||(i===0&&cellYear!==year)
    const monthBoundary=day===1||(rolling&&(cellYear!==year||cellMonth!==month))||(i===0&&(cellYear!==year||cellMonth!==month))
    const lunar=solarToLunar(key)
    const lunarText=lunar&&(i===0||day===1||lunar.day===1)?lunarLabel(lunar):''
    return {lunarText,nextWeek,outside:!rolling&&(cellYear!==year||cellMonth!==month),date:key,year:cellYear,month:cellMonth,day,today:key===todayKey,holiday:holidays[key]||null,label:monthBoundary?cellMonth+'/'+day:String(day),yearLabel:yearBoundary?cellYear+'년':''}
  })
  return {year,month,today,cells,firstDate:cells[0].date,lastDate:cells.at(-1).date,holidayDataAvailable:cells.filter(c=>!c.outside).every(c=>c.date.slice(0,7)>='2026-12'&&c.date.slice(0,7)<=holidayDataThrough)}
}
