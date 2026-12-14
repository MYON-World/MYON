import test from 'node:test'
import assert from 'node:assert/strict'
import { createPlayer, advanceTaxi, buyTaxiGrowth } from '../src/player.js'
import { reactive } from 'vue'
import { switchToContent } from '../src/content-selection.js'
import { createManagementPlayer, buyManagementVehicle, advanceManagement } from '../src/taxi-management.js'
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

test('new browser starts empty; player, progress and pending upgrade survive reload', async () => {
  const idb = fakeIndexedDB()
  assert.equal(await loadPlayerSave(idb), null)
  const state = { ...createPlayer(() => 0), ridesCompleted: 2024,taxiManagementUnlocked:true,
    timeUnlocked: true, fundsUnlocked: true, taxiFunds: 28000,
    durationMinutes: 4, distanceKm: null, startedAtMs: 1000,
    upgradeInProgress: { id: 'surcharge', startedAtMs: 2000 } }
  await persistPlayerSave(state, idb)
  const restored = await loadPlayerSave(idb)
  assert.deepEqual(restored, state)
  assert.equal(idb.inspect().version, 1)
  assert.notStrictEqual(restored, state)
})

test('saved running auto ride catches up after reopening', async () => {
  const idb = fakeIndexedDB()
  const state = { ...createPlayer(() => 0), ridesCompleted: 24,
    timeUnlocked: true, fundsUnlocked: true, surchargeUnlocked: true,
    autoUnlocked: true, taxiFunds: 40000, distanceKm: null,
    durationMinutes: 4, startedAtMs: 1000 }
  await persistPlayerSave(state, idb)
  const restored = await loadPlayerSave(idb)
  const advanced = advanceTaxi(restored, 241000, () => 0)
  assert.equal(advanced.ridesCompleted, 25)
  assert.equal(advanced.taxiFunds, 45310)
  assert.equal(advanced.startedAtMs, 241000)
  assert.equal(advanced.arrived, false)
})

test('invalid or unsupported saves never silently replace player data', async () => {
  const idb = fakeIndexedDB()
  assert.equal(validSavedPlayer(createPlayer(() => 0)), true)
  assert.equal(validSavedPlayer({ ...createPlayer(() => 0), taxiFunds: -3 }), false)
  assert.equal(validSavedPlayer({ ...createPlayer(() => 0), ridesCompleted: NaN }), false)
  await assert.rejects(persistPlayerSave({ taxiFunds: 0 }, idb))
  assert.equal(await loadPlayerSave(idb), null)
  await assert.rejects(loadPlayerSave({}))
})

test('first-visit Vue reactive player is cloned safely before IndexedDB write', async () => {
  const idb = fakeIndexedDB()
  const state = reactive(createPlayer(() => 0))
  // This was the actual first-visit crash: IndexedDB cannot store Proxy values.
  assert.throws(() => structuredClone(state), { name: 'DataCloneError' })
  const snapshot = snapshotPlayerForSave(state)
  assert.deepEqual(snapshot, createPlayer(() => 0))
  assert.doesNotThrow(() => structuredClone(snapshot))
  await persistPlayerSave(state, idb)
  assert.deepEqual(await loadPlayerSave(idb), createPlayer(() => 0))
})

test('nested Vue proxy for pending upgrade also persists and loads safely', async () => {
  const idb = fakeIndexedDB()
  const state = reactive({
    ...createPlayer(() => 0),
    ridesCompleted: 20, timeUnlocked: true, fundsUnlocked: true,
    taxiFunds: 12500, durationMinutes: 7, distanceKm: null,
    upgradeInProgress: { id: 'surcharge', startedAtMs: 987654321 }
  })
  const snapshot = snapshotPlayerForSave(state)
  assert.doesNotThrow(() => structuredClone(snapshot))
  assert.notStrictEqual(snapshot.upgradeInProgress, state.upgradeInProgress)
  await persistPlayerSave(state, idb)
  assert.deepEqual(await loadPlayerSave(idb), snapshot)
  state.taxiFunds = 22222
  state.upgradeInProgress.startedAtMs = 1234
  assert.equal((await loadPlayerSave(idb)).taxiFunds, 12500)
  assert.equal((await loadPlayerSave(idb)).upgradeInProgress.startedAtMs, 987654321)
})

