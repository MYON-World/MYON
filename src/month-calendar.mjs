const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric'
})

export function monthCalendar(nowMs = Date.now()) {
  const parts = Object.fromEntries(formatter.formatToParts(nowMs).map(({ type, value }) => [type, value]))
  const year = Number(parts.year), month = Number(parts.month), today = Number(parts.day)
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const size = Math.ceil((first + last) / 7) * 7
  const cells = Array.from({ length: size }, (_, i) => {
    const day = i - first + 1
    return day >= 1 && day <= last ? { day, today: day === today } : null
  })
  return { year, month, today, cells }
}
