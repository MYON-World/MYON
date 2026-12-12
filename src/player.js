import { switchToContent } from './content-selection.js'

export const EXP_PER_LEVEL = 1000
export const MIN_DISTANCE = 3
export const MAX_DISTANCE = 10
export const MIN_RIDE_MINUTES = 4
export const MAX_RIDE_MINUTES = 12
export const CITY_SPEED_KMH = 50
// Temporary acceleration/deceleration setting; each ramp lasts 15 seconds.
export const RAMP_SECONDS = 15

export const BASE_FARE_WON = 4800
export const BASE_DISTANCE_METERS = 1600
export const EXTRA_DISTANCE_METERS = 131
export const EXTRA_FARE_WON = 100

// Taxi-only spending. Bonuses do not change the existing tariff.
export const TAXI_MAINTENANCE_RATE = 0.10
export const TAXI_COMFORT_BASE_COST = 50_000
export const TAXI_SERVICE_BASE_COST = 100_000
export const TAXI_REPLACEMENT_COST = 1_000_000
export const TAXI_COMFORT_BONUS = 200
export const TAXI_SERVICE_BONUS = 400

export const TAXI_GROWTH_DEFAULTS = Object.freeze({
  comfortLevel: 0, serviceLevel: 0, vehicleTier: 1,
  lastMaintenanceWon: 0, lastBonusWon: 0, lastNetWon: 0
})

export function taxiGrowthPrice(player, kind) {
  if (kind === 'replace') return (player.vehicleTier ?? 1) === 2 ? Infinity : TAXI_REPLACEMENT_COST
  const level = kind === 'comfort' ? player.comfortLevel ?? 0 : kind === 'service' ? player.serviceLevel ?? 0 : null
  if (level === null || !Number.isSafeInteger(level) || level < 0) return Infinity
  const base = kind === 'comfort' ? TAXI_COMFORT_BASE_COST : TAXI_SERVICE_BASE_COST
  const cost = base * (2 ** level)
  return Number.isSafeInteger(cost) ? cost : Infinity
}

export function buyTaxiGrowth(player, kind) {
  if (player.contentId !== 'taxi' || !player.fundsUnlocked) return player
  const cost = taxiGrowthPrice(player, kind)
  if (!Number.isSafeInteger(cost) || player.taxiFunds < cost) return player
  if (kind === 'comfort') return {
    ...player, taxiFunds: player.taxiFunds - cost,
    comfortLevel: (player.comfortLevel ?? 0) + 1
  }
  if (kind === 'service') return {
    ...player, taxiFunds: player.taxiFunds - cost,
    serviceLevel: (player.serviceLevel ?? 0) + 1
  }
  if (kind === 'replace' && (player.vehicleTier ?? 1) === 1) return {
    ...player, taxiFunds: player.taxiFunds - cost, vehicleTier: 2
  }
  return player
}

// Taxi-only upgrades: automatically appear at the experience threshold.
export const TAXI_UPGRADES = Object.freeze([
  Object.freeze({ id: 'time', label: '시간운행', requiredExp: 10, costWon: 0, durationSeconds: 0, prerequisite: null }),
  Object.freeze({ id: 'funds', label: '자금', requiredExp: 15, costWon: 0, durationSeconds: 60, prerequisite: 'time' }),
  Object.freeze({ id: 'surcharge', label: '추가요금', requiredExp: 20, costWon: 12000, durationSeconds: 120, prerequisite: 'funds' }),
  Object.freeze({ id: 'auto', label: '자동운행', requiredExp: 25, costWon: 30000, durationSeconds: 300, prerequisite: 'surcharge' })
])

const UPGRADE_FLAGS = Object.freeze({
  time: 'timeUnlocked', funds: 'fundsUnlocked',
  surcharge: 'surchargeUnlocked', auto: 'autoUnlocked'
})

