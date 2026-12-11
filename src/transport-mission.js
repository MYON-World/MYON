export const MISSION_WAIT_MS = 10000

export function createTransportMission() {
  return { kind: 'check', phase: 'offered', completed: false }
}

export function acceptTransportMission(state) {
  if (state.phase !== 'offered') return state
  return { ...state, phase: 'accepted', completed: false }
}

export function moveTransport(state, nowMs = Date.now()) {
  if (state.phase !== 'accepted') return state
  return { kind: 'repeat', phase: 'waiting', completed: true, nextAt: nowMs + MISSION_WAIT_MS }
}

export function refreshTransportMission(state, nowMs = Date.now()) {
  if (state.phase !== 'waiting' || nowMs < state.nextAt) return state
  return { kind: 'repeat', phase: 'offered', completed: true }
}

export function remainingMissionSeconds(state, nowMs = Date.now()) {
  return state.phase === 'waiting' ? Math.max(0, Math.ceil((state.nextAt - nowMs) / 1000)) : 0
}

export function readOpening(text) {
  const [narration, speaker, dialogue] = text.trim().split(/\r?\n\s*\r?\n/)
  return { narration, speaker: speaker.replace(/^\*\*|\*\*$/g, ''), dialogue }
}
