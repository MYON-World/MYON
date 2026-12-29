import test from 'node:test'
import assert from 'node:assert/strict'
import { sampleClock, formatClock, requestServerClock, serverClockNow } from '../src/game-clock.js'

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

test('public server clock anchors epoch time without login and advances without fetching again', async () => {
  const readings = [1000, 1200]
  const serverTime = Date.UTC(2026, 11, 29, 6)
  let calls = 0
  const anchor = await requestServerClock(async (url, options) => {
    calls++
    assert.equal(url, 'https://example.invalid/api/time')
    assert.equal(options.credentials, 'omit')
    assert.equal(options.cache, 'no-store')
    assert.equal(options.headers, undefined)
    return { ok: true, json: async () => ({serverTime}) }
  }, 'https://example.invalid/api/time', () => readings.shift())
  assert.equal(serverClockNow(anchor, 1200), serverTime + 100)
  assert.equal(serverClockNow(anchor, 6200), serverTime + 5100)
  assert.equal(calls, 1)
})
test('unavailable or invalid server time is rejected', async () => {
  await assert.rejects(requestServerClock(async () => ({ok:false}), '/api/time', () => 1000))
  await assert.rejects(requestServerClock(async () => ({ok:true, json:async () => ({serverTime:'invalid'})}), '/api/time', () => 1000))
})
