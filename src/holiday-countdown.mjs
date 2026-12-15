import { holidays } from './holidays.mjs'

export function upcomingHolidays(nowMs, entries = holidays) {
  const DAY = 86400000
  const KST = 9 * 3600000
  const today = Math.floor((nowMs + KST) / DAY)
  const local = new Date(nowMs + KST)
  const limit = Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 13, 1) / DAY
  const pad = n => String(n).padStart(2, '0')
  return Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)).flatMap(([date, name]) => {
    const start = Date.parse(date + 'T00:00:00+09:00')
    const day = Math.floor((start + KST) / DAY)
    if (day < today || day >= limit) return []
    const dday = day - today
    const seconds = Math.max(0, Math.ceil((start - nowMs) / 1000))
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor(seconds / 3600) % 24
    const minutes = Math.floor(seconds / 60) % 60
    const clock = [hours, minutes, seconds % 60].map(pad).join(':')
    return [{ date, name, dday, seconds, remaining: days + '일 ' + clock }]
  })
}