test('legacy v1 player data migrates to completed rides without losing funds', async () => {
  const idb=fakeIndexedDB()
  const previous={...createPlayer(()=>0),ridesCompleted:92,taxiFunds:87000,
    fundsUnlocked:true,surchargeUnlocked:true}
  await persistPlayerSave(previous,idb)
  // Mutate the stored record to match an actual pre-migration v1 browser.
  idb.inspect().player.level=1
  idb.inspect().player.experience=93
  idb.inspect().player.pendingLevelChoices=0
  delete idb.inspect().player.ridesCompleted
  delete idb.inspect().player.savedContents
  for(const field of ['comfortLevel','serviceLevel','vehicleTier','lastMaintenanceWon','lastBonusWon','lastNetWon']) {
    delete idb.inspect().player[field] // Simulates an actual save from the earlier release.
  }
  const loaded=await loadPlayerSave(idb)
  assert.equal(loaded.ridesCompleted,92)
  assert.equal('experience' in loaded,false)
  assert.equal('level' in loaded,false)
  assert.equal(loaded.taxiFunds,87000)
  assert.equal(loaded.comfortLevel,0)
  assert.equal(loaded.vehicleTier,1)
  const improved=buyTaxiGrowth({...loaded,taxiFunds:150000},'comfort')
  await persistPlayerSave(improved,idb)
  const restored=await loadPlayerSave(idb)
  assert.equal(restored.comfortLevel,1)
  assert.equal(restored.taxiFunds,100000)
})


test('management vehicles, mission timers and unlock qualification persist as plain objects', async () => {
  const idb=fakeIndexedDB()
  let p=createManagementPlayer(1000,()=>0)
  p=buyManagementVehicle(p,'new',1000,()=>0)
  p=advanceManagement(p,241000,()=>0)
  assert.equal(p.management.vehicles.length,1)
  const proxy=reactive(p)
  assert.doesNotThrow(()=>structuredClone(snapshotPlayerForSave(proxy)))
  await persistPlayerSave(proxy,idb)
  const loaded=await loadPlayerSave(idb)
  assert.deepEqual(loaded,p)
  assert.equal(loaded.taxiManagementUnlocked,true)
  assert.equal(loaded.management.vehicles[0].tripsCompleted,1)
})

test('historical 1,000 EXP unlock survives removal of the level system', async () => {
  const idb=fakeIndexedDB()
  const p=createPlayer(()=>0)
  await persistPlayerSave(p,idb)
  idb.inspect().player.experience=1000
  idb.inspect().player.level=2
  idb.inspect().player.pendingLevelChoices=1
  delete idb.inspect().player.ridesCompleted
  delete idb.inspect().player.taxiManagementUnlocked
  delete idb.inspect().player.savedContents
  const loaded=await loadPlayerSave(idb)
  assert.equal(loaded.taxiManagementUnlocked,true)
  assert.equal(loaded.ridesCompleted,999)
  assert.equal('experience' in loaded,false)
})

test('automatic outsourced missions repay offline time at historical offer intervals', async () => {
  const idb=fakeIndexedDB()
  let p=createManagementPlayer(0,()=>0)
  p={...p,management:{...p.management,upgrades:{outsourceAuto:1},autoSinceMs:0}}
  p=advanceManagement(p,1_800_000,()=>0)
  assert.equal(p.management.funds,300_000)
  assert.equal(p.management.missions.length,1)
  assert.equal(p.management.nextMissionAtMs,2_400_000)
  await persistPlayerSave(p,idb)
  assert.equal((await loadPlayerSave(idb)).management.nextMissionAtMs,2_400_000)
})

