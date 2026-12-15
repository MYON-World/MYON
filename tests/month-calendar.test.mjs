import test from 'node:test'
import assert from 'node:assert/strict'
import { monthCalendar } from '../src/month-calendar.mjs'
const at = value => monthCalendar(Date.parse(value))
test('December 2026 starts on Tuesday; today is 16', () => {
  const c = at('2026-12-16T04:36:00+09:00')
  assert.deepEqual([c.year,c.month,c.today], [2026,12,16]); assert.equal(c.cells[2].day,1); assert.equal(c.cells.filter(Boolean).length,31); assert.equal(c.cells.filter(x=>x?.today).length,1); assert.equal(c.cells.find(x=>x?.today).day,16)
})
test('KST month and year rollover', () => {
  assert.equal(at('2026-12-31T14:59:59Z').month,12)
  assert.deepEqual([at('2026-12-31T15:00:00Z').year,at('2026-12-31T15:00:00Z').month,at('2026-12-31T15:00:00Z').today],[2027,1,1])
})
test('leap year and ordinary February', () => {
  assert.equal(at('2028-02-15T00:00:00Z').cells.filter(Boolean).length,29)
  assert.equal(at('2027-02-15T00:00:00Z').cells.filter(Boolean).length,28)
})
test('six week month and aligned blanks', () => {
  const c=at('2026-08-15T00:00:00Z'); assert.equal(c.cells.length,42); assert.equal(c.cells[6].day,1); assert.equal(c.cells[36].day,31); assert.equal(c.cells[37],null)
})
