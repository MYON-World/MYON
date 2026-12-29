import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('dashboard separates the three status sections from shared mission browsing',()=>{
 const dashboardSections=['전체 운영 현황','개인 업그레이드','진행 중인 임무']
 for(const name of dashboardSections)assert.ok(ui.includes('aria-label="'+name+'" v-show="gameTab===\'dashboard\'"'))
 assert.ok(ui.includes('aria-label="서버 임무판" v-show="gameTab===\'missions\'"'))
 const positions=dashboardSections.map(name=>ui.indexOf('aria-label="'+name+'"'))
 assert.ok(positions[0]<positions[1]&&positions[1]<positions[2])
 assert.ok(ui.includes('aria-label="게임 하단 메뉴"'))
 assert.ok(ui.includes('disabled aria-label="설정 (잠김)"'))
 assert.ok(ui.includes("let initialTab='dashboard'"))
 assert.ok(ui.includes("selectGameTab('missions')"))
 assert.ok(ui.includes('.game-bottom-nav { flex-shrink:0;'))
 assert.ok(ui.includes('.game-scroll { flex:1;'))
})
