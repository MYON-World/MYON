import { selectedContent, unlockedContents } from './level-data.js'

export const EXP_PER_LEVEL = 1000
export const STORAGE_KEY = 'myon-player-v1'
export const MIN_DISTANCE = 3
export const MAX_DISTANCE = 10

export function randomDistance(random = Math.random) {
  const value = Number(random())
  const unit = Number.isFinite(value) ? Math.max(0, Math.min(value, 0.999999999)) : 0
  return MIN_DISTANCE + Math.floor(unit * (MAX_DISTANCE - MIN_DISTANCE + 1))
}

export function createPlayer(random = Math.random) {
  return { level: 1, experience: 1, contentId: 'taxi', distanceKm: randomDistance(random), arrived: false }
}

export function arrive(player) {
  if (player.contentId !== 'taxi' || player.arrived) return player
  const experience = player.experience + 1
  return { ...player, experience, level: player.level + (experience % EXP_PER_LEVEL === 0 ? 1 : 0), arrived: true }
}

export function nextDrive(player, random = Math.random) {
  if (player.contentId !== 'taxi' || !player.arrived) return player
  return { ...player, arrived: false, distanceKm: randomDistance(random) }
}

// Content switches do not keep per-content checkpoints or experience.
export function switchContent(player, contentId, random = Math.random, data) {
  if (contentId === player.contentId || !unlockedContents(player.level, data).some(x => x.id === contentId)) return player
  return { level: player.level, experience: 1, contentId, distanceKm: contentId === 'taxi' ? randomDistance(random) : null, arrived: false }
}

export function loadPlayer(storage, random = Math.random) {
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null')
    if (saved && Number.isSafeInteger(saved.level) && saved.level >= 1 &&
        Number.isSafeInteger(saved.experience) && saved.experience >= 1 &&
        saved.contentId === 'taxi' && selectedContent(saved.contentId, saved.level)?.id === saved.contentId &&
        Number.isInteger(saved.distanceKm) && saved.distanceKm >= MIN_DISTANCE &&
        saved.distanceKm <= MAX_DISTANCE && typeof saved.arrived === 'boolean') {
      return { level: saved.level, experience: saved.experience, contentId: saved.contentId, distanceKm: saved.distanceKm, arrived: saved.arrived }
    }
  } catch { /* Missing or blocked storage: use new progress. */ }
  return createPlayer(random)
}

export function savePlayer(storage, player) {
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(player)); return true }
  catch { return false }
}
