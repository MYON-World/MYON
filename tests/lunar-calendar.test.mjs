import test from 'node:test'
import assert from 'node:assert/strict'
import { solarToLunar, lunarToSolar, nextLunarDate, lunarLabel } from '../src/lunar-calendar.mjs'
test('한국 설날·추석과 윤달 변환',()=>{
  assert.deepEqual(solarToLunar('2027-02-07'),{year:2027,month:1,day:1,leap:false})
  assert.equal(lunarToSolar({year:2026,month:8,day:15}),'2026-09-25')
  assert.deepEqual(solarToLunar('2017-06-24'),{year:2017,month:5,day:1,leap:true})
  assert.equal(lunarToSolar({year:2017,month:5,day:1,leap:true}),'2017-06-24')
  assert.equal(lunarLabel(solarToLunar('2017-06-24')),'음 윤5/1')
  assert.equal(lunarToSolar({year:2028,month:1,day:1}),'2028-01-27')
})
test('음력 반복은 윤달이 없으면 평달, 작은달은 말일',()=>{
  assert.equal(lunarToSolar({year:2027,month:5,day:1,leap:true}),null)
  assert.equal(lunarToSolar({year:2027,month:5,day:1,leap:true},{fallback:true}),lunarToSolar({year:2027,month:5,day:1}))
  const month=Array.from({length:12},(_,i)=>i+1).find(m=>!lunarToSolar({year:2027,month:m,day:30}))
  assert.ok(month)
  assert.equal(lunarToSolar({year:2027,month,day:30},{fallback:true}),lunarToSolar({year:2027,month,day:29}))
  assert.equal(nextLunarDate({year:2026,month:1,day:1,leap:false},'2026-12-16'),'2027-02-07')
})
test('1900~2050 양력 전체 날짜 왕복, 범위 밖 거부',()=>{
  const first=Date.parse('1900-01-31T00:00:00Z'),last=Date.parse('2050-12-31T00:00:00Z')
  for(let day=first;day<=last;day+=86400000){
    const date=new Date(day).toISOString().slice(0,10)
    assert.equal(lunarToSolar(solarToLunar(date)),date)
  }
  assert.equal(solarToLunar('2051-01-01'),null)
  assert.equal(solarToLunar('2027-02-30'),null)
  assert.equal(lunarToSolar({year:2050,month:12,day:1}),null)
})
