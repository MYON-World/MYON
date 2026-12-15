// Read-only Google Calendar connectivity smoke test.
// OAuth access tokens and event lists live only in memory: never write into IndexedDB.
export const GOOGLE_CLIENT_ID = '582576757814-goqqtfm3d1kppssk7bnmj4j6ljfgkit4.apps.googleusercontent.com'
export const GOOGLE_READ_SCOPE = 'https://www.googleapis.com/auth/calendar.events.readonly https://www.googleapis.com/auth/calendar.calendarlist.readonly'

let gisLoadPromise = null
export function loadGoogleIdentity() {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2)
  if (gisLoadPromise) return gisLoadPromise

  gisLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    let done = false
    const timer = setTimeout(() => settle(new Error('구글 인증 라이브러리 연결 시간 초과')), 12000)

    function settle(error) {
      if (done) return
      done = true
      clearTimeout(timer)
      if (error) {
        script.remove()
        reject(error)
        return
      }
      const oauth = window.google?.accounts?.oauth2
      if (!oauth) { reject(new Error('구글 인증 라이브러리를 사용할 수 없습니다.')); return }
      resolve(oauth)
    }
    script.onload = () => settle()
    script.onerror = () => settle(new Error('구글 인증 라이브러리를 불러오지 못했습니다.'))
    document.head.appendChild(script)
  }).catch(error => {
    gisLoadPromise = null
    throw error
  })
  return gisLoadPromise
}

const KST_MS = 9 * 60 * 60 * 1000
const monthParts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit'
})

export function buildMonthEventsUrl(nowMs = Date.now(), calendarId = 'primary', pageToken = '') {
  const parts = Object.fromEntries(monthParts.formatToParts(new Date(nowMs))
    .filter(part => part.type === 'year' || part.type === 'month')
    .map(part => [part.type, Number(part.value)]))
  const start = new Date(Date.UTC(parts.year, parts.month - 1, 1) - KST_MS)
  const end = new Date(Date.UTC(parts.year, parts.month, 1) - KST_MS)
  const url = new URL('https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(calendarId) + '/events')
  url.searchParams.set('timeMin', start.toISOString())
  url.searchParams.set('timeMax', end.toISOString())
  url.searchParams.set('singleEvents', 'true')
  url.searchParams.set('orderBy', 'startTime')
  url.searchParams.set('maxResults', '250')
  url.searchParams.set('showDeleted', 'false')
  url.searchParams.set('timeZone', 'Asia/Seoul')
  url.searchParams.set('fields', 'nextPageToken,items(id,summary,start)')
  if (pageToken) url.searchParams.set('pageToken', pageToken)
  return url.href
}

export function calendarMonthLabel(nowMs = Date.now()) {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: 'long'
  }).format(new Date(nowMs))
}

export function eventStartLabel(start) {
  if (start?.date) return start.date.replaceAll('-', '.') + ' · 종일'
  if (!start?.dateTime) return '시간 정보 없음'
  const value = new Date(start.dateTime)
  if (Number.isNaN(value.getTime())) return '시간 정보 없음'
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).format(value)
}

export function buildCalendarListUrl(pageToken = '') {
  const url = new URL('https://www.googleapis.com/calendar/v3/users/me/calendarList')
  url.searchParams.set('minAccessRole', 'reader')
  url.searchParams.set('showHidden', 'true')
  url.searchParams.set('showDeleted', 'false')
  url.searchParams.set('maxResults', '250')
  url.searchParams.set('fields', 'nextPageToken,items(id,summary,summaryOverride)')
  if (pageToken) url.searchParams.set('pageToken', pageToken)
  return url.href
}

async function fetchPages(accessToken, buildUrl, fetcher) {
  const items = []
  let pageToken = ''
  do {
    const response = await fetcher(buildUrl(pageToken), {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + accessToken }
    })
    if (!response.ok) {
      const error = new Error('구글 일정 조회 실패')
      error.status = response.status
      throw error
    }
    const result = await response.json()
    if (Array.isArray(result.items)) items.push(...result.items)
    pageToken = result.nextPageToken || ''
  } while (pageToken)
  return items
}

export async function fetchMonthEvents(accessToken, nowMs = Date.now(), fetcher = fetch) {
  if (!accessToken) throw new Error('구글 계정 연결이 필요합니다.')
  const calendars = await fetchPages(accessToken, buildCalendarListUrl, fetcher)
  const entries = []
  const seen = new Set()
  for (const calendar of calendars) {
    if (!calendar.id || seen.has(calendar.id)) continue
    seen.add(calendar.id)
    const events = await fetchPages(accessToken,
      pageToken => buildMonthEventsUrl(nowMs, calendar.id, pageToken), fetcher)
    for (const { id, summary, start } of events) {
      entries.push({
        id, calendarId: calendar.id,
        calendarName: calendar.summaryOverride || calendar.summary || '캘린더',
        title: summary || '(제목 없음)', startLabel: eventStartLabel(start),
        sortTime: Date.parse(start?.dateTime || (start?.date ? start.date + 'T00:00:00+09:00' : '')) || 0
      })
    }
  }
  entries.sort((a, b) => a.sortTime - b.sortTime)
  return entries.map(({ sortTime, ...entry }) => entry)
}
