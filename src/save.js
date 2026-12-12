// Permanent, per-browser MYON save. Never read legacy test or prototype storage.
import { TAXI_GROWTH_DEFAULTS } from './player.js'
export const SAVE_DB_NAME = 'myon-world-player'
export const SAVE_STORE = 'saves'
export const SAVE_KEY = 'main-v1'
export const SAVE_VERSION = 1

// Vue's reactive player is a Proxy. IndexedDB's structured-clone algorithm
// rejects proxies (DataCloneError). Always persist a plain, detached snapshot.
export function snapshotPlayerForSave(player) {
  const base = {
    pendingLevelChoices: 0,
    taxiManagementUnlocked: player.contentId === 'taxi' && player.experience >= 1000,
    ...player
  }
  if (base.contentId === 'taxi' && base.experience >= 1000) base.taxiManagementUnlocked = true
  if (base.contentId === 'taxi-management') {
    // Deeply detach Vue proxies in vehicle lists, jobs and upgrades.
    return JSON.parse(JSON.stringify(base))
  }
  return {
    ...TAXI_GROWTH_DEFAULTS,
    ...base,
    upgradeInProgress: base.upgradeInProgress
      ? { ...base.upgradeInProgress }
      : null
  }
}

const validMoney = value => Number.isSafeInteger(value) && value >= 0
const validTimestamp = value => value === null || (Number.isFinite(value) && value >= 0)
const validDistance = value => value === null || (Number.isInteger(value) && value >= 3 && value <= 10)
const validDuration = value => value === null || (Number.isInteger(value) && value >= 4 && value <= 12)

export function validSavedPlayer(player) {
  if (!player || typeof player !== 'object' || Array.isArray(player)) return false
  if (!Number.isSafeInteger(player.level) || player.level < 1) return false
  if (!Number.isSafeInteger(player.experience) || player.experience < 1) return false
  // A new content must add its own schema before it can be activated.
  if (!['taxi','taxi-management'].includes(player.contentId)) return false
  if (player.pendingLevelChoices !== undefined &&
      (!Number.isSafeInteger(player.pendingLevelChoices) || player.pendingLevelChoices < 0)) return false
  if (player.taxiManagementUnlocked !== undefined && typeof player.taxiManagementUnlocked !== 'boolean') return false
  if (player.contentId === 'taxi-management') {
    const m = player.management
    if (!m || typeof m !== 'object' || !validMoney(m.funds) || !validMoney(m.earnedTotal) ||
      !Array.isArray(m.vehicles) || !Array.isArray(m.missions) ||
      !Number.isSafeInteger(m.nextVehicleId) || m.nextVehicleId < 1 ||
      !Number.isSafeInteger(m.nextMissionId) || m.nextMissionId < 1 ||
      !validTimestamp(m.nextPurchaseAtMs) || !validTimestamp(m.nextMissionAtMs) ||
      !m.upgrades || typeof m.upgrades !== 'object') return false
    if (player.taxiManagementUnlocked !== true) return false
    for (const car of m.vehicles) {
      if (!Number.isSafeInteger(car.id) || car.id < 1 ||
        !validMoney(car.purchasePriceWon) || !validMoney(car.ownPaidWon) ||
        !validMoney(car.subsidyWon) || !validMoney(car.repaidWon) ||
        car.repaidWon > car.subsidyWon ||
        !validMoney(car.earnedWon) || !Number.isSafeInteger(car.tripsCompleted) ||
        car.tripsCompleted < 0 || !Number.isSafeInteger(car.durability) ||
        !Number.isSafeInteger(car.maxDurability) ||
        car.durability < 0 || car.durability > car.maxDurability || car.maxDurability > 1000 ||
        car.maxDurability < 1 || !validDuration(car.durationMinutes) ||
        !validTimestamp(car.startedAtMs) || !validTimestamp(car.acquiredAtMs)) return false
    }
    for (const job of m.missions) {
      if (!Number.isSafeInteger(job.id) || !validMoney(job.grossWon) ||
        !Number.isFinite(job.dueAtMs) || job.dueAtMs < 0) return false
    }
    if (m.missionOffer && (!validMoney(m.missionOffer.grossWon) ||
      !Number.isFinite(m.missionOffer.durationMs) || m.missionOffer.durationMs <= 0)) return false
    if (m.upgradeInProgress && (
      typeof m.upgradeInProgress.id !== 'string' ||
      !Number.isFinite(m.upgradeInProgress.doneAtMs))) return false
    if (m.usedListing && (!validMoney(m.usedListing.priceWon) ||
      !Number.isSafeInteger(m.usedListing.durability))) return false
    for (const count of Object.values(m.upgrades)) {
      if (!Number.isSafeInteger(count) || count < 0) return false
    }
    return true
  }
  if (!validDistance(player.distanceKm) || !validDuration(player.durationMinutes)) return false
  if (!validMoney(player.taxiFunds) || !validMoney(player.lastFareWon)) return false
  for (const field of ['comfortLevel', 'serviceLevel', 'lastMaintenanceWon', 'lastBonusWon', 'lastNetWon']) {
    if (player[field] !== undefined && !validMoney(player[field])) return false
  }
  if (player.vehicleTier !== undefined && ![1, 2].includes(player.vehicleTier)) return false
  if (!validTimestamp(player.startedAtMs) || typeof player.arrived !== 'boolean') return false
  for (const key of ['timeUnlocked', 'fundsUnlocked', 'surchargeUnlocked', 'autoUnlocked']) {
    if (typeof player[key] !== 'boolean') return false
  }
  if (player.upgradeInProgress !== null) {
    const upgrade = player.upgradeInProgress
    if (!upgrade || !['funds', 'surcharge', 'auto'].includes(upgrade.id) ||
        !Number.isFinite(upgrade.startedAtMs) || upgrade.startedAtMs < 0) return false
  }
  return true
}

