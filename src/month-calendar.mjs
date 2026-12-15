import { holidays, holidayDataThrough } from './holidays.mjs'

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric'
})
export const MAX_MONTH_OFFSET = 12
export function clampMonthOffset(offset) {
  return Math.max(0, Math.min(MAX_MONTH_OFFSET, Number.isFinite(offset) ? Math.trunc(offset) : 0))
}
const pad = n => String(n).padStart(2, '0')

export function monthCalendar(nowMs = Date.now(), offset = 0) {
  const parts = Object.fromEntries(formatter.formatToParts(nowMs).map(({ type, value }) => [type, value]))
  const currentYear = Number(parts.year), currentMonth = Number(parts.month)
  const actualDay = Number(parts.day)
  const date = new Date(Date.UTC(currentYear, currentMonth - 1 + clampMonthOffset(offset), 1))
  const year = date.getUTCFullYear(), month = date.getUTCMonth() + 1
  const today = year === currentYear && month === currentMonth ? actualDay : null
  const key = year + '-' + pad(month)
  const first = date.getUTCDay()
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const size = Math.ceil((first + last) / 7) * 7
  const cells = Array.from({ length: size }, (_, i) => {
    const day = i - first + 1
    if (day < 1 || day > last) return null
    return { day, today: day === today, holiday: holidays[key + '-' + pad(day)] || null }
  })
  return { year, month, today, cells, holidayDataAvailable: key >= '2026-12' && key <= holidayDataThrough }
}
