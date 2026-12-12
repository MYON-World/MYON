import test from 'node:test'
import assert from 'node:assert/strict'
import { LEVEL_CONTENTS, unlockedContents, selectedContent } from '../src/level-data.js'
import { selectableContents, chooseLevelContent } from '../src/content-selection.js'
import {
  EXP_PER_LEVEL, TAXI_UPGRADES, BASE_FARE_WON, randomDistance, randomRideMinutes,
  createPlayer, arrive, nextDrive, unlockTaxiTime, startTaxiRide, tickTaxiRide,
  rideDistanceKm, rideProgress, switchContent, availableTaxiUpgrades,
  taxiFareWon, canStartTaxiUpgrade, upgradeBlockReason, startTaxiUpgrade,
  upgradeRemainingSeconds, tickTaxiUpgrade, advanceTaxi,
  buyTaxiGrowth, taxiGrowthPrice, TAXI_GROWTH_DEFAULTS
} from '../src/player.js'

const eligible = (experience, random = () => 0) => ({ ...createPlayer(random), experience })

test('initial taxi: 3~10 km, immediate arrival, no fare, EXP +1', () => {
  assert.equal(randomDistance(()=>0),3)
  assert.equal(randomDistance(()=>0.99999),10)
  const first=createPlayer(()=>0)
  assert.equal(first.experience,1)
  assert.equal(first.taxiFunds,0)
  assert.equal(first.timeUnlocked,false)
  const finished=startTaxiRide(first,1000)
  assert.equal(finished.arrived,true)
  assert.equal(finished.experience,2)
  assert.equal(finished.lastFareWon,0)
  assert.equal(startTaxiRide(finished,2000),finished)
  const next=nextDrive(finished,()=>0.9999)
  assert.equal(next.distanceKm,10)
  assert.equal(next.arrived,false)
})

test('upgrade appearance follows EXP, not player level', () => {
  assert.deepEqual(TAXI_UPGRADES.map(x=>[x.id,x.requiredExp,x.costWon,x.durationSeconds]),[
    ['time',10,0,0],['funds',15,0,60],
    ['surcharge',20,12000,120],['auto',25,30000,300]
  ])
  const names=n=>availableTaxiUpgrades(eligible(n)).map(x=>x.id)
  for (const [experience,expected] of [
    [0,[]],[9,[]],[10,['time']],[14,['time']],
    [15,['time','funds']],[19,['time','funds']],
    [20,['time','funds','surcharge']],[24,['time','funds','surcharge']],
    [25,['time','funds','surcharge','auto']]
  ]) assert.deepEqual(names(experience),expected)
  assert.equal(canStartTaxiUpgrade(eligible(9),'time'),false)
  assert.equal(canStartTaxiUpgrade(eligible(10),'time'),true)
})

test('time unlock is immediate, preserves arrival, and switches to 4~12 min rides', () => {
  assert.equal(randomRideMinutes(()=>0),4)
  assert.equal(randomRideMinutes(()=>0.99999),12)
  assert.equal(unlockTaxiTime(eligible(9),()=>0).timeUnlocked,false)
  const afterTen={...eligible(10),arrived:true}
  const timed=unlockTaxiTime(afterTen,()=>0)
  assert.equal(timed.arrived,true)
  assert.equal(timed.timeUnlocked,true)
  assert.equal(timed.distanceKm,null)
  assert.equal(timed.durationMinutes,4)
  assert.equal(timed.experience,10)
  const newRide=nextDrive(timed,()=>0)
  const started=startTaxiRide(newRide,1000)
  assert.equal(started.startedAtMs,1000)
  assert.equal(tickTaxiRide(started,240999),started)
  const done=tickTaxiRide(started,241000)
  assert.equal(done.arrived,true)
  assert.equal(done.experience,11)
  assert.equal(done.lastFareWon,0)
  assert.equal(tickTaxiRide(done,300000),done)
})

