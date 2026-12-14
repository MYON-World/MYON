import test from 'node:test'
import assert from 'node:assert/strict'
import { reactive } from 'vue'
import { createManagementPlayer, buyManagementVehicle, advanceManagement } from '../src/management.js'
import { buyLotteryTicket, advanceLottery } from '../src/lottery.js'
import { SAVE_DB_NAME, SAVE_KEY, validSavedPlayer, loadPlayerSave, persistPlayerSave, snapshotPlayerForSave } from '../src/save.js'

// Minimal IndexedDB transaction mock; transaction completion, not the request
// success event, is the point at which a write is considered durable.
function fakeIndexedDB() {
  const stores = new Map()
  const db = {
    objectStoreNames: { contains: name => stores.has(name) },
    createObjectStore(name) { stores.set(name, new Map()) },
    close() {},
    transaction(name) {
      const tx = { oncomplete: null, onerror: null, onabort: null }
      tx.objectStore = () => ({
        get(key) {
          const request = { result: undefined, onsuccess: null, onerror: null }
          queueMicrotask(() => {
            request.result = stores.get(name).get(key)
            request.onsuccess?.()
            tx.oncomplete?.()
          })
          return request
        },
        put(value, key) {
          const request = { onerror: null }
          queueMicrotask(() => {
            stores.get(name).set(key, structuredClone(value))
            tx.oncomplete?.()
          })
          return request
        }
      })
      return tx
    }
  }
  return {
    open(name, version) {
      assert.equal(name, SAVE_DB_NAME)
      assert.equal(version, 1)
      const req = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null }
      queueMicrotask(() => {
        if (!stores.has('saves')) req.onupgradeneeded?.()
        req.onsuccess?.()
      })
      return req
    },
    inspect: () => stores.get('saves')?.get(SAVE_KEY)
  }
}


const zero=()=>0
function legacyTaxi(overrides={}){
  return {
    contentId:'taxi', ridesCompleted:25, taxiManagementUnlocked:true, savedContents:{},
    distanceKm:null, durationMinutes:4, timeUnlocked:true, fundsUnlocked:true,
    surchargeUnlocked:true, autoUnlocked:true,
    taxiFunds:55000, lastFareWon:6000, upgradeInProgress:null,
    startedAtMs:1000, arrived:false, ...overrides
  }
}
function asLegacyManager(player,overrides={}){
  return {...player, contentId:'taxi-management',
    taxiManagementUnlocked:true,savedContents:{},...overrides}
}
const storeOriginal=(idb,player)=>{idb.inspect().player=structuredClone(player)}

test('new visitors start in management with 0 funds and zero vehicles',async()=>{
  const idb=fakeIndexedDB()
  assert.equal(await loadPlayerSave(idb),null)
  const p=createManagementPlayer(1000,zero)
  assert.equal(p.contentId,'management')
  assert.equal(p.management.funds,0)
  assert.equal(p.management.vehicles.length,0)
  assert.equal(validSavedPlayer(p),true)
  assert.deepEqual(Object.keys(p).sort(),['contentId','management'])
  await persistPlayerSave(p,idb)
  assert.deepEqual(await loadPlayerSave(idb),p)
  assert.equal(idb.inspect().version,1)
})

test('Vue reactive company states snapshot as plain IndexedDB objects',async()=>{
  const idb=fakeIndexedDB()
  const p=reactive(createManagementPlayer(1000,zero))
  assert.throws(()=>structuredClone(p),{name:'DataCloneError'})
  const plain=snapshotPlayerForSave(p)
  assert.doesNotThrow(()=>structuredClone(plain))
  await persistPlayerSave(p,idb)
  assert.deepEqual(await loadPlayerSave(idb),plain)
  p.management.funds=420
  assert.equal((await loadPlayerSave(idb)).management.funds,0)
})

test('historical taxi-only save migrates to a new management company, not old taxi funds',async()=>{
  const idb=fakeIndexedDB()
  await persistPlayerSave(createManagementPlayer(1000,zero),idb)
  const taxi=legacyTaxi({taxiFunds:321654})
  storeOriginal(idb,taxi)
  const migrated=await loadPlayerSave(idb)
  assert.equal(migrated.contentId,'management')
  assert.equal(migrated.management.funds,0)
  assert.equal(migrated.management.vehicles.length,0)
  assert.equal('savedContents' in migrated,false)
  assert.equal('taxiFunds' in migrated,false)
  assert.equal('taxiManagementUnlocked' in migrated,false)
  await persistPlayerSave(migrated,idb)
  assert.deepEqual(idb.inspect().player,migrated)
  assert.deepEqual(await loadPlayerSave(idb),migrated)
})

test('historical driver save with an inactive company restores the company exactly',async()=>{
  const idb=fakeIndexedDB()
  const company=buyManagementVehicle(createManagementPlayer(1000,zero),'new',1000,zero)
  const oldCompany=asLegacyManager(company)
  const taxi=legacyTaxi({taxiFunds:999999,savedContents:{
    'taxi-management':({...oldCompany,savedContents:undefined})
  }})
  delete taxi.savedContents['taxi-management'].savedContents
  await persistPlayerSave(createManagementPlayer(1000,zero),idb)
  storeOriginal(idb,taxi)
  const migrated=await loadPlayerSave(idb)
  assert.deepEqual(migrated.management,company.management)
  assert.equal(migrated.management.vehicles.length,1)
  assert.equal(migrated.management.vehicles[0].startedAtMs,1000)
  assert.equal('taxiFunds' in migrated,false)
  await persistPlayerSave(migrated,idb)
  assert.deepEqual(await loadPlayerSave(idb),migrated)
})

