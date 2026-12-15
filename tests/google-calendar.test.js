import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GOOGLE_CLIENT_ID, GOOGLE_READ_SCOPE, buildCalendarListUrl, buildMonthEventsUrl,
  calendarMonthLabel, eventStartLabel, fetchMonthEvents
} from '../src/google-calendar.js'

test('캘린더 목록과 일정 읽기 전용 권한만 사용한다', () => {
  assert.match(GOOGLE_CLIENT_ID, /^\d+-[\w-]+\.apps\.googleusercontent\.com$/)
  assert.deepEqual(GOOGLE_READ_SCOPE.split(' '), [
    'https://www.googleapis.com/auth/calendar.events.readonly',
    'https://www.googleapis.com/auth/calendar.calendarlist.readonly'
  ])
  const list = new URL(buildCalendarListUrl('next'))
  assert.equal(list.pathname, '/calendar/v3/users/me/calendarList')
  assert.equal(list.searchParams.get('minAccessRole'), 'reader')
  assert.equal(list.searchParams.get('showHidden'), 'true')
  assert.equal(list.searchParams.get('pageToken'), 'next')
})

test('한국 표준시 기준 이번 달의 개별 캘린더 일정을 요청한다', () => {
  const url = new URL(buildMonthEventsUrl(Date.UTC(2026, 11, 14, 16, 0), 'a/b@example.com', 'next'))
  assert.equal(url.pathname, '/calendar/v3/calendars/a%2Fb%40example.com/events')
  assert.equal(url.searchParams.get('timeMin'), '2026-11-30T15:00:00.000Z')
  assert.equal(url.searchParams.get('timeMax'), '2026-12-31T15:00:00.000Z')
  assert.equal(url.searchParams.get('maxResults'), '250')
  assert.equal(url.searchParams.get('singleEvents'), 'true')
  assert.equal(url.searchParams.get('orderBy'), 'startTime')
  assert.equal(url.searchParams.get('fields'), 'nextPageToken,items(id,summary,start)')
  assert.equal(url.searchParams.get('pageToken'), 'next')
  assert.equal(calendarMonthLabel(Date.UTC(2026, 11, 14, 16, 0)), '2026년 12월')
  const january = new URL(buildMonthEventsUrl(Date.UTC(2026, 11, 31, 15, 0)))
  assert.equal(january.searchParams.get('timeMin'), '2026-12-31T15:00:00.000Z')
})

test('종일 일정 및 표준시 시작 시간을 올바르게 보여준다', () => {
  assert.equal(eventStartLabel({date:'2026-12-15'}), '2026.12.15 · 종일')
  assert.match(eventStartLabel({dateTime:'2026-12-15T01:20:00Z'}), /10:20/)
  assert.equal(eventStartLabel({}), '시간 정보 없음')
})

test('기본 캘린더가 비어 있어도 모든 캘린더와 일정 페이지를 읽고 정렬한다', async () => {
  const calls = []
  const events = await fetchMonthEvents('sample-token', Date.UTC(2026, 11, 15), async (href, options) => {
    const url = new URL(href)
    const page = url.searchParams.get('pageToken')
    calls.push([url.pathname, page])
    assert.equal(options.headers.Authorization, 'Bearer sample-token')
    assert.equal(options.method, 'GET')
    assert.equal(href.includes('sample-token'), false)
    let data
    if (url.pathname.endsWith('/calendarList')) {
      data = page ? {items:[{id:'other',summary:'기타'}]} :
        {items:[{id:'primary',summary:'기본'},{id:'work',summaryOverride:'업무'}],nextPageToken:'list2'}
    } else if (url.pathname.endsWith('/primary/events')) data = {items:[]}
    else if (url.pathname.endsWith('/work/events')) {
      data = page ? {items:[{id:'b',start:{date:'2026-12-14'}}]} :
        {items:[{id:'a',summary:'회의',start:{dateTime:'2026-12-15T01:00:00Z'}}],nextPageToken:'events2'}
    } else data = {items:[{id:'a',summary:'약속',start:{date:'2026-12-15'}}]}
    return {ok:true,json:async()=>data}
  })
  assert.equal(calls.length, 6)
  assert.deepEqual(events.map(e=>[e.calendarId,e.id,e.title,e.calendarName]), [
    ['work','b','(제목 없음)','업무'],['other','a','약속','기타'],['work','a','회의','업무']
  ])
})

test('빈 캘린더 목록, 만료된 권한 및 일정 조회 실패를 처리한다', async () => {
  assert.deepEqual(await fetchMonthEvents('token', Date.now(),async()=>({ok:true,json:async()=>({})})),[])
  await assert.rejects(fetchMonthEvents('token', Date.now(),async()=>({ok:false,status:401})),e=>e.status===401)
  await assert.rejects(fetchMonthEvents('token', Date.now(),async url=>url.includes('/calendarList')
    ? {ok:true,json:async()=>({items:[{id:'work'}]})} : {ok:false,status:403}),e=>e.status===403)
  await assert.rejects(fetchMonthEvents(''), /연결/)
})