export function availableTaxiUpgrades(player) {
  if (player.contentId !== 'taxi') return []
  return TAXI_UPGRADES.filter(upgrade => player.experience >= upgrade.requiredExp)
}

export function isUpgradeUnlocked(player, upgradeId) {
  const flag = UPGRADE_FLAGS[upgradeId]
  return !!flag && player[flag] === true
}

export function upgradeBlockReason(player, upgradeId) {
  const upgrade = TAXI_UPGRADES.find(x => x.id === upgradeId)
  if (!upgrade || player.contentId !== 'taxi') return '사용 불가'
  if (isUpgradeUnlocked(player, upgradeId)) return '해금 완료'
  if (player.experience < upgrade.requiredExp) return '운행 횟수 부족'
  if (player.upgradeInProgress) return '다른 업그레이드 진행 중'
  if (upgrade.prerequisite && !isUpgradeUnlocked(player, upgrade.prerequisite)) return '이전 업그레이드 해금 필요'
  if (player.taxiFunds < upgrade.costWon) return '택시 전용 자금 부족'
  return ''
}

export function canStartTaxiUpgrade(player, upgradeId) {
  return upgradeBlockReason(player, upgradeId) === ''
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
    level: 1, experience: 1, contentId: 'taxi', pendingLevelChoices: 0, taxiManagementUnlocked: false,
    distanceKm: randomDistance(random), durationMinutes: null,
    timeUnlocked: false, fundsUnlocked: false, surchargeUnlocked: false, autoUnlocked: false,
    taxiFunds: 0, lastFareWon: 0, upgradeInProgress: null,
    ...TAXI_GROWTH_DEFAULTS,
    startedAtMs: null, arrived: false
  }
}

// Realistic daytime distance tariff without traffic, time-of-day or extra surcharges.
export function taxiFareWon(distanceKm, surchargeUnlocked = false) {
  if (!surchargeUnlocked) return BASE_FARE_WON
  const extraMeters = Math.max(0, distanceKm * 1000 - BASE_DISTANCE_METERS)
  const units = Math.floor((extraMeters + 1e-7) / EXTRA_DISTANCE_METERS)
  return BASE_FARE_WON + units * EXTRA_FARE_WON
}

function completed(player) {
  const experience = player.experience + 1
  const leveledUp = experience % EXP_PER_LEVEL === 0
  const distance = player.timeUnlocked
    ? rideDistanceKm(player.durationMinutes * 60, player.durationMinutes * 60)
    : player.distanceKm
  const fare = player.fundsUnlocked ? taxiFareWon(distance, player.surchargeUnlocked) : 0
  const bonus = player.fundsUnlocked
    ? (player.comfortLevel ?? 0) * TAXI_COMFORT_BONUS + (player.serviceLevel ?? 0) * TAXI_SERVICE_BONUS
    : 0
  const maintenance = Math.floor(fare * TAXI_MAINTENANCE_RATE)
  const net = fare + bonus - maintenance
  return {
    ...player,
    experience,
    level: player.level + (leveledUp ? 1 : 0),
    pendingLevelChoices: (player.pendingLevelChoices ?? 0) + (leveledUp ? 1 : 0),
    taxiManagementUnlocked: player.taxiManagementUnlocked === true || experience >= 1000,
    taxiFunds: player.taxiFunds + net, lastFareWon: fare,
    lastMaintenanceWon: maintenance, lastBonusWon: bonus, lastNetWon: net,
    arrived: true
  }
}

// Without the time upgrade the taxi finishes immediately.
export function arrive(player) {
  if (player.contentId !== 'taxi' || player.arrived || player.timeUnlocked) return player
  return completed(player)
}

export function startTaxiUpgrade(player, upgradeId, nowMs = Date.now(), random = Math.random) {
  if (!canStartTaxiUpgrade(player, upgradeId)) return player
  const upgrade = TAXI_UPGRADES.find(x => x.id === upgradeId)
  if (upgrade.id === 'time') {
    // Do not erase the completed ride that made the upgrade appear.
    return {
      ...player, timeUnlocked: true, distanceKm: null,
      durationMinutes: randomRideMinutes(random)
    }
  }
  return {
    ...player,
    taxiFunds: player.taxiFunds - upgrade.costWon,
    upgradeInProgress: { id: upgradeId, startedAtMs: nowMs }
  }
}

