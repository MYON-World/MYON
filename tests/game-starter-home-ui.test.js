import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('character info shows its assigned residence without a property market',()=>{
 assert.ok(ui.includes('{{residenceName}}'))
 assert.ok(ui.includes("studio:'원룸'"))
 assert.ok(!ui.includes('{{character.residence.label}}'))
 assert.ok(ui.includes('character.residence.areaM2'))
 assert.ok(!ui.includes('기본 무료 거주'))
 assert.ok(ui.includes('<strong>{{residenceName}}</strong><small>{{character.residence.areaM2}}㎡</small>'))
 assert.ok(ui.includes('data.character?.startRegionCode&&!data.character.residence'))
 assert.ok(ui.includes('class="home-retry"'))
})
