import test from 'node:test'
import assert from 'node:assert/strict'
import { sampleClock, formatClock } from '../src/game-clock.js'

test('one tick per second and catch-up without duplicates', () => {
  let s = sampleClock(undefined, 10000)
  assert.equal(s.totalTicks, 0)
  s = sampleClock(s, 11000)
  assert.deepEqual([s.elapsed, s.totalTicks], [1, 1])
  s = sampleClock(s, 16000)
  assert.deepEqual([s.elapsed, s.totalTicks], [5, 6])
  s = sampleClock(s, 16099)
  assert.deepEqual([s.elapsed, s.totalTicks], [0, 6])
  s = sampleClock(s, 14000)
  assert.deepEqual([s.elapsed, s.totalTicks], [0, 6])
  s = sampleClock(s, 17000)
  assert.deepEqual([s.elapsed, s.totalTicks], [1, 7])
})
test('Korean standard time and date rollover', () => {
  assert.deepEqual(formatClock(Date.UTC(2026, 11, 9, 10, 54)), { time: '19:54', date: '2026.12.09' })
  assert.deepEqual(formatClock(Date.UTC(2026, 11, 9, 15, 0)), { time: '00:00', date: '2026.12.10' })
})
