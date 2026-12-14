// Taxi is the first business operated within the broader MYON management game.
const MIN_RIDE_MINUTES=4
const MAX_RIDE_MINUTES=12
const CITY_SPEED_KMH=50
const RAMP_SECONDS=15
const BASE_FARE_WON=4800
const BASE_DISTANCE_METERS=1600
const EXTRA_DISTANCE_METERS=131
const EXTRA_FARE_WON=100
const randomRideMinutes=(random=Math.random)=>{
  const n=Number(random())
  const u=Number.isFinite(n)?Math.max(0,Math.min(n,.999999999)):0
  return MIN_RIDE_MINUTES+Math.floor(u*(MAX_RIDE_MINUTES-MIN_RIDE_MINUTES+1))
}
export function rideDistanceKm(totalSeconds, elapsedSeconds, rampSeconds = RAMP_SECONDS) {
  if (!(totalSeconds > 0)) return 0
  const r = Math.min(Math.max(0, rampSeconds), totalSeconds / 2)
  const t = Math.min(Math.max(0, elapsedSeconds), totalSeconds)
  const v = CITY_SPEED_KMH / 3600
  if (r === 0) return v * t
  if (t < r) return v * t * t / (2 * r)
  if (t <= totalSeconds - r) return v * (t - r / 2)
  return v * (totalSeconds - r) - v * (totalSeconds - t) ** 2 / (2 * r)
}

function taxiFareWon(distanceKm,surchargeUnlocked=false){
  if(!surchargeUnlocked)return BASE_FARE_WON
  const extraMeters=Math.max(0,distanceKm*1000-BASE_DISTANCE_METERS)
  const units=Math.floor((extraMeters+1e-7)/EXTRA_DISTANCE_METERS)
  return BASE_FARE_WON+units*EXTRA_FARE_WON
}
import { createLotteryState, advanceLottery } from './lottery.js'

// Trial balance values are deliberately kept in one module for later tuning.
export const VEHICLE_PRICE_WON = 25_000_000
export const DAY_MS = 86_400_000
export const OUTSOURCE_INITIAL_SECONDS = 600
export const VEHICLE_INITIAL_LIMIT = 10
const RUNNING_COST_RATE = 0.10

export const MANAGEMENT_UPGRADES = Object.freeze([
  { id:'outsourceRate', title:'외주 수익률', group:'mission', base:100_000, growth:1.3, minutes:5, max:30, effect:'+1%p · 최대 50%' },
  { id:'municipalityBonus', title:'지자체 보상', group:'mission', base:1_000_000, growth:1.5, minutes:30, max:Infinity, effect:'+1%p · 무제한' },
  { id:'outsourceInterval', title:'외주 등장 단축', group:'mission', base:300_000, growth:1.3, minutes:10, max:30, effect:'-10초 · 최소 5분' },
  { id:'outsourceAuto', title:'외주 자동수락', group:'mission', base:2_000_000, growth:1, minutes:60, max:1, effect:'자동수락 해금' },
  { id:'subsidyDecrease', title:'시지원금 감소', group:'vehicle', base:500_000, growth:1.3, minutes:15, max:100, effect:'지원 -1%p / 수익 +1%p / 부담 +1%p' },
  { id:'purchaseCooldown', title:'차량 구매시간 단축', group:'vehicle', base:300_000, growth:1.3, minutes:15, max:24, effect:'-1시간 · 최종 즉시' },
  { id:'fleetLimit', title:'차량 보유 한도', group:'vehicle', base:2_500_000, growth:1.3, minutes:30, max:Infinity, effect:'+10대 · 무제한' },
  { id:'maintenanceUnlock', title:'차량 정비', group:'maintenance', base:300_000, growth:1, minutes:20, max:1, effect:'내구도 관리 기능 해금' },
  { id:'repairUnlock', title:'차량 수리', group:'maintenance', base:500_000, growth:1, minutes:30, max:1, effect:'차량 내구도 수리 해금' },
  { id:'usedCarUnlock', title:'중고차 매장', group:'maintenance', base:3_000_000, growth:1, minutes:120, max:1, effect:'50~80% 가격·내구도 차량 등장' },
  { id:'resaleRate', title:'차량 매각 수익', group:'maintenance', base:400_000, growth:1.3, minutes:15, max:30, effect:'+1%p · 최대 80%' },
  { id:'durabilityInterval', title:'내구도 감소 주기', group:'maintenance', base:1_000_000, growth:1.4, minutes:30, max:40, effect:'+10회 · 최대 500회' },
  { id:'durabilityLoss', title:'내구도 감소량', group:'maintenance', base:20_000_000, growth:2, minutes:180, max:9, effect:'-1 · 최소 1 · 고비용' }
])

