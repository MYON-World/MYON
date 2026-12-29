import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('NPC pickup card is disabled and replaced after five seconds per slot',()=>{
 assert.ok(ui.includes('pickupTimers.set(slot,setTimeout('))
 assert.ok(ui.includes('},5000))'))
 assert.ok(ui.includes('pickupCards.value=pickupCards.value.filter(m=>missionSlot(m)!==slot)'))
 assert.ok(ui.includes('v-if="mission.npcPicked" class="npc-picked-label"'))
 assert.ok(ui.includes('clearInterval(timer);clearPickups()'))
})
