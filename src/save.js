// Permanent per-browser save. Read historical v1 records, migrate only in
// memory and never reset/replace a save that does not validate.
import { createManagementPlayer } from './management.js'
import { LOTTERY_RANKS, createLotteryState } from './lottery.js'
export const SAVE_DB_NAME='myon-world-player'
export const SAVE_STORE='saves'
export const SAVE_KEY='main-v1'
export const SAVE_VERSION=1

const validMoney=v=>Number.isSafeInteger(v)&&v>=0
const validTimestamp=v=>v===null||(Number.isFinite(v)&&v>=0)
const validDistance=v=>v===null||(Number.isSafeInteger(v)&&v>=3&&v<=10)
const validDuration=v=>v===null||(Number.isSafeInteger(v)&&v>=4&&v<=12)
const validLegacy=v=>
  (v.level===undefined||(Number.isSafeInteger(v.level)&&v.level>=1)) &&
  (v.experience===undefined||(Number.isSafeInteger(v.experience)&&v.experience>=1)) &&
  (v.pendingLevelChoices===undefined||
    (Number.isSafeInteger(v.pendingLevelChoices)&&v.pendingLevelChoices>=0))

// Only management data is stored after migration. Historical driver records are
// validated on load, then excluded from the new snapshot.
export function snapshotPlayerForSave(player) {
  if(!player || player.contentId!=='management' || !player.management)
    throw new Error('Only a management player can be saved')
  return JSON.parse(JSON.stringify({
    contentId:'management',
    management:{
      ...player.management,
      lottery:player.management.lottery??createLotteryState()
    }
  }))
}

function validMode(player) {
  if(!player || typeof player!=='object' || Array.isArray(player) || !validLegacy(player)) return false
  if(!['taxi','taxi-management','management'].includes(player.contentId)) return false
  if(player.taxiManagementUnlocked!==undefined && typeof player.taxiManagementUnlocked!=='boolean') return false
  if(player.contentId==='taxi') {
    if(player.ridesCompleted!==undefined && (!Number.isSafeInteger(player.ridesCompleted)||player.ridesCompleted<0)) return false
    if(!validDistance(player.distanceKm)||!validDuration(player.durationMinutes))return false
    if(!validMoney(player.taxiFunds)||!validMoney(player.lastFareWon))return false
    for(const key of ['comfortLevel','serviceLevel','lastMaintenanceWon','lastBonusWon','lastNetWon']){
      if(player[key]!==undefined&&!validMoney(player[key]))return false
    }
    if(player.vehicleTier!==undefined && ![1,2].includes(player.vehicleTier))return false
    if(!validTimestamp(player.startedAtMs)||typeof player.arrived!=='boolean')return false
    for(const key of ['timeUnlocked','fundsUnlocked','surchargeUnlocked','autoUnlocked']){
      if(typeof player[key]!=='boolean')return false
    }
    if(player.upgradeInProgress!==null){
      const up=player.upgradeInProgress
      if(!up||!['funds','surcharge','auto','management'].includes(up.id)||
        !Number.isFinite(up.startedAtMs)||up.startedAtMs<0)return false
    }
    return true
  }
  const m=player.management
  if(!m||typeof m!=='object'||!validMoney(m.funds)||!validMoney(m.earnedTotal)||
    !Array.isArray(m.vehicles)||!Array.isArray(m.missions)||
    !Number.isSafeInteger(m.nextVehicleId)||m.nextVehicleId<1||
    !Number.isSafeInteger(m.nextMissionId)||m.nextMissionId<1||
    !validTimestamp(m.nextPurchaseAtMs)||!validTimestamp(m.nextMissionAtMs)||
    !m.upgrades||typeof m.upgrades!=='object')return false
  for(const car of m.vehicles) {
    if(!Number.isSafeInteger(car.id)||car.id<1||
      !validMoney(car.purchasePriceWon)||!validMoney(car.ownPaidWon)||
      !validMoney(car.subsidyWon)||!validMoney(car.repaidWon)||
      car.repaidWon>car.subsidyWon||
      !validMoney(car.earnedWon)||!Number.isSafeInteger(car.tripsCompleted)||
      car.tripsCompleted<0||!Number.isSafeInteger(car.durability)||
      !Number.isSafeInteger(car.maxDurability)||
      car.durability<0||car.durability>car.maxDurability||car.maxDurability>1000||
      car.maxDurability<1||!validDuration(car.durationMinutes)||
      !validTimestamp(car.startedAtMs)||!validTimestamp(car.acquiredAtMs))return false
  }
  for(const job of m.missions) {
    if(!Number.isSafeInteger(job.id)||!validMoney(job.grossWon)||
      !Number.isFinite(job.dueAtMs)||job.dueAtMs<0)return false
  }
  if(m.missionOffer&&(!validMoney(m.missionOffer.grossWon)||
    !Number.isFinite(m.missionOffer.durationMs)||m.missionOffer.durationMs<=0))return false
  if(m.upgradeInProgress&&(typeof m.upgradeInProgress.id!=='string'||
    !Number.isFinite(m.upgradeInProgress.doneAtMs)))return false
  if(m.usedListing&&(!validMoney(m.usedListing.priceWon)||
    !Number.isSafeInteger(m.usedListing.durability)))return false
  for(const count of Object.values(m.upgrades)) {
    if(!Number.isSafeInteger(count)||count<0)return false
  }
  if(m.lottery!==undefined) {
    if(!m.lottery || typeof m.lottery!=='object' || Array.isArray(m.lottery) ||
      !Array.isArray(m.lottery.tickets))return false
    const rounds=new Set()
    for(const ticket of m.lottery.tickets) {
      if(!ticket || typeof ticket!=='object' ||
        !Number.isSafeInteger(ticket.drawAtMs)||ticket.drawAtMs<0||
        !Number.isSafeInteger(ticket.purchasedAtMs)||ticket.purchasedAtMs<0||
        ticket.purchasedAtMs>=ticket.drawAtMs ||
        !Number.isSafeInteger(ticket.seed)||ticket.seed<0||ticket.seed>0xffffffff||
        !Number.isSafeInteger(ticket.paidInstallments)||ticket.paidInstallments<0||
        !validMoney(ticket.paidWon)||rounds.has(ticket.drawAtMs))return false
      rounds.add(ticket.drawAtMs)
      if(ticket.rank===null) {
        if(ticket.paidInstallments!==0 || ticket.paidWon!==0)return false
      } else {
        const prize=LOTTERY_RANKS.find(x=>x.rank===ticket.rank)
        if(!prize || ticket.paidInstallments>prize.installments ||
          ticket.paidWon!==prize.amountWon*ticket.paidInstallments)return false
      }
    }
  }
  return true
}