const integer = (min,max,random) => min + Math.floor(Math.min(.999999999,Math.max(0,Number(random())||0))*(max-min+1))
const minuteMs = n => n * 60_000
const levelOf = (m,id) => m.upgrades[id] ?? 0
export const fleetLimit = m => VEHICLE_INITIAL_LIMIT + levelOf(m,'fleetLimit') * 10
export const outsourceRate = m => 20 + levelOf(m,'outsourceRate')
export const missionIntervalMs = m => (OUTSOURCE_INITIAL_SECONDS-levelOf(m,'outsourceInterval')*10)*1000
export const purchaseCooldownMs = m => Math.max(0,24-levelOf(m,'purchaseCooldown'))*3_600_000

export function managementUpgradeQuote(m,id) {
  const cfg=MANAGEMENT_UPGRADES.find(item=>item.id===id)
  if(!cfg) return null
  const level=levelOf(m,id)
  if(level>=cfg.max) return { ...cfg, level, complete:true }
  const amount=Math.round(cfg.base*cfg.growth**level)
  const costWon=Number.isSafeInteger(amount) ? amount : Infinity
  const durationMs=minuteMs(Math.min(360,cfg.minutes+level*5))
  return { ...cfg, level, complete:false, costWon, durationMs }
}

function offer(random=Math.random) {
  return { grossWon:integer(5,12,random)*100_000, durationMs:minuteMs(integer(3,8,random)) }
}
function usedOffer(random=Math.random) {
  return { priceWon:Math.floor(VEHICLE_PRICE_WON*integer(50,80,random)/100),
    durability:integer(50,80,random)*10 }
}

export function createManagementPlayer(nowMs=Date.now(),random=Math.random) {
  return {
    contentId:'management',
    management:{
      funds:0, earnedTotal:0, vehicles:[], nextVehicleId:1, nextPurchaseAtMs:0,
      upgrades:{}, upgradeInProgress:null,
      missionOffer:offer(random), missionOfferAtMs:nowMs,
      nextMissionAtMs:null, missions:[], nextMissionId:1, autoSinceMs:null,
      usedListing:null, lottery:createLotteryState()
    }
  }
}

function nextVehicle(m,price,subsidy,own,condition,nowMs,random) {
  return {
    id:m.nextVehicleId, purchasePriceWon:price,
    subsidyWon:subsidy, ownPaidWon:own, repaidWon:0,
    acquiredAtMs:nowMs, tripsCompleted:0, durability:condition, maxDurability:condition,
    durationMinutes:randomRideMinutes(random), startedAtMs:nowMs, earnedWon:0
  }
}

export function buyManagementVehicle(player,kind,nowMs=Date.now(),random=Math.random) {
  if(player.contentId!=='management') return player
  const m=player.management
  if(m.vehicles.length>=fleetLimit(m) || nowMs<m.nextPurchaseAtMs) return player
  const isUsed=kind==='used'
  if(isUsed && (levelOf(m,'usedCarUnlock')===0 || !m.usedListing)) return player
  if(kind!=='new' && !isUsed) return player
  const price=isUsed ? m.usedListing.priceWon : VEHICLE_PRICE_WON
  const own=isUsed ? price : Math.floor(price*levelOf(m,'subsidyDecrease')/100)
  const subsidy=price-own
  const condition=isUsed ? m.usedListing.durability : 1000
  if(m.funds<own) return player
  const vehicle=nextVehicle(m,price,subsidy,own,condition,nowMs,random)
  return { ...player,management:{
    ...m, funds:m.funds-own, nextVehicleId:m.nextVehicleId+1,
    nextPurchaseAtMs:nowMs+purchaseCooldownMs(m),
    vehicles:[...m.vehicles,vehicle],
    usedListing:isUsed ? usedOffer(random) : m.usedListing
  }}
}

export function vehicleSellQuote(vehicle,m,nowMs=Date.now()) {
  const wait=vehicle.subsidyWon>0 ? Math.max(0,vehicle.acquiredAtMs+7*DAY_MS-nowMs):0
  const rate=50+levelOf(m,'resaleRate')
  const proceedsWon=Math.floor((vehicle.ownPaidWon+vehicle.repaidWon)*rate/100)
  return { waitMs:wait, proceedsWon, rate }
}

export function sellManagementVehicle(player,id,nowMs=Date.now()) {
  if(player.contentId!=='management') return player
  const m=player.management
  const target=m.vehicles.find(v=>v.id===id)
  if(!target) return player
  const q=vehicleSellQuote(target,m,nowMs)
  if(q.waitMs>0) return player
  return {...player,management:{...m,funds:m.funds+q.proceedsWon,
    vehicles:m.vehicles.filter(v=>v.id!==id)}}
}

export function repairManagementVehicle(player,id) {
  if(player.contentId!=='management') return player
  const m=player.management
  if(!levelOf(m,'repairUnlock')) return player
  const v=m.vehicles.find(v=>v.id===id)
  if(!v || v.maxDurability<=1 || v.durability===v.maxDurability) return player
  const costWon=Math.round(v.purchasePriceWon*0.01)
  if(m.funds<costWon) return player
  const nextMax=v.maxDurability-1
  return {...player,management:{...m,funds:m.funds-costWon,
    vehicles:m.vehicles.map(x=>x.id===id ? {...x,maxDurability:nextMax,
      durability:nextMax,startedAtMs:x.durability===0?Date.now():x.startedAtMs}:x)}}
}

