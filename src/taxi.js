export const TRIP_MS = 10000
export const TRIP_FARE = 1000

export function createTaxi() {
  return { running: false, trips: 0, revenue: 0, elapsed: 0, startedAt: 0, nextAt: 0 }
}

export function settleTaxi(state, now = Date.now()) {
  if (!state.running || now < state.nextAt) return state
  const trips = Math.floor((now - state.nextAt) / TRIP_MS) + 1
  return { ...state, trips: state.trips + trips, revenue: state.revenue + trips * TRIP_FARE, nextAt: state.nextAt + trips * TRIP_MS }
}

export function startTaxi(state, now = Date.now()) {
  if (state.running) return state
  return { ...state, running: true, startedAt: now, nextAt: now + TRIP_MS }
}

export function stopTaxi(state, now = Date.now()) {
  if (!state.running) return state
  const settled = settleTaxi(state, now)
  return { ...settled, running: false, elapsed: settled.elapsed + Math.max(0, now - settled.startedAt), startedAt: 0, nextAt: 0 }
}

export function taxiDisplay(state, now = Date.now()) {
  const remaining = state.running ? Math.max(0, Math.min(TRIP_MS, state.nextAt - now)) : 0
  return {
    seconds: Math.ceil(remaining / 1000),
    progress: state.running ? TRIP_MS - remaining : 0,
    elapsed: Math.floor((state.elapsed + (state.running ? Math.max(0, now - state.startedAt) : 0)) / 1000)
  }
}

export function formatDuration(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}