test('previous active management fleet and all timers retain their values and legacy EXP is omitted',async()=>{
  const idb=fakeIndexedDB()
  let p=buyManagementVehicle(createManagementPlayer(1000,zero),'new',1000,zero)
  p=advanceManagement(p,241000,zero)
  p={...p,management:{...p.management,funds:350000,
    upgrades:{outsourceRate:4}, upgradeInProgress:{id:'purchaseCooldown',doneAtMs:980000}}}
  await persistPlayerSave(p,idb)
  const legacy=asLegacyManager(p,{level:3,experience:1100,pendingLevelChoices:1,
    savedContents:{taxi:(()=>{const {savedContents:removed,...rest}=legacyTaxi({taxiFunds:270000});return rest})()}})
  storeOriginal(idb,legacy)
  const loaded=await loadPlayerSave(idb)
  assert.deepEqual(loaded.management,p.management)
  assert.equal(loaded.management.vehicles[0].tripsCompleted,1)
  assert.equal(loaded.management.upgradeInProgress.doneAtMs,980000)
  assert.equal('level' in loaded,false)
  assert.equal('experience' in loaded,false)
  assert.equal('savedContents' in loaded,false)
  await persistPlayerSave(loaded,idb)
  assert.deepEqual(await loadPlayerSave(idb),loaded)
})

test('company fleet income and outsourced missions still catch up offline',async()=>{
  const idb=fakeIndexedDB()
  let p=buyManagementVehicle(createManagementPlayer(0,zero),'new',0,zero)
  p={...p,management:{...p.management,upgrades:{outsourceAuto:1},autoSinceMs:0}}
  p=advanceManagement(p,1800000,zero)
  assert.equal(p.management.missions.length,1)
  assert.equal(p.management.nextMissionAtMs,2400000)
  assert.equal(p.management.vehicles.length,1)
  await persistPlayerSave(p,idb)
  assert.equal((await loadPlayerSave(idb)).management.nextMissionAtMs,2400000)
})

test('old management without lottery receives empty record without changing company',async()=>{
  const idb=fakeIndexedDB()
  const p=buyManagementVehicle(createManagementPlayer(1000,zero),'new',1000,zero)
  await persistPlayerSave(p,idb)
  const old=asLegacyManager(p)
  delete old.management.lottery
  storeOriginal(idb,old)
  const restored=await loadPlayerSave(idb)
  assert.deepEqual(restored.management.lottery,{tickets:[]})
  assert.deepEqual(restored.management.vehicles,p.management.vehicles)
})

test('lottery ticket, prizes and paid pension installments survive the mode migration',async()=>{
  const idb=fakeIndexedDB()
  const start=Date.parse('2026-12-10T12:00:00Z')
  const draw=Date.parse('2026-12-17T11:00:00Z')
  let p=createManagementPlayer(start,zero)
  p={...p,management:{...p.management,funds:11000}}
  p=buyLotteryTicket(p,start,zero)
  await persistPlayerSave(p,idb)
  storeOriginal(idb,asLegacyManager(p))
  let restored=await loadPlayerSave(idb)
  assert.equal(restored.management.lottery.tickets[0].rank,null)
  restored=advanceLottery(restored,draw)
  assert.equal(restored.management.lottery.tickets[0].rank,1)
  assert.equal(restored.management.funds,510000)
  await persistPlayerSave(restored,idb)
  const reloaded=await loadPlayerSave(idb)
  assert.equal(reloaded.management.lottery.tickets[0].paidInstallments,1)
  assert.equal(advanceLottery(reloaded,draw),reloaded)
  assert.equal(reloaded.management.funds,510000)
})

test('corrupted old management or driver saves are rejected and original records preserved',async()=>{
  const idb=fakeIndexedDB()
  await persistPlayerSave(createManagementPlayer(1000,zero),idb)
  const invalidCompany=asLegacyManager(createManagementPlayer(1000,zero))
  invalidCompany.management.funds=-1
  storeOriginal(idb,invalidCompany)
  await assert.rejects(loadPlayerSave(idb))
  assert.equal(idb.inspect().player.management.funds,-1)
  const invalidTaxi=legacyTaxi({taxiFunds:-123})
  storeOriginal(idb,invalidTaxi)
  await assert.rejects(loadPlayerSave(idb))
  assert.equal(idb.inspect().player.taxiFunds,-123)
})

test('corrupted lottery or unsupported formats cannot be silently reset',async()=>{
  const idb=fakeIndexedDB()
  let p=createManagementPlayer(Date.parse('2026-12-10T12:00:00Z'),zero)
  p={...p,management:{...p.management,funds:1000}}
  p=buyLotteryTicket(p,Date.parse('2026-12-10T12:00:00Z'),zero)
  await persistPlayerSave(p,idb)
  idb.inspect().player.management.lottery.tickets[0].paidWon=6000000
  await assert.rejects(loadPlayerSave(idb))
  assert.equal(idb.inspect().player.management.lottery.tickets[0].paidWon,6000000)
  await assert.rejects(persistPlayerSave({contentId:'taxi'},idb))
  await assert.rejects(loadPlayerSave({}))
})

test('management-only snapshot excludes legacy driver/selection metadata',()=>{
  const source={...createManagementPlayer(1000,zero),
    taxiFunds:12345, savedContents:{taxi:legacyTaxi()},taxiManagementUnlocked:true,level:100}
  const snapshot=snapshotPlayerForSave(source)
  assert.deepEqual(Object.keys(snapshot).sort(),['contentId','management'])
  assert.equal('taxiFunds' in snapshot,false)
  assert.equal('savedContents' in snapshot,false)
})