test('funds unlock: free, 1 min, earlier time upgrade required, can drive while waiting', () => {
  const before=eligible(15)
  assert.equal(upgradeBlockReason(before,'funds'),'이전 업그레이드 해금 필요')
  let state=unlockTaxiTime(before,()=>0)
  assert.equal(canStartTaxiUpgrade(state,'funds'),true)
  state=startTaxiUpgrade(state,'funds',1000)
  assert.equal(state.taxiFunds,0)
  assert.equal(state.fundsUnlocked,false)
  assert.equal(upgradeRemainingSeconds(state,1000),60)
  assert.equal(upgradeRemainingSeconds(state,30999),31)
  assert.equal(tickTaxiUpgrade(state,60999),state)
  const driving=startTaxiRide(state,2000)
  assert.equal(driving.startedAtMs,2000)
  state=tickTaxiUpgrade(driving,61000)
  assert.equal(state.fundsUnlocked,true)
  assert.equal(state.upgradeInProgress,null)
  assert.equal(state.startedAtMs,2000)
  const arrived=tickTaxiRide(state,242000)
  assert.equal(arrived.taxiFunds,BASE_FARE_WON * 0.9)
  assert.equal(arrived.lastMaintenanceWon,480)
  assert.equal(arrived.lastNetWon,4320)
  assert.equal(arrived.lastFareWon,4800)
})

test('surcharge: 12000 won / 2 min, and base tariff + 100 won per 131 m beyond 1.6 km', () => {
  assert.equal(taxiFareWon(0,false),4800)
  assert.equal(taxiFareWon(9,false),4800)
  assert.equal(taxiFareWon(1.6,true),4800)
  assert.equal(taxiFareWon(1.730,true),4800)
  assert.equal(taxiFareWon(1.731,true),4900)
  assert.equal(taxiFareWon(3.125,true),5900)
  assert.equal(taxiFareWon(6.458333333333333,true),8500)
  let state={...eligible(20),timeUnlocked:true,fundsUnlocked:true,taxiFunds:10000}
  assert.equal(canStartTaxiUpgrade(state,'surcharge'),false)
  assert.equal(upgradeBlockReason(state,'surcharge'),'택시 전용 자금 부족')
  state={...state,taxiFunds:24000}
  state=startTaxiUpgrade(state,'surcharge',1000)
  assert.equal(state.taxiFunds,12000)
  assert.equal(state.surchargeUnlocked,false)
  assert.equal(upgradeRemainingSeconds(state,120999),1)
  state=tickTaxiUpgrade(state,121000)
  assert.equal(state.surchargeUnlocked,true)
  assert.equal(state.taxiFunds,12000)
  const started=startTaxiRide({...state,durationMinutes:4},200000)
  const arrived=tickTaxiRide(started,440000)
  assert.equal(arrived.lastFareWon,5900)
  assert.equal(arrived.taxiFunds,17310)
  assert.equal(arrived.lastMaintenanceWon,590)
})

test('auto unlock: 30000 won / 5 min after surcharge, repeats rides and pays each once', () => {
  const base={...eligible(25),timeUnlocked:true,fundsUnlocked:true,surchargeUnlocked:true,
    taxiFunds:60000,durationMinutes:4,arrived:true}
  assert.equal(canStartTaxiUpgrade(base,'auto'),true)
  let state=startTaxiUpgrade(base,'auto',1000)
  assert.equal(state.taxiFunds,30000)
  assert.equal(state.autoUnlocked,false)
  assert.equal(tickTaxiUpgrade(state,300999),state)
  state=advanceTaxi(state,301000,()=>0)
  assert.equal(state.autoUnlocked,true)
  assert.equal(state.arrived,false)
  assert.equal(state.startedAtMs,301000)
  assert.equal(state.durationMinutes,4)
  state=advanceTaxi(state,541000,()=>0)
  assert.equal(state.experience,26)
  assert.equal(state.taxiFunds,35310)
  assert.equal(state.startedAtMs,541000)
  state=advanceTaxi(state,1021000,()=>0) // two more 4-minute trips
  assert.equal(state.taxiFunds,45930)
  assert.equal(state.experience,28)
  assert.equal(state.startedAtMs,1021000)
  assert.equal(advanceTaxi(state,1021000,()=>0),state)
})

