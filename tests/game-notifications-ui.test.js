import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('character panel renders at most five account completion notices',()=>{
 assert.ok(ui.includes('aria-label="알림판" v-show="panelTab===\'character\'"'))
 assert.ok(ui.includes('state.value?.notifications||[]).slice(0,5)'))
 assert.ok(ui.includes('v-for="notice in notifications" :key="notice.id"'))
 assert.ok(ui.includes('notificationClock.format(notice.completedAtMs)'))
})
