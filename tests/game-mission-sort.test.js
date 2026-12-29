import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gameFields} from '../worker/src/game-fields.js'
const page=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('mission board uses total duration, including days, and supports both directions',()=>{
 assert.match(page,/v-for="mission in sortedOffers"/)
 assert.match(page,/a\.durationMs-b\.durationMs:b\.durationMs-a\.durationMs/)
 assert.match(page,/Math\.floor\(sec\/86400\)/)
 const find=id=>gameFields.find(f=>f.id===id).missions
 assert.ok(find('building-work').every(m=>m.durationMs>=86400000))
 assert.ok(find('sea-cargo').some(m=>m.durationMs>=7*86400000))
 assert.ok(find('taxi').every(m=>m.durationMs>=10*60000))
})
