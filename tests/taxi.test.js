import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createTaxi, startTaxi, stopTaxi, settleTaxi, taxiDisplay, formatDuration, TRIP_MS, TRIP_FARE } from '../src/taxi.js'

test('taxi starts with no revenue and pays only after a full trip', () => {
  const idle = createTaxi()
  assert.equal(settleTaxi(idle, 100000), idle)
  const driving = startTaxi(idle, 100)
  assert.equal(startTaxi(driving, 200), driving)
  assert.equal(settleTaxi(driving, 100 + TRIP_MS - 1), driving)
  const first = settleTaxi(driving, 100 + TRIP_MS)
  assert.equal(first.trips, 1)
  assert.equal(first.revenue, TRIP_FARE)
  assert.equal(settleTaxi(first, 100 + TRIP_MS), first)
  assert.equal(taxiDisplay(first, 100 + TRIP_MS).seconds, 10)
})

test('delayed ticks settle every completed trip exactly once', () => {
  const state = settleTaxi(startTaxi(createTaxi(), 100), 100 + TRIP_MS * 1000 + 500)
  assert.equal(state.trips, 1000)
  assert.equal(state.revenue, 1000 * TRIP_FARE)
  assert.equal(settleTaxi(state, 100 + TRIP_MS * 1000 + 500), state)
  assert.equal(taxiDisplay(state, 100 + TRIP_MS * 1000 + 500).progress, 500)
})

test('stopping settles finished trips and cancels the partial trip; restart keeps totals', () => {
  const stopped = stopTaxi(startTaxi(createTaxi(), 100), 15100)
  assert.equal(stopped.trips, 1)
  assert.equal(stopped.elapsed, 15000)
  assert.equal(stopped.running, false)
  assert.equal(stopTaxi(stopped, 20000), stopped)
  assert.equal(settleTaxi(stopped, 200000), stopped)
  const restarted = startTaxi(stopped, 25000)
  assert.equal(restarted.nextAt, 35000)
  assert.equal(taxiDisplay(restarted, 29000).elapsed, 19)
  assert.equal(stopTaxi(restarted, 35000).trips, 2)
  assert.equal(formatDuration(3661), '01:01:01')
})

test('game starts with taxi selection and no story or mission imports', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  assert.match(app, /운송 \/ 교통/)
  assert.match(app, /@click="enterTaxi"/)
  assert.match(app, /@click="toggleTaxi"/)
  assert.match(app, /<nav v-if="entered"/)
  assert.doesNotMatch(app, /TransportMission|openingText|localStorage|경영/)
})