export function acceptManagementMission(player,nowMs=Date.now()) {
  if(player.contentId!=='management') return player
  const m=player.management
  if(!m.missionOffer) return player
  const mission={id:m.nextMissionId,grossWon:m.missionOffer.grossWon,
    dueAtMs:nowMs+m.missionOffer.durationMs}
  return {...player,management:{...m,missionOffer:null,missionOfferAtMs:null,
    nextMissionAtMs:nowMs+missionIntervalMs(m),nextMissionId:m.nextMissionId+1,
    missions:[...m.missions,mission]}}
}

export function startManagementUpgrade(player,id,nowMs=Date.now()) {
  if(player.contentId!=='management') return player
  const m=player.management
  if(m.upgradeInProgress) return player
  const q=managementUpgradeQuote(m,id)
  if(!q || q.complete || !Number.isSafeInteger(q.costWon) || m.funds<q.costWon) return player
  if(id==='municipalityBonus' && levelOf(m,'outsourceRate')<30) return player
  if(id==='repairUnlock' && !levelOf(m,'maintenanceUnlock')) return player
  return {...player,management:{...m,funds:m.funds-q.costWon,
    upgradeInProgress:{id,doneAtMs:nowMs+q.durationMs}}}
}

export function advanceManagement(player,nowMs=Date.now(),random=Math.random) {
  if(player.contentId!=='management') return player
  const current=player.management
  const m={...current,vehicles:current.vehicles.map(v=>({...v})),
    missions:current.missions.map(job=>({...job})),upgrades:{...current.upgrades}}
  let changed=false
  for(let steps=0;steps<2000;steps++){
    let event=null
    const candidate=(type,time,idx=-1)=>{
      if(time!==null && time!==undefined && time<=nowMs &&
        (!event || time<event.time)) event={type,time,idx}
    }
    for(let i=0;i<m.vehicles.length;i++){
      const v=m.vehicles[i]
      if(v.startedAtMs!==null && v.durability>0)
        candidate('ride',v.startedAtMs+minuteMs(v.durationMinutes),i)
    }
    for(let i=0;i<m.missions.length;i++) candidate('missionDone',m.missions[i].dueAtMs,i)
    if(m.nextMissionAtMs!==null) candidate('missionOffer',m.nextMissionAtMs)
    if(m.upgradeInProgress) candidate('upgrade',m.upgradeInProgress.doneAtMs)
    if(m.missionOffer && levelOf(m,'outsourceAuto')>0)
      candidate('autoAccept',Math.max(m.missionOfferAtMs??nowMs,m.autoSinceMs??nowMs))
    if(!event) break
    changed=true
    if(event.type==='ride'){
      const v=m.vehicles[event.idx]
      const distance=rideDistanceKm(v.durationMinutes*60,v.durationMinutes*60)
      const fare=taxiFareWon(distance,true)
      const net=fare-Math.floor(fare*RUNNING_COST_RATE)
      const share=Math.min(100,1+levelOf(m,'subsidyDecrease'))
      const companyCut=Math.floor(net*share/100)
      const repayment=Math.min(v.subsidyWon-v.repaidWon,net-companyCut)
      const retained=net-repayment
      v.repaidWon+=repayment
      v.earnedWon+=retained
      m.funds+=retained
      m.earnedTotal+=retained
      v.tripsCompleted++
      const interval=100+levelOf(m,'durabilityInterval')*10
      if(v.tripsCompleted%interval===0)
        v.durability=Math.max(0,v.durability-(10-levelOf(m,'durabilityLoss')))
      v.startedAtMs=v.durability>0?event.time:null
      v.durationMinutes=randomRideMinutes(random)
    }else if(event.type==='missionDone'){
      const mission=m.missions.splice(event.idx,1)[0]
      const rate=outsourceRate(m)+levelOf(m,'municipalityBonus')
      const earned=Math.floor(mission.grossWon*rate/100)
      m.funds+=earned
      m.earnedTotal+=earned
    }else if(event.type==='missionOffer'){
      m.missionOffer=offer(random)
      m.missionOfferAtMs=event.time
      m.nextMissionAtMs=null
    }else if(event.type==='upgrade'){
      const id=m.upgradeInProgress.id
      m.upgrades[id]=levelOf(m,id)+1
      m.upgradeInProgress=null
      if(id==='usedCarUnlock') m.usedListing=usedOffer(random)
      if(id==='outsourceAuto') m.autoSinceMs=event.time
    }else if(event.type==='autoAccept'){
      const picked=m.missionOffer
      m.missions.push({id:m.nextMissionId,grossWon:picked.grossWon,
        dueAtMs:event.time+picked.durationMs})
      m.nextMissionId++
      m.missionOffer=null
      m.missionOfferAtMs=null
      m.nextMissionAtMs=event.time+missionIntervalMs(m)
    }
  }
  const advanced = changed ? {...player,management:m} : player
  return advanceLottery(advanced,nowMs)
}
