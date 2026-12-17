import test from 'node:test'
import assert from 'node:assert/strict'
import { monthCalendar } from '../src/month-calendar.mjs'

test('mobile shows a complete month while desktop keeps its rolling week', () => {
  const now = Date.parse('2026-12-17T15:00:00Z')
  const { cells } = monthCalendar(now, 0, true)
  const days = cells.filter(day => !day.outside)
  assert.deepEqual(days.map(day => day.day), Array.from({length:31}, (_, i) => i + 1))
  assert.equal(days.find(day => day.today).date, '2026-12-18')
  assert.equal(days.some(day => day.nextWeek), false)
  assert.ok(days.find(day => day.day === 25).holiday)
  assert.equal(monthCalendar(now).cells.length, 7)
})

test('mobile follows the Seoul month boundary, including leap days and six-week months', () => {
  const now = Date.parse('2028-02-29T15:00:00Z')
  assert.equal(monthCalendar(now - 1, 0, true).cells.filter(c => !c.outside).length, 29)
  assert.equal(monthCalendar(now, 0, true).cells.find(c => c.today).day, 1)
  assert.equal(monthCalendar(now, 1, true).cells.length, 42)
})
