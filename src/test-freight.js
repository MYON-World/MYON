// Test-only local freight simulation. No account, server requests or durable saves.
const routes = [
  ['수원', '화성', '생활용품', 30],
  ['인천', '김포', '식자재', 45],
  ['평택', '천안', '산업 부품', 60],
  ['서울', '고양', '택배 물품', 30],
  ['대전', '세종', '사무용품', 45],
  ['부산', '김해', '포장 자재', 60]
]
export function makeFreightMission(id) {
  const [origin, destination, cargo, seconds] = routes[(id - 1) % routes.length]
  return { id, origin, destination, cargo, seconds }
}
export function createFreightState() {
  return { offers: [1, 2, 3].map(makeFreightMission), active: null, completed: 0, lastCompleted: null, nextId: 4 }
}
export function acceptFreight(state, id, nowMs) {
  if (state.active || !Number.isFinite(nowMs)) return state
  const mission = state.offers.find(item => item.id === id)
  if (!mission) return state
  return { ...state, offers: state.offers.filter(item => item.id !== id), active: { ...mission, startMs: nowMs, endMs: nowMs + mission.seconds * 1000 } }
}
export function advanceFreight(state, nowMs) {
  if (!state.active || nowMs < state.active.endMs || !Number.isFinite(nowMs)) return state
  return { ...state, active: null, completed: state.completed + 1, lastCompleted: state.active,
    offers: [...state.offers, makeFreightMission(state.nextId)], nextId: state.nextId + 1 }
}
export function freightProgress(active, nowMs) {
  if (!active) return { percent: 0, remaining: 0 }
  const span = active.endMs - active.startMs
  return { percent: Math.round(Math.min(1, Math.max(0, (nowMs - active.startMs) / span)) * 100),
    remaining: Math.ceil(Math.min(span, Math.max(0, active.endMs - nowMs)) / 1000) }
}