test('start prerequisites, paid upgrades cannot overspend and cannot overlap', () => {
  const early={...eligible(25),timeUnlocked:true,fundsUnlocked:false,taxiFunds:100000}
  assert.equal(canStartTaxiUpgrade(early,'surcharge'),false)
  assert.equal(canStartTaxiUpgrade(early,'auto'),false)
  assert.equal(startTaxiUpgrade(early,'surcharge',1000),early)
  const pending=startTaxiUpgrade(early,'funds',1000)
  assert.ok(pending.upgradeInProgress)
  assert.equal(canStartTaxiUpgrade(pending,'auto'),false)
  assert.equal(startTaxiUpgrade(pending,'auto',1000),pending)
})

test('50km/h with acceleration and braking, and trip progress', () => {
  const all=rideDistanceKm(240,240)
  assert.ok(Math.abs(all-50*(240-15)/3600)<1e-9)
  assert.equal(rideDistanceKm(240,0),0)
  assert.ok(rideDistanceKm(240,10)<rideDistanceKm(240,20))
  assert.ok(rideDistanceKm(240,240)>rideDistanceKm(240,230))
  const timed=unlockTaxiTime(eligible(10),()=>0)
  const p=rideProgress({...timed,startedAtMs:500},120500)
  assert.equal(p.remainingSeconds,120)
  assert.ok(Math.abs(p.distanceKm-p.totalKm/2)<1e-9)
})

test('EXP 1000 levels up without next content; continuing taxi keeps upgrades', () => {
  assert.equal(EXP_PER_LEVEL,1000)
  let state=createPlayer(()=>0)
  for(let i=0;i<2999;i++){
    state=arrive(state)
    if(i!==2998)state=nextDrive(state,()=>0)
  }
  assert.equal(state.experience,3000)
  assert.equal(state.level,4)
  assert.equal(state.pendingLevelChoices,3)
  assert.equal(state.taxiManagementUnlocked,true)
  assert.equal(selectedContent(state.contentId,state.level)?.id,'taxi')
  assert.deepEqual(unlockedContents(state.level).map(x=>x.id),['taxi','taxi-management'])
  assert.deepEqual(Object.keys(LEVEL_CONTENTS),['1','2'])
})

test('switching starts an isolated new content session and retains global level', () => {
  const levels={1:{id:'taxi',title:'택시'},2:{id:'other',title:'신규'}}
  const developed={...eligible(25),level:7,experience:950,timeUnlocked:true,
    fundsUnlocked:true,surchargeUnlocked:true,autoUnlocked:true,
    taxiFunds:105000,upgradeInProgress:null,pendingLevelChoices:1}
  const starters={other:()=>({contentId:'other',experience:1,companyFunds:0})}
  assert.equal(switchContent(developed,'other',()=>0,levels),developed) // not implemented
  const switched=switchContent(developed,'other',()=>0,levels,starters)
  assert.equal(switched.level,7)
  assert.equal(switched.experience,1)
  assert.equal(switched.companyFunds,0)
  assert.equal(switched.pendingLevelChoices,1)
  assert.equal('taxiFunds' in switched,false)
  assert.equal('autoUnlocked' in switched,false)
  assert.equal('upgradeInProgress' in switched,false)
  const returned=switchContent(switched,'taxi',()=>0,levels)
  assert.deepEqual(returned,{...createPlayer(()=>0),level:7,pendingLevelChoices:1})
  assert.equal(switchContent(developed,'taxi',()=>0,levels,starters),developed)
})

test('EXP thresholds and progress remain valid after a level-up', () => {
  const high={...createPlayer(()=>0),level:4,experience:3001}
  assert.deepEqual(availableTaxiUpgrades(high).map(x=>x.id),['time','funds','surcharge','auto'])
  assert.equal(high.experience % EXP_PER_LEVEL,1)
  assert.equal(({...high,experience:3000}).experience % EXP_PER_LEVEL,0)
  assert.equal(availableTaxiUpgrades(createPlayer(()=>0)).length,0)
})