test('old pending level selection becomes access to management without wiping taxi balance',async()=>{
  const idb=fakeIndexedDB()
  let old={...createPlayer(()=>0),taxiFunds:65000,fundsUnlocked:true,
    comfortLevel:2}
  await persistPlayerSave(old,idb)
  const raw=idb.inspect().player
  raw.experience=1000;raw.level=2;raw.pendingLevelChoices=1
  delete raw.ridesCompleted;delete raw.savedContents;delete raw.taxiManagementUnlocked
  const restored=await loadPlayerSave(idb)
  assert.equal(restored.taxiFunds,65000)
  assert.equal(restored.taxiManagementUnlocked,true)
  const starters={taxi:()=>createPlayer(()=>0),
    'taxi-management':()=>createManagementPlayer(1000,()=>0)}
  const mgmt=switchToContent(restored,'taxi-management',starters)
  await persistPlayerSave(mgmt,idb)
  const loaded=await loadPlayerSave(idb)
  assert.equal(loaded.management.funds,0)
  assert.equal(loaded.savedContents.taxi.taxiFunds,65000)
  assert.equal(loaded.savedContents.taxi.comfortLevel,2)
  const back=switchToContent(loaded,'taxi',starters)
  assert.equal(back.taxiFunds,65000)
  assert.equal(back.ridesCompleted,999)
})
test('active old management fleet, income, timer and finished research survive schema migration',async()=>{
  const idb=fakeIndexedDB()
  let manager=buyManagementVehicle(createManagementPlayer(1000,()=>0),'new',1000,()=>0)
  manager=advanceManagement(manager,241000,()=>0)
  await persistPlayerSave(manager,idb)
  const raw=idb.inspect().player
  raw.level=5;raw.experience=4321;raw.pendingLevelChoices=3
  delete raw.savedContents
  const loaded=await loadPlayerSave(idb)
  assert.equal(loaded.management.vehicles[0].tripsCompleted,1)
  assert.equal(loaded.management.vehicles[0].repaidWon,manager.management.vehicles[0].repaidWon)
  assert.equal(loaded.management.funds,manager.management.funds)
  assert.equal(loaded.management.nextPurchaseAtMs,manager.management.nextPurchaseAtMs)
  assert.equal(loaded.taxiManagementUnlocked,true)
  assert.equal('level' in loaded,false)
})
test('invalid legacy data blocks loading and is not overwritten',async()=>{
  const idb=fakeIndexedDB()
  await persistPlayerSave(createPlayer(()=>0),idb)
  idb.inspect().player.experience=-1
  await assert.rejects(loadPlayerSave(idb))
  assert.equal(idb.inspect().player.experience,-1)
})

test('old running management save gains empty lottery without losing vehicles or timers',async()=>{
  const idb=fakeIndexedDB()
  let p=buyManagementVehicle(createManagementPlayer(1000,()=>0),'new',1000,()=>0)
  await persistPlayerSave(p,idb)
  delete idb.inspect().player.management.lottery
  const restored=await loadPlayerSave(idb)
  assert.deepEqual(restored.management.lottery,{tickets:[]})
  assert.equal(restored.management.vehicles.length,1)
  assert.equal(restored.management.vehicles[0].startedAtMs,1000)
  await persistPlayerSave(restored,idb)
  assert.deepEqual((await loadPlayerSave(idb)).management.lottery,{tickets:[]})
})

test('pending ticket and annual pension payouts survive reload without reroll',async()=>{
  const idb=fakeIndexedDB()
  const start=Date.parse('2026-12-10T12:00:00Z')
  const draw=Date.parse('2026-12-17T11:00:00Z')
  let p=createManagementPlayer(start,()=>0)
  p={...p,management:{...p.management,funds:11000}}
  p=buyLotteryTicket(p,start,()=>0)
  await persistPlayerSave(p,idb)
  let saved=await loadPlayerSave(idb)
  assert.equal(saved.management.lottery.tickets[0].rank,null)
  saved=advanceLottery(saved,draw)
  assert.equal(saved.management.lottery.tickets[0].rank,1)
  assert.equal(saved.management.funds,510000)
  await persistPlayerSave(saved,idb)
  const refreshed=await loadPlayerSave(idb)
  assert.equal(refreshed.management.lottery.tickets[0].paidInstallments,1)
  assert.equal(advanceLottery(refreshed,draw),refreshed)
  assert.equal(refreshed.management.funds,510000)
})

test('corrupt lottery record blocks loading without overwriting original record',async()=>{
  const idb=fakeIndexedDB()
  const start=Date.parse('2026-12-10T12:00:00Z')
  let p=createManagementPlayer(start,()=>0)
  p={...p,management:{...p.management,funds:1000}}
  p=buyLotteryTicket(p,start,()=>0)
  await persistPlayerSave(p,idb)
  idb.inspect().player.management.lottery.tickets[0].paidWon=6000000
  await assert.rejects(loadPlayerSave(idb))
  assert.equal(idb.inspect().player.management.lottery.tickets[0].paidWon,6000000)
})
