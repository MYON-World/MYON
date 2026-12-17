import test from 'node:test'
import assert from 'node:assert/strict'
import { mobileScheduleCards, nextUpcoming } from '../src/holiday-countdown.mjs'

test('mobile prioritizes next start or end over deletion and untimed rows', () => {
  const date = '2026-12-18'
  const schedules = [
    {id:'expired', date:'2026-12-17', time:'10:01'},
    {id:'long', date, time:'09:00', endDate:'2026-12-20', endTime:'12:00'},
    {id:'soon', date, time:'10:05', endTime:'10:30'},
    {id:'later', date, time:'11:00'},
    {id:'outside', date:'2027-01-22', time:'11:00'}
  ]
  const holidays = {[date]:'휴일'}
  for (const [time, first] of [['10:00','soon'], ['10:06','soon'], ['10:31','later'], ['11:01','long']]) {
    const now = Date.parse(date+'T'+time+':00+09:00')
    const cards = mobileScheduleCards(now, schedules, holidays)
    assert.equal(cards[0].id, first)
    assert.equal(cards[0].key, nextUpcoming(now, schedules, holidays).key)
    if (time === '10:00') assert.equal(cards.at(-1).id, 'expired')
    const past = cards.findIndex(row => row.state === 'past')
    if (past >= 0) assert.ok(cards.slice(past).every(row => row.state === 'past'))
    assert.ok(!cards.some(row => row.id === 'outside'))
  }
})
