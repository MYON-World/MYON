import test from 'node:test'
import assert from 'node:assert/strict'
import {missionProgress} from '../src/game-freight.js'
test('a paused mission keeps its completed work and resumes without counting time away',()=>{
 const startedAtMs=1000,durationMs=10000,endsAtMs=11000
 const paused={startedAtMs,durationMs,endsAtMs,pausedAtMs:4000,pausedTotalMs:0}
 assert.deepEqual(missionProgress(paused,100000),{percent:30,remainingMs:7000})
 const resumed={...paused,pausedAtMs:null,pausedTotalMs:6000,endsAtMs:17000}
 assert.deepEqual(missionProgress(resumed,10000),{percent:30,remainingMs:7000})
 assert.deepEqual(missionProgress(resumed,17000),{percent:100,remainingMs:0})
})