// Old v1 driver and taxi-management state must be valid before any conversion.
function validLegacySavedPlayer(player) {
  if(!validMode(player) || !['taxi','taxi-management'].includes(player.contentId))return false
  const store=player.savedContents??{}
  if(!store || typeof store!=='object' || Array.isArray(store))return false
  for(const [key,state] of Object.entries(store)){
    if(!['taxi','taxi-management'].includes(key) || key===player.contentId ||
      !validMode(state)||state.contentId!==key||
      state.savedContents!==undefined) return false
  }
  if(player.contentId==='taxi-management' && player.taxiManagementUnlocked===false)return false
  return true
}

export function validSavedPlayer(player) {
  return !!player && player.contentId==='management' &&
    Object.keys(player).length===2 &&
    Object.prototype.hasOwnProperty.call(player,'management') &&
    validMode(player)
}

function migrateHistoricalSave(player,nowMs=Date.now()) {
  const company=player.contentId==='taxi-management'
    ? player : player.savedContents?.['taxi-management']
  return snapshotPlayerForSave(company
    ? {contentId:'management',management:company.management}
    : createManagementPlayer(nowMs))
}

function openSaveDatabase(idb) {
  if(!idb||typeof idb.open!=='function')return Promise.reject(new Error('IndexedDB unavailable'))
  return new Promise((resolve,reject)=>{
    const request=idb.open(SAVE_DB_NAME,1)
    request.onupgradeneeded=()=>{
      if(!request.result.objectStoreNames.contains(SAVE_STORE))request.result.createObjectStore(SAVE_STORE)
    }
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error||new Error('Save database open failed'))
    request.onblocked=()=>reject(new Error('Save database is blocked'))
  })
}

export async function loadPlayerSave(idb=globalThis.indexedDB) {
  const db=await openSaveDatabase(idb)
  try{
    const record=await new Promise((resolve,reject)=>{
      const tx=db.transaction(SAVE_STORE,'readonly')
      const request=tx.objectStore(SAVE_STORE).get(SAVE_KEY)
      let value
      request.onsuccess=()=>{value=request.result}
      request.onerror=()=>reject(request.error||new Error('Save read failed'))
      tx.oncomplete=()=>resolve(value)
      tx.onerror=()=>reject(tx.error||new Error('Save read transaction failed'))
      tx.onabort=()=>reject(new Error('Save read aborted'))
    })
    if(record===undefined)return null
    if(record?.version!==SAVE_VERSION)
      throw new Error('Saved game version is invalid; original data was not overwritten')
    if(validSavedPlayer(record.player))return snapshotPlayerForSave(record.player)
    if(validLegacySavedPlayer(record.player))return migrateHistoricalSave(record.player)
    throw new Error('Saved game format is invalid; original data was not overwritten')
  }finally{db.close()}
}

export async function persistPlayerSave(player,idb=globalThis.indexedDB) {
  const snapshot=snapshotPlayerForSave(player)
  if(!validSavedPlayer(snapshot))throw new Error('Invalid player data was not saved')
  const db=await openSaveDatabase(idb)
  try{
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(SAVE_STORE,'readwrite')
      const request=tx.objectStore(SAVE_STORE).put({
        version:SAVE_VERSION,updatedAtMs:Date.now(),player:snapshot
      },SAVE_KEY)
      request.onerror=()=>reject(request.error||new Error('Save write failed'))
      tx.oncomplete=resolve
      tx.onerror=()=>reject(tx.error||new Error('Save write transaction failed'))
      tx.onabort=()=>reject(new Error('Save write aborted'))
    })
  }finally{db.close()}
}