export function unlockTaxiTime(player, random = Math.random) {
  return startTaxiUpgrade(player, 'time', Date.now(), random)
}

export function upgradeRemainingSeconds(player, nowMs = Date.now()) {
  if (!player.upgradeInProgress) return 0
  const upgrade = TAXI_UPGRADES.find(x => x.id === player.upgradeInProgress.id)
  if (!upgrade) return 0
  return Math.max(0, Math.ceil((upgrade.durationSeconds * 1000 + player.upgradeInProgress.startedAtMs - nowMs) / 1000))
}

export function tickTaxiUpgrade(player, nowMs = Date.now()) {
  if (!player.upgradeInProgress || upgradeRemainingSeconds(player, nowMs) > 0) return player
  const flag = UPGRADE_FLAGS[player.upgradeInProgress.id]
  if (!flag) return { ...player, upgradeInProgress: null }
  return { ...player, [flag]: true, upgradeInProgress: null }
}

export function startTaxiRide(player, nowMs = Date.now()) {
  if (player.contentId !== 'taxi' || player.arrived || player.startedAtMs !== null) return player
  if (!player.timeUnlocked) return arrive(player)
  return { ...player, startedAtMs: nowMs }
}

export function nextDrive(player, random = Math.random) {
  if (player.contentId !== 'taxi' || !player.arrived) return player
  if (player.timeUnlocked) {
    return {
      ...player, durationMinutes: randomRideMinutes(random),
      distanceKm: null, startedAtMs: null, arrived: false, lastFareWon: 0,
      lastMaintenanceWon: 0, lastBonusWon: 0, lastNetWon: 0
    }
  }
  return { ...player, distanceKm: randomDistance(random), arrived: false, lastFareWon: 0,
    lastMaintenanceWon: 0, lastBonusWon: 0, lastNetWon: 0 }
}

// While automatic driving is unlocked, every due journey is settled once and the
// next one starts at the previous arrival timestamp, even after a delayed timer.
export function tickTaxiRide(player, nowMs = Date.now(), random = Math.random) {
  if (player.contentId !== 'taxi') return player
  let state = player
  if (state.autoUnlocked && state.arrived) state = nextDrive(state, random)
  if (state.autoUnlocked && !state.arrived && state.startedAtMs === null) {
    state = startTaxiRide(state, nowMs)
  }
  if (!state.timeUnlocked || state.arrived || state.startedAtMs === null) return state
  let loops = 0
  while (!state.arrived && state.startedAtMs !== null) {
    const dueAt = state.startedAtMs + state.durationMinutes * 60_000
    if (nowMs < dueAt) break
    state = completed(state)
    if (!state.autoUnlocked) break
    state = nextDrive(state, random)
    state = startTaxiRide(state, dueAt)
    loops += 1
    if (loops >= 1000) break // Catch up in subsequent updates if idle for a long time.
  }
  return state
}

export function advanceTaxi(player, nowMs = Date.now(), random = Math.random) {
  const afterRide = tickTaxiRide(player, nowMs, random)
  const afterUpgrade = tickTaxiUpgrade(afterRide, nowMs)
  return tickTaxiRide(afterUpgrade, nowMs, random)
}

// 0→50km/h, cruise, 50→0km/h. Integrate distance along the speed profile.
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

// Compatibility utility for content switching. Each content requires its own
// initializer; no taxi-only fields are copied into another content's state.
export function switchContent(player, contentId, random = Math.random, data, otherStarters = {}) {
  const starters = { taxi: () => createPlayer(random), ...otherStarters }
  return switchToContent(player, contentId, starters, data)
}
