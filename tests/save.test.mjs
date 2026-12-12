import test from 'node:test'
import assert from 'node:assert/strict'
import { createPlayer, advanceTaxi, buyTaxiGrowth } from '../src/player.js'
import { reactive } from 'vue'
import { chooseLevelContent } from '../src/content-selection.js'
import { createManagementPlayer, buyManagementVehicle, advanceManagement } from '../src/taxi-management.js'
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
  const state = { ...createPlayer(() => 0), level: 3, experience: 2025,
    timeUnlocked: true, fundsUnlocked: true, taxiFunds: 28000,
    durationMinutes: 4, distanceKm: null, startedAtMs: 1000,
    upgradeInProgress: { id: 'surcharge', startedAtMs: 2000 } }
  await persistPlayerSave(state, idb)
  const restored = await loadPlayerSave(idb)
  assert.deepEqual(restored, {...state,taxiManagementUnlocked:true})
  assert.equal(idb.inspect().version, 1)
  assert.notStrictEqual(restored, state)
})

test('saved running auto ride catches up after reopening', async () => {
  const idb = fakeIndexedDB()
  const state = { ...createPlayer(() => 0), experience: 25,
    timeUnlocked: true, fundsUnlocked: true, surchargeUnlocked: true,
    autoUnlocked: true, taxiFunds: 40000, distanceKm: null,
    durationMinutes: 4, startedAtMs: 1000 }
  await persistPlayerSave(state, idb)
  const restored = await loadPlayerSave(idb)
  const advanced = advanceTaxi(restored, 241000, () => 0)
  assert.equal(advanced.experience, 26)
  assert.equal(advanced.taxiFunds, 45310)
  assert.equal(advanced.startedAtMs, 241000)
  assert.equal(advanced.arrived, false)
})

test('invalid or unsupported saves never silently replace player data', async () => {
  const idb = fakeIndexedDB()
  assert.equal(validSavedPlayer(createPlayer(() => 0)), true)
  assert.equal(validSavedPlayer({ ...createPlayer(() => 0), taxiFunds: -3 }), false)
  assert.equal(validSavedPlayer({ ...createPlayer(() => 0), experience: NaN }), false)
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
    experience: 21, timeUnlocked: true, fundsUnlocked: true,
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

test('legacy v1 player data migrates without losing experience or funds', async () => {
  const idb=fakeIndexedDB()
  const previous={...createPlayer(()=>0),experience:93,taxiFunds:87000,
    fundsUnlocked:true,surchargeUnlocked:true}
  await persistPlayerSave(previous,idb)
  for(const field of ['comfortLevel','serviceLevel','vehicleTier','lastMaintenanceWon','lastBonusWon','lastNetWon']) {
    delete idb.inspect().player[field] // Simulates an actual save from the earlier release.
  }
  const loaded=await loadPlayerSave(idb)
  assert.equal(loaded.experience,93)
  assert.equal(loaded.taxiFunds,87000)
  assert.equal(loaded.comfortLevel,0)
  assert.equal(loaded.vehicleTier,1)
  const improved=buyTaxiGrowth({...loaded,taxiFunds:150000},'comfort')
  await persistPlayerSave(improved,idb)
  const restored=await loadPlayerSave(idb)
  assert.equal(restored.comfortLevel,1)
  assert.equal(restored.taxiFunds,100000)
})

test('level-up content choice survives browser reload and legacy saves get zero pending', async () => {
  const idb=fakeIndexedDB()
  const waiting={...createPlayer(()=>0),level:2,experience:1000,
    taxiFunds:65000,fundsUnlocked:true,comfortLevel:2,pendingLevelChoices:1}
  await persistPlayerSave(waiting,idb)
  const restored=await loadPlayerSave(idb)
  assert.equal(restored.pendingLevelChoices,1)
  assert.equal(restored.taxiFunds,65000)
  assert.equal(restored.comfortLevel,2)
  const chosen=chooseLevelContent(restored,'taxi',{taxi:()=>createPlayer(()=>0)})
  await persistPlayerSave(chosen,idb)
  assert.equal((await loadPlayerSave(idb)).pendingLevelChoices,0)
  assert.equal((await loadPlayerSave(idb)).taxiFunds,65000)
  delete idb.inspect().player.pendingLevelChoices
  assert.equal((await loadPlayerSave(idb)).pendingLevelChoices,0)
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

test('legacy taxi save at EXP 1000 receives permanent management eligibility', async () => {
  const idb=fakeIndexedDB()
  const p={...createPlayer(()=>0),experience:1000,level:2,pendingLevelChoices:1}
  await persistPlayerSave(p,idb)
  delete idb.inspect().player.taxiManagementUnlocked
  const loaded=await loadPlayerSave(idb)
  assert.equal(loaded.taxiManagementUnlocked,true)
  assert.equal(loaded.experience,1000)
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
