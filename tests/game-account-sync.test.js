import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('account state syncs on login, foreground timer and successful acceptance',()=>{
 assert.ok(ui.includes("props.api('/api/game-state')"))
 assert.ok(ui.includes('watch(()=>props.account,async account=>'))
 assert.ok(ui.includes('loadedAccount.value===props.account'))
 assert.match(ui,/timer=setInterval\(\(\)=>\{if\(!document\.hidden&&props\.account\)\{void syncProgress\(\);void loadWorldLocation\(\)\}\},15000\)/)
 assert.ok(!ui.includes('class="save-note"'))
 assert.ok(ui.includes('transactGame({type:\'load\',nowMs:now()})'))
})
