// Korean lunar month lengths and leap months, 1900–2050.
// Extracted from korean-lunar-calendar Python 0.3.1 (KARI-based data).
// https://github.com/usingsky/korean_lunar_calendar_py
// MIT notice: public/licenses/korean-lunar-calendar.txt
const YEAR_DATA = '084bd 004ae 00a57 0554d 00d26 00d95 14655 0056a 009ad 0255d 004ae 06a5b 00a4d 00d25 05da9 00b55 0056a 02ada 0095d 074bb 0049b 00a4b 05b4b 006a9 00ad4 04bb5 002b6 0095b 02537 00497 06656 00e4a 00ea5 156a9 005b5 002b6 138ae 0092e 17c8d 00c95 00d4a 16d8a 00b69 0056d 1425b 0025d 0092d 02d2b 00a95 07d55 00b4a 00b55 15555 004db 0025b 13857 0052b 08a9b 00695 006aa 06aea 00ab5 004b6 04aae 00a57 00527 03726 00d95 076b5 0056a 009ad 054dd 004ae 00a4e 04d4d 00d25 08d59 00b54 00d6a 1695a 0095b 0049b 04a9b 00a4b 0ab27 006a5 006d4 06b75 002b6 0095b 054b7 00497 0064b 0374a 00ea5 086d9 005ad 002b6 0596e 0092e 00c96 04e95 00d4a 00da5 02755 0056c 07abb 0025d 0092d 05cab 00a95 00b4a 13b4a 00b55 0955d 004ba 00a5b 05557 0052b 00a95 04b95 006aa 00ad5 026b5 004b6 06a6e 00a57 00527 056a6 00d93 005aa 03b6a 0096d 0b4af 004ae 00a4d 16d0d 00d25 00d52 05dd4 00b6a 0096d 0255b 0049b 07a57 00a4b 00b25 15b25 006d4 00ada 138b6'.split(' ').map(x=>parseInt(x,16))
const LUNAR_DAY_MS=86400000
const SOLAR_FIRST='1900-01-31', SOLAR_LAST='2050-12-31'
export const LUNAR_MIN_YEAR=1900
export const LUNAR_MAX_YEAR=2050
const lunarDayNumber=date=>Date.parse(date+'T00:00:00Z')/LUNAR_DAY_MS
const lunarDateKey=day=>new Date(day*LUNAR_DAY_MS).toISOString().slice(0,10)
const monthRows=[]
const lunarMonths=new Map()
let monthStart=lunarDayNumber(SOLAR_FIRST)
for(let year=LUNAR_MIN_YEAR;year<=LUNAR_MAX_YEAR;year++){
  const bits=YEAR_DATA[year-LUNAR_MIN_YEAR],leapMonth=(bits>>12)&15
  for(let month=1;month<=12;month++){
    for(const leap of month===leapMonth?[false,true]:[false]){
      const length=29+((bits>>(leap?16:12-month))&1)
      const row={year,month,leap,length,start:monthStart}
      monthRows.push(row); lunarMonths.set(year+':'+month+':'+leap,row)
      monthStart+=length
    }
  }
}
export function solarToLunar(date){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<SOLAR_FIRST||date>SOLAR_LAST)return null
  const day=lunarDayNumber(date)
  if(!Number.isFinite(day)||lunarDateKey(day)!==date)return null
  let lo=0,hi=monthRows.length-1
  while(lo<=hi){
    const mid=(lo+hi)>>1,row=monthRows[mid]
    if(day<row.start)hi=mid-1
    else if(day>=row.start+row.length)lo=mid+1
    else return {year:row.year,month:row.month,day:day-row.start+1,leap:row.leap}
  }
  return null
}
export function lunarToSolar(value,{fallback=false}={}){
  const {year,month,day,leap=false}=value||{}
  if(![year,month,day].every(Number.isInteger)||year<LUNAR_MIN_YEAR||year>LUNAR_MAX_YEAR||month<1||month>12||day<1||day>30)return null
  let row=lunarMonths.get(year+':'+month+':'+(leap===true))
  if(!row&&fallback&&leap)row=lunarMonths.get(year+':'+month+':false')
  if(!row||(!fallback&&day>row.length))return null
  const date=lunarDateKey(row.start+Math.min(day,row.length)-1)
  return date<=SOLAR_LAST?date:null
}
export function nextLunarDate(anchor,after){
  const current=solarToLunar(after)
  if(!current)return null
  for(let year=Math.max(anchor.year,current.year);year<=LUNAR_MAX_YEAR;year++){
    const date=lunarToSolar({...anchor,year},{fallback:true})
    if(date&&date>after)return date
  }
  return null
}
export function lunarLabel(value){
  return value?'음 '+(value.leap?'윤':'')+value.month+'/'+value.day:''
}
