import { unlockedContents } from './level-data.js'

export const EXP_PER_LEVEL = 1000
export const MIN_DISTANCE = 3
export const MAX_DISTANCE = 10
export const MIN_RIDE_MINUTES = 4
export const MAX_RIDE_MINUTES = 12
export const CITY_SPEED_KMH = 50
// Temporary test setting; the user has not yet fixed acceleration/braking rates.
export const RAMP_SECONDS = 15

// Automatically appear after these numbers of completed taxi rides.
export const TAXI_UPGRADES = Object.freeze([
  Object.freeze({ id: 'time', label: '시간운행', requiredRides: 10 }),
  Object.freeze({ id: 'funds', label: '자금', requiredRides: 15 }),
  Object.freeze({ id: 'surcharge', label: '추가요금', requiredRides: 20 }),
  Object.freeze({ id: 'auto', label: '자동운행', requiredRides: 25 })
])

export function availableTaxiUpgrades(player) {
  if (player.contentId !== 'taxi') return []
  return TAXI_UPGRADES.filter(upgrade => player.tripsCompleted >= upgrade.requiredRides)
}

function randomInteger(min, max, random = Math.random) {
  const n = Number(random())
  const u = Number.isFinite(n) ? Math.max(0, Math.min(n, 0.999999999)) : 0
  return min + Math.floor(u * (max - min + 1))
}

export const randomDistance = (random = Math.random) => randomInteger(MIN_DISTANCE, MAX_DISTANCE, random)
export const randomRideMinutes = (random = Math.random) => randomInteger(MIN_RIDE_MINUTES, MAX_RIDE_MINUTES, random)

export function createPlayer(random = Math.random) {
  return {
    level: 1, experience: 1, contentId: 'taxi', tripsCompleted: 0,
    distanceKm: randomDistance(random), durationMinutes: null,
    timeUnlocked: false, startedAtMs: null, arrived: false
  }
}

function completed(player) {
  const experience = player.experience + 1
  return { ...player, experience, tripsCompleted: player.tripsCompleted + 1, level: player.level + (experience % EXP_PER_LEVEL === 0 ? 1 : 0), arrived: true }
}

// Without the time upgrade, driving immediately reaches the destination.
export function arrive(player) {
  if (player.contentId !== 'taxi' || player.arrived || player.timeUnlocked) return player
  return completed(player)
}

export function unlockTaxiTime(player, random = Math.random) {
  if (player.contentId !== 'taxi' || player.timeUnlocked || player.tripsCompleted < 10 || player.startedAtMs !== null) return player
  return {
    ...player, timeUnlocked: true, distanceKm: null,
    durationMinutes: randomRideMinutes(random), startedAtMs: null, arrived: false
  }
}

export function startTaxiRide(player, nowMs = Date.now()) {
  if (player.contentId !== 'taxi' || player.arrived || player.startedAtMs !== null) return player
  if (!player.timeUnlocked) return arrive(player)
  return { ...player, startedAtMs: nowMs }
}

export function tickTaxiRide(player, nowMs = Date.now()) {
  if (player.contentId !== 'taxi' || !player.timeUnlocked || player.arrived || player.startedAtMs === null) return player
  if (nowMs - player.startedAtMs < player.durationMinutes * 60_000) return player
  return completed(player)
}

export function nextDrive(player, random = Math.random) {
  if (player.contentId !== 'taxi' || !player.arrived) return player
  if (player.timeUnlocked) {
    return { ...player, durationMinutes: randomRideMinutes(random), distanceKm: null, startedAtMs: null, arrived: false }
  }
  return { ...player, distanceKm: randomDistance(random), arrived: false }
}

// 0→50km/h, cruise, then 50→0km/h; integrated distance, not a flat speed.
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

export function rideProgress(player, nowMs = Date.now()) {
  if (!player.timeUnlocked || player.durationMinutes == null) return null
  const totalSeconds = player.durationMinutes * 60
  const elapsedSeconds = player.startedAtMs === null ? 0 : Math.min(totalSeconds, Math.max(0, (nowMs - player.startedAtMs) / 1000))
  return {
    totalSeconds,
    elapsedSeconds,
    remainingSeconds: Math.ceil(totalSeconds - elapsedSeconds),
    distanceKm: rideDistanceKm(totalSeconds, elapsedSeconds),
    totalKm: rideDistanceKm(totalSeconds, totalSeconds)
  }
}

// Switching always loses current-content experience and its upgrades.
export function switchContent(player, contentId, random = Math.random, data) {
  if (contentId === player.contentId || !unlockedContents(player.level, data).some(x => x.id === contentId)) return player
  if (contentId === 'taxi') return { ...createPlayer(random), level: player.level }
  return {
    level: player.level, experience: 1, contentId, tripsCompleted: 0,
    distanceKm: null, durationMinutes: null, timeUnlocked: false,
    startedAtMs: null, arrived: false
  }
}
