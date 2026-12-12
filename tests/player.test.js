import test from 'node:test'
import assert from 'node:assert/strict'
import { LEVEL_CONTENTS, unlockedContents, selectedContent } from '../src/level-data.js'
import {
  EXP_PER_LEVEL, randomDistance, randomRideMinutes, createPlayer,
  arrive, nextDrive, unlockTaxiTime, startTaxiRide, tickTaxiRide,
  rideDistanceKm, rideProgress, switchContent, availableTaxiUpgrades, TAXI_UPGRADES
} from '../src/player.js'

test('미해금 시 3~10km 랜덤 배정과 즉시 도착, 경험치 1 증가', () => {
  assert.equal(randomDistance(()=>0), 3)
  assert.equal(randomDistance(()=>0.999999), 10)
  const beginning=createPlayer(()=>0)
  assert.equal(beginning.experience, 1)
  assert.equal(beginning.timeUnlocked, false)
  assert.equal(beginning.distanceKm, 3)
  assert.equal(beginning.tripsCompleted, 0)
  const arrived=startTaxiRide(beginning,1000)
  assert.equal(arrived.experience, 2)
  assert.equal(arrived.tripsCompleted, 1)
  assert.equal(arrived.arrived, true)
  assert.equal(startTaxiRide(arrived,2000),arrived)
  const next=nextDrive(arrived,()=>0.999999)
  assert.equal(next.distanceKm,10)
  assert.equal(next.experience,2)
  assert.equal(next.arrived,false)
})

test('시간 해금은 첫 회 즉시 적용, 이후 4~12분 운행', () => {
  assert.equal(randomRideMinutes(()=>0), 4)
  assert.equal(randomRideMinutes(()=>0.9999999), 12)
  const before=createPlayer(()=>0)
  assert.equal(unlockTaxiTime(before,()=>0), before)
  const upgraded=unlockTaxiTime({...before,tripsCompleted:10},()=>0)
  assert.equal(upgraded.timeUnlocked,true)
  assert.equal(upgraded.distanceKm,null)
  assert.equal(upgraded.durationMinutes,4)
  assert.equal(upgraded.experience,1)
  assert.equal(unlockTaxiTime(upgraded),upgraded)
  assert.equal(arrive(upgraded),upgraded)
  const started=startTaxiRide(upgraded,1000)
  assert.equal(started.startedAtMs,1000)
  assert.equal(startTaxiRide(started,3000),started)
  assert.equal(tickTaxiRide(started,240999),started)
  const arrived=tickTaxiRide(started,241000)
  assert.equal(arrived.arrived,true)
  assert.equal(arrived.experience,2)
  assert.equal(tickTaxiRide(arrived,300000),arrived)
  assert.equal(arrived.tripsCompleted, 11)
  const next=nextDrive(arrived,()=>0.9999999)
  assert.equal(next.durationMinutes,12)
  assert.equal(next.startedAtMs,null)
  assert.equal(next.timeUnlocked,true)
})

test('50km/h 가속·정속·감속이 시간에 따른 실제 거리로 적분된다', () => {
  const all=rideDistanceKm(240,240)
  assert.ok(Math.abs(all - 50*(240-15)/3600)<1e-9)
  assert.equal(rideDistanceKm(240,0),0)
  assert.ok(rideDistanceKm(240,10)<rideDistanceKm(240,20))
  assert.ok(rideDistanceKm(240,240)>rideDistanceKm(240,230))
  assert.ok(rideDistanceKm(240,120)>0)
  const p=rideProgress({...unlockTaxiTime({...createPlayer(()=>0),tripsCompleted:10},()=>0),startedAtMs:500},120500)
  assert.equal(p.remainingSeconds,120)
  assert.ok(Math.abs(p.distanceKm-p.totalKm/2)<1e-9)
})

test('경험치 1000마다 다음 레벨 데이터와 무관하게 레벨 상승', () => {
  assert.equal(EXP_PER_LEVEL,1000)
  let state=createPlayer(()=>0)
  for(let i=0;i<2999;i++) {
    state=arrive(state)
    if(i!==2998) state=nextDrive(state,()=>0)
  }
  assert.equal(state.experience,3000)
  assert.equal(state.level,4)
  assert.equal(selectedContent(state.contentId,state.level)?.id,'taxi')
  assert.deepEqual(unlockedContents(state.level).map(x=>x.id),['taxi'])
  assert.deepEqual(Object.keys(LEVEL_CONTENTS),['1'])
})

test('콘텐츠 변경은 시간 업그레이드까지 폐기, 레벨만 유지', () => {
  const data={1:{id:'taxi',title:'택시 운전'},2:{id:'other',title:'신규 콘텐츠'}}
  const state={...unlockTaxiTime({...createPlayer(()=>0),tripsCompleted:10},()=>0),level:5,experience:777,startedAtMs:500}
  const other=switchContent(state,'other',()=>0,data)
  assert.deepEqual(other,{level:5,experience:1,contentId:'other',tripsCompleted:0,distanceKm:null,durationMinutes:null,timeUnlocked:false,startedAtMs:null,arrived:false})
  assert.deepEqual(switchContent(other,'taxi',()=>0,data),{...createPlayer(()=>0),level:5})
  assert.equal(switchContent(state,'taxi',()=>0,data),state)
  assert.equal(switchContent(state,'unavailable',()=>0,data),state)
})

test('자동 등장: 운행 완료 10·15·20·25회, 자동 해금은 하지 않음', () => {
  assert.deepEqual(TAXI_UPGRADES.map(x=>[x.id,x.requiredRides]),[
    ['time',10],['funds',15],['surcharge',20],['auto',25]
  ])
  const base=createPlayer(()=>0)
  const names=n=>availableTaxiUpgrades({...base,tripsCompleted:n}).map(x=>x.id)
  assert.deepEqual(names(0),[])
  assert.deepEqual(names(9),[])
  assert.deepEqual(names(10),['time'])
  assert.deepEqual(names(14),['time'])
  assert.deepEqual(names(15),['time','funds'])
  assert.deepEqual(names(19),['time','funds'])
  assert.deepEqual(names(20),['time','funds','surcharge'])
  assert.deepEqual(names(24),['time','funds','surcharge'])
  assert.deepEqual(names(25),['time','funds','surcharge','auto'])
  assert.deepEqual(names(999),['time','funds','surcharge','auto'])
  assert.equal(base.timeUnlocked,false)
  assert.equal(unlockTaxiTime({...base,tripsCompleted:9},()=>0).timeUnlocked,false)
  assert.equal(unlockTaxiTime({...base,tripsCompleted:10},()=>0).timeUnlocked,true)
})

test('실제 도착만 횟수 +1, 콘텐츠 변경하면 택시 업그레이드 등장 상태 초기화', () => {
  let state=createPlayer(()=>0)
  for(let i=0;i<10;i++) {
    state=startTaxiRide(state)
    if(i<9) state=nextDrive(state,()=>0)
  }
  assert.equal(state.tripsCompleted,10)
  assert.equal(state.experience,11)
  assert.deepEqual(availableTaxiUpgrades(state).map(x=>x.id),['time'])
  const data={1:{id:'taxi',title:'택시'},2:{id:'new',title:'신규'}}
  const switched=switchContent({...state,level:2},'new',()=>0,data)
  assert.equal(switched.tripsCompleted,0)
  assert.deepEqual(availableTaxiUpgrades(switched),[])
  const returned=switchContent(switched,'taxi',()=>0,data)
  assert.equal(returned.tripsCompleted,0)
  assert.equal(returned.level,2)
  assert.equal(returned.timeUnlocked,false)
})
