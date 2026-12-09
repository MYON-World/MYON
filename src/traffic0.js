// 교통 0: 버스 한 대로 짧은 연습 운행을 체험한다.
export const TRAFFIC0_DURATION = 15

export const initialTraffic0 = Object.freeze({
  phase: 'ready',
  remaining: TRAFFIC0_DURATION,
  completed: 0
})

export function departTraffic0(current) {
  if (current.phase === 'running') return current
  return { ...current, phase: 'running', remaining: TRAFFIC0_DURATION }
}

export function tickTraffic0(current) {
  if (current.phase !== 'running') return current

  const remaining = Math.max(0, current.remaining - 1)
  if (remaining === 0) {
    return { ...current, phase: 'complete', remaining: 0, completed: current.completed + 1 }
  }
  return { ...current, remaining }
}
