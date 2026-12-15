import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GOOGLE_CLIENT_ID, GOOGLE_READ_SCOPE, buildMonthEventsUrl,
  calendarMonthLabel, eventStartLabel, fetchMonthEvents
} from '../src/google-calendar.js'

test('공개 웹 클라이언트 ID와 이벤트 읽기 전용 권한만 사용한다', () => {
  assert.match(GOOGLE_CLIENT_ID, /^\d+-[\w-]+\.apps\.googleusercontent\.com$/)
  assert.equal(GOOGLE_READ_SCOPE, 'https://www.googleapis.com/auth/calendar.events.readonly')
})

test('한국 표준시 기준 이번 달의 일정 최대 5개를 요청한다', () => {
  const url = new URL(buildMonthEventsUrl(Date.UTC(2026, 11, 14, 16, 0)))
  assert.equal(url.pathname, '/calendar/v3/calendars/primary/events')
  assert.equal(url.searchParams.get('timeMin'), '2026-11-30T15:00:00.000Z')
  assert.equal(url.searchParams.get('timeMax'), '2026-12-31T15:00:00.000Z')
  assert.equal(url.searchParams.get('maxResults'), '5')
  assert.equal(url.searchParams.get('singleEvents'), 'true')
  assert.equal(url.searchParams.get('orderBy'), 'startTime')
  assert.equal(url.searchParams.get('fields'), 'items(id,summary,start)')
  assert.equal(calendarMonthLabel(Date.UTC(2026, 11, 14, 16, 0)), '2026년 12월')
  const january = new URL(buildMonthEventsUrl(Date.UTC(2026, 11, 31, 15, 0)))
  assert.equal(january.searchParams.get('timeMin'), '2026-12-31T15:00:00.000Z')
})

test('종일 일정 및 표준시 시작 시간을 올바르게 보여준다', () => {
  assert.equal(eventStartLabel({date:'2026-12-15'}), '2026.12.15 · 종일')
  assert.match(eventStartLabel({dateTime:'2026-12-15T01:20:00Z'}), /10:20/)
  assert.equal(eventStartLabel({}), '시간 정보 없음')
})

test('조회 API에 인증 토큰을 헤더로만 넣고 최소 데이터를 표시한다', async () => {
  let fetched
  const events = await fetchMonthEvents('sample-token', Date.UTC(2026, 11, 15), async (url, options) => {
    fetched = {url,options}
    return {ok:true,json:async()=>({items:[
      {id:'a',summary:'회의',start:{date:'2026-12-15'}},
      {id:'b',start:{dateTime:'2026-12-15T01:00:00Z'}}
    ]})}
  })
  assert.equal(fetched.options.headers.Authorization, 'Bearer sample-token')
  assert.equal(fetched.options.method, 'GET')
  assert.equal(fetched.url.includes('sample-token'), false)
  assert.deepEqual(events.map(item => item.title), ['회의', '(제목 없음)'])
  assert.deepEqual(events.map(item => item.id), ['a', 'b'])
})

test('빈 일정과 만료된 권한을 안전하게 처리한다', async () => {
  assert.deepEqual(await fetchMonthEvents('token', Date.now(),async()=>({ok:true,json:async()=>({})})),[])
  await assert.rejects(
    fetchMonthEvents('token', Date.now(),async()=>({ok:false,status:401})),
    e => e.status===401
  )
  await assert.rejects(fetchMonthEvents(''), /연결/)
})