test('maintenance 10% of fare and additive growth bonuses, only after funds unlock', () => {
  const funded={...eligible(26),timeUnlocked:true,fundsUnlocked:true,surchargeUnlocked:true,
    comfortLevel:2,serviceLevel:1,durationMinutes:4,taxiFunds:10000}
  const arrived=tickTaxiRide(startTaxiRide(funded,1000),241000)
  assert.equal(arrived.lastFareWon,5900)
  assert.equal(arrived.lastBonusWon,800)
  assert.equal(arrived.lastMaintenanceWon,590)
  assert.equal(arrived.lastNetWon,6110)
  assert.equal(arrived.taxiFunds,16110)
  assert.equal(nextDrive(arrived,()=>0).lastNetWon,0)
  const locked={...funded,fundsUnlocked:false}
  const unpaid=tickTaxiRide(startTaxiRide(locked,1000),241000)
  assert.equal(unpaid.lastFareWon,0)
  assert.equal(unpaid.lastMaintenanceWon,0)
  assert.equal(unpaid.lastBonusWon,0)
})

test('growth buys deduct correct costs, increase bonus levels, double next costs and prevent overdraft', () => {
  let state={...eligible(26),fundsUnlocked:true,taxiFunds:400000}
  assert.equal(taxiGrowthPrice(state,'comfort'),50000)
  assert.equal(taxiGrowthPrice(state,'service'),100000)
  state=buyTaxiGrowth(state,'comfort')
  assert.equal(state.comfortLevel,1)
  assert.equal(state.taxiFunds,350000)
  assert.equal(taxiGrowthPrice(state,'comfort'),100000)
  state=buyTaxiGrowth(state,'comfort')
  assert.equal(state.comfortLevel,2)
  assert.equal(state.taxiFunds,250000)
  assert.equal(taxiGrowthPrice(state,'comfort'),200000)
  state=buyTaxiGrowth(state,'service')
  assert.equal(state.serviceLevel,1)
  assert.equal(state.taxiFunds,150000)
  assert.equal(taxiGrowthPrice(state,'service'),200000)
  assert.equal(buyTaxiGrowth(state,'service'),state)
  assert.equal(buyTaxiGrowth(state,'comfort'),state)
  assert.equal(buyTaxiGrowth({...state,fundsUnlocked:false},'service').serviceLevel,1)
})

test('vehicle replacement buys stage 2 once, preserving existing fares and speed', () => {
  const initial={...createPlayer(()=>0),fundsUnlocked:true,taxiFunds:999999}
  assert.equal(buyTaxiGrowth(initial,'replace'),initial)
  const replaced=buyTaxiGrowth({...initial,taxiFunds:1200000},'replace')
  assert.equal(replaced.vehicleTier,2)
  assert.equal(replaced.taxiFunds,200000)
  assert.equal(replaced.comfortLevel,0)
  assert.equal(replaced.serviceLevel,0)
  assert.equal(taxiGrowthPrice(replaced,'replace'),Infinity)
  assert.equal(buyTaxiGrowth(replaced,'replace'),replaced)
  assert.equal(createPlayer(()=>0).vehicleTier,TAXI_GROWTH_DEFAULTS.vehicleTier)
})

test('automatic trip catch-up applies maintenance and bonuses exactly once per arrival', () => {
  const base={...eligible(25),timeUnlocked:true,fundsUnlocked:true,surchargeUnlocked:true,
    autoUnlocked:true,comfortLevel:1,serviceLevel:1,taxiFunds:100000,
    durationMinutes:4,startedAtMs:1000}
  const done=advanceTaxi(base,721000,()=>0)
  assert.equal(done.experience,28)
  assert.equal(done.taxiFunds,117730)
  assert.equal(done.startedAtMs,721000)
})

