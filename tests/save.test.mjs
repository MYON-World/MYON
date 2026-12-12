import test from 'node:test'
import assert from 'node:assert/strict'
import { createPlayer, advanceTaxi } from '../src/player.js'
import { SAVE_DB_NAME, SAVE_KEY, validSavedPlayer, loadPlayerSave, persistPlayerSave } from '../src/save.js'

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
  assert.deepEqual(restored, state)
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
  assert.equal(advanced.taxiFunds, 45900)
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
