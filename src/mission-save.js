import { repeatMissions, REQUEST_LIMIT, SEARCH_DURATION } from './repeat-missions.js'

export const MISSION_SAVE_KEY = "myon.lv0.missions.v1"

function validMissionState(state, catalog = repeatMissions) {
  if (!state || !Array.isArray(state.available)) return false
  const ids = new Set(catalog.map(m => m.id))
  if (state.available.some(id => !ids.has(id)) || new Set(state.available).size !== state.available.length) return false
  if (state.available.length + (state.search ? 1 : 0) !== Math.min(REQUEST_LIMIT, ids.size)) return false
  const validTime = value => value && Number.isSafeInteger(value.start) && Number.isSafeInteger(value.end) && value.start >= 0 && value.end > value.start
  if (state.active !== null) {
    if (!validTime(state.active) || !state.available.includes(state.active.id)) return false
    const duration = state.active.end - state.active.start
    if (duration < 10000 || duration > 60000 || duration % 1000 !== 0) return false
  }
  if (state.search !== null) {
    if (!validTime(state.search) || !ids.has(state.search.completed) || state.available.includes(state.search.completed) || state.search.end - state.search.start !== SEARCH_DURATION) return false
    if (state.active && state.search.end > state.active.end) return false
  }
  return true
}

export function loadMissionState(storage, catalog = repeatMissions) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(MISSION_SAVE_KEY)
    if (!raw) return null
    const saved = JSON.parse(raw)
    if (saved.version !== 1 || !validMissionState(saved.state, catalog)) return null
    return saved.state
  } catch { return null }
}

export function saveMissionState(state, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(MISSION_SAVE_KEY, JSON.stringify({ version: 1, state }))
    return true
  } catch { return false }
}
