// 사용자가 구성하는 간단한 기능을 안전한 사전 정의 동작으로 실행한다.
export function makeFeature({ name, kind, target, duration }) {
  const title = String(name ?? '').trim()
  if (!title || title.length > 30) throw new Error('기능 이름은 1~30자로 입력해 주세요.')
  if (!['counter', 'timer'].includes(kind)) throw new Error('작동 방식을 선택해 주세요.')

  if (kind === 'counter') {
    const count = Number(target)
    if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('목표 횟수는 1~50으로 입력해 주세요.')
    return { name: title, kind, target: count, duration: 0 }
  }

  const seconds = Number(duration)
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 60) throw new Error('작동 시간은 1~60초로 입력해 주세요.')
  return { name: title, kind, target: 1, duration: seconds }
}

export function initialFeatureRun(feature) {
  return { count: 0, remaining: feature.kind === 'timer' ? feature.duration : 0, running: false, done: false }
}

export function activateFeature(feature, state) {
  if (!state || state.done) return state
  if (feature.kind === 'counter') {
    const count = Math.min(state.count + 1, feature.target)
    return { ...state, count, done: count === feature.target }
  }
  return state.running ? state : { ...state, running: true }
}

export function tickFeature(feature, state) {
  if (!state || feature.kind !== 'timer' || !state.running || state.done) return state
  const remaining = Math.max(0, state.remaining - 1)
  return { ...state, remaining, running: remaining > 0, done: remaining === 0 }
}