test('level 2 choice offers only implemented content and keeps taxi state on same selection', () => {
  const catalog={1:{id:'taxi',title:'택시 운전'},2:{id:'taxi-management',title:'택시 경영'},
    3:{id:'unfinished',title:'미완성'}}
  const starters={taxi:()=>createPlayer(()=>0),
    'taxi-management':()=>({contentId:'taxi-management',experience:1,companyFunds:0})}
  assert.deepEqual(selectableContents(1,starters,catalog).map(x=>x.id),['taxi'])
  assert.deepEqual(selectableContents(2,starters,catalog).map(x=>x.id),['taxi','taxi-management'])
  assert.deepEqual(selectableContents(9,starters,catalog).map(x=>x.id),['taxi','taxi-management'])
  const advanced={...eligible(1000),level:2,pendingLevelChoices:1,
    timeUnlocked:true,fundsUnlocked:true,autoUnlocked:true,taxiManagementUnlocked:true,taxiFunds:998000,
    comfortLevel:3,vehicleTier:2,startedAtMs:12345}
  assert.equal(chooseLevelContent(advanced,'unfinished',starters,catalog),advanced)
  const kept=chooseLevelContent(advanced,'taxi',starters,catalog)
  assert.equal(kept.pendingLevelChoices,0)
  assert.deepEqual(kept,{...advanced,pendingLevelChoices:0})
  assert.equal(chooseLevelContent(kept,'taxi-management',starters,catalog),kept)
  const switched=chooseLevelContent(advanced,'taxi-management',starters,catalog)
  assert.deepEqual(switched,{contentId:'taxi-management',experience:1,companyFunds:0,
    level:2,pendingLevelChoices:0,taxiManagementUnlocked:true})
})

test('each level-up queues a separate choice, including delayed automatic trips', () => {
  const initial={...createPlayer(()=>0),level:2,experience:1999,
    pendingLevelChoices:1,timeUnlocked:true,fundsUnlocked:true,
    autoUnlocked:true,surchargeUnlocked:true,taxiFunds:300000,
    durationMinutes:4,startedAtMs:1000}
  const caughtUp=advanceTaxi(initial,481000,()=>0)
  assert.equal(caughtUp.experience,2001)
  assert.equal(caughtUp.level,3)
  assert.equal(caughtUp.pendingLevelChoices,2)
  const starters={taxi:()=>createPlayer(()=>0)}
  const once=chooseLevelContent(caughtUp,'taxi',starters)
  assert.equal(once.pendingLevelChoices,1)
  assert.equal(once.taxiFunds,caughtUp.taxiFunds)
  assert.equal(once.experience,caughtUp.experience)
  const twice=chooseLevelContent(once,'taxi',starters)
  assert.equal(twice.pendingLevelChoices,0)
  assert.equal(twice.level,3)
})

test('management choice is gated by 1000 taxi-driving EXP and survives switching', () => {
  const catalog={1:{id:'taxi',title:'택시 운전'},2:{id:'taxi-management',title:'택시 경영'}}
  const starters={taxi:()=>createPlayer(()=>0),
    'taxi-management':()=>({contentId:'taxi-management',experience:1,management:{},taxiManagementUnlocked:true})}
  let state={...createPlayer(()=>0),level:2,experience:999,pendingLevelChoices:1}
  assert.deepEqual(selectableContents(2,starters,catalog,state).map(x=>x.id),['taxi'])
  assert.equal(chooseLevelContent(state,'taxi-management',starters,catalog),state)
  state=arrive(state)
  assert.equal(state.experience,1000)
  assert.equal(state.taxiManagementUnlocked,true)
  const switched=chooseLevelContent(state,'taxi-management',starters,catalog)
  assert.equal(switched.contentId,'taxi-management')
  assert.equal(switched.taxiManagementUnlocked,true)
  const later=switchContent(switched,'taxi',()=>0,catalog,starters)
  assert.equal(later.taxiManagementUnlocked,true)
  assert.equal(later.experience,1)
})
