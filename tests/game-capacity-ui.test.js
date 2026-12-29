import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('personal upgrade and shared missions have independent controls and server quota',()=>{
 assert.ok(ui.includes('aria-label="개인 업그레이드"'))
 assert.ok(ui.includes("props.api('/api/game-upgrades/start'"))
 assert.ok(ui.includes('progress(activeUpgrade).percent'))
 assert.ok(ui.includes('activeMissions.value.length>=missionLimit.value'))
 assert.ok(ui.includes('activeMissions.length /')||ui.includes('{{activeMissions.length}} / {{missionLimit}}건'))
 assert.ok(ui.includes('upgradeBusy||loginBusy||!clockReady'))
})
