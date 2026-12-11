export function createTransportMission() {
  return { kind: 'check', phase: 'offered', completed: false }
}

export function acceptTransportMission(state) {
  if (state.phase !== 'offered') return state
  return { ...state, phase: 'accepted', completed: false }
}

export function moveTransport(state) {
  if (state.phase !== 'accepted') return state
  return { kind: 'repeat', phase: 'offered', completed: true }
}

export function readOpening(text) {
  const [narration, speaker, dialogue] = text.trim().split(/\r?\n\s*\r?\n/)
  return { narration, speaker: speaker.replace(/^\*\*|\*\*$/g, ''), dialogue }
}
