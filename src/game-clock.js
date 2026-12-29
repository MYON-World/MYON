// Shared clock: one tick per elapsed real-world second, including delayed callbacks.
const formatter = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

export function sampleClock(previous, nowMs = Date.now()) {
  const second = Math.floor(nowMs / 1000)
  const baseline = previous?.tickSecond ?? second
  const elapsed = Math.max(0, second - baseline)
  return { nowMs, tickSecond: Math.max(baseline, second), elapsed, totalTicks: (previous?.totalTicks ?? 0) + elapsed }
}

export function formatClock(nowMs) {
  const parts = Object.fromEntries(formatter.formatToParts(nowMs).map(({type,value}) => [type,value]))
  return { time: `${parts.hour}:${parts.minute}`, date: `${parts.year}.${parts.month}.${parts.day}` }
}

// Anchor server epoch time to a monotonic elapsed-time source, independent of device clock edits.
export async function requestServerClock(fetcher, url, monotonicNow) {
  const sent = monotonicNow()
  const response = await fetcher(url, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error('Server time request failed')
  const { serverTime } = await response.json()
  const received = monotonicNow()
  if (!Number.isFinite(serverTime) || serverTime <= 0 || serverTime > 8.64e15 || !Number.isFinite(received - sent) || received < sent || received - sent > 10000) throw new Error('Invalid server time')
  return { serverMs: serverTime + (received - sent) / 2, monotonicMs: received }
}
export function serverClockNow(anchor, monotonicMs) {
  return Math.floor(anchor.serverMs + Math.max(0, monotonicMs - anchor.monotonicMs))
}
