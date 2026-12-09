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
