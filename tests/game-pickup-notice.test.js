import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('NPC pickup notice disappears after five seconds and timer resets on new pickup',()=>{
 assert.match(ui,/pickupCount.value=count;clearTimeout\(pickupTimer\)/)
 assert.match(ui,/pickupTimer=setTimeout\(\(\)=>\{pickupCount.value=0\},5000\)/)
 assert.match(ui,/clearInterval\(timer\);clearTimeout\(pickupTimer\)/)
})