function openSaveDatabase(idb) {
  if (!idb || typeof idb.open !== 'function') {
    return Promise.reject(new Error('IndexedDB unavailable'))
  }
  return new Promise((resolve, reject) => {
    const request = idb.open(SAVE_DB_NAME, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(SAVE_STORE)) {
        request.result.createObjectStore(SAVE_STORE)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Save database open failed'))
    request.onblocked = () => reject(new Error('Save database is blocked'))
  })
}

export async function loadPlayerSave(idb = globalThis.indexedDB) {
  const db = await openSaveDatabase(idb)
  try {
    const record = await new Promise((resolve, reject) => {
      const transaction = db.transaction(SAVE_STORE, 'readonly')
      const request = transaction.objectStore(SAVE_STORE).get(SAVE_KEY)
      let value
      request.onsuccess = () => { value = request.result }
      request.onerror = () => reject(request.error || new Error('Save read failed'))
      transaction.oncomplete = () => resolve(value)
      transaction.onerror = () => reject(transaction.error || new Error('Save read transaction failed'))
      transaction.onabort = () => reject(transaction.error || new Error('Save read aborted'))
    })
    if (record === undefined) return null
    if (record?.version !== SAVE_VERSION || !validSavedPlayer(record.player)) {
      throw new Error('Saved game format is invalid; original data was not overwritten')
    }
    return snapshotPlayerForSave(record.player)
  } finally {
    db.close()
  }
}

export async function persistPlayerSave(player, idb = globalThis.indexedDB) {
  const snapshot = snapshotPlayerForSave(player)
  if (!validSavedPlayer(snapshot)) throw new Error('Invalid player data was not saved')
  const db = await openSaveDatabase(idb)
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(SAVE_STORE, 'readwrite')
      const request = transaction.objectStore(SAVE_STORE).put({
        version: SAVE_VERSION,
        updatedAtMs: Date.now(),
        player: snapshot
      }, SAVE_KEY)
      request.onerror = () => reject(request.error || new Error('Save write failed'))
      transaction.oncomplete = resolve
      transaction.onerror = () => reject(transaction.error || new Error('Save write transaction failed'))
      transaction.onabort = () => reject(transaction.error || new Error('Save write aborted'))
    })
  } finally {
    db.close()
  }
}
