// Personal freight game. Server epoch time is supplied by the shared MYON clock.
const cargoTypes = [
  ['생활용품', 1, 300], ['식자재', 2, 500], ['산업 부품', 3, 1000],
  ['택배 물품', 1.5, 200], ['건축 자재', 4, 1500], ['포장 자재', 2.5, 700]
]
export function createMission(id) {
  const [cargo, distanceKm, weightKg] = cargoTypes[(id - 1) % cargoTypes.length]
  return { id, cargo, distanceM: Math.round(distanceKm * 1000), weightKg, durationMs: Math.round(distanceKm * 120000) }
}
export function createGameState() {
  return { id: 'main', version: 1, offers: [1,2,3].map(createMission), active: null, nextId: 4,
    completedCount: 0, totalDistanceM: 0, totalWeightKg: 0, lastCompleted: null }
}
export function advanceGame(state, nowMs) {
  if (!state.active || !Number.isFinite(nowMs) || nowMs < state.active.endsAtMs) return state
  const mission = state.active
  return { ...state, active: null, offers: [...state.offers, createMission(state.nextId)], nextId: state.nextId + 1,
    completedCount: state.completedCount + 1, totalDistanceM: state.totalDistanceM + mission.distanceM,
    totalWeightKg: state.totalWeightKg + mission.weightKg, lastCompleted: { ...mission, completedAtMs: mission.endsAtMs } }
}
export function applyGameAction(old, command = {}) {
  const state = advanceGame(old, command.nowMs)
  if (command.type !== 'accept' || state.active || !Number.isFinite(command.nowMs)) return state
  const mission = state.offers.find(item => item.id === command.missionId)
  if (!mission) return state
  return { ...state, offers: state.offers.filter(item => item.id !== mission.id),
    active: { ...mission, startedAtMs: command.nowMs, endsAtMs: command.nowMs + mission.durationMs } }
}
export function missionProgress(active, nowMs) {
  if (!active) return { percent: 0, remainingMs: 0 }
  const start = active.startedAtMs, end = active.endsAtMs
  if(active.pausedAtMs!=null||active.pausedTotalMs>0){
    const total=active.durationMs,clock=active.pausedAtMs??nowMs
    const elapsed=Number.isFinite(clock)?Math.max(0,Math.min(total,clock-start-(active.pausedTotalMs||0))):0
    return {percent:Math.floor(elapsed/total*100),remainingMs:total-elapsed}
  }
  const elapsed = Number.isFinite(nowMs) ? Math.max(0, Math.min(end - start, nowMs - start)) : 0
  return { percent: Math.floor(elapsed / (end - start) * 100), remainingMs: end - start - elapsed }
}
