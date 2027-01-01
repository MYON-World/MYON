import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('character information hides residence while the existing home page and data remain available',()=>{
 assert.ok(ui.includes('{{residenceName}}'))
 assert.ok(ui.includes("studio:'원룸'"))
 assert.ok(!ui.includes('{{character.residence.label}}'))
 assert.ok(ui.includes('character.residence.areaM2'))
 assert.ok(!ui.includes('기본 무료 거주'))
 assert.ok(ui.includes('<strong>{{residenceName}}</strong><small>{{character.residence.areaM2}}㎡</small>'))
 assert.ok(ui.includes('data.character?.startRegionCode&&!data.character.residence'))
 const start=ui.indexOf('aria-label="캐릭터 정보" v-show');const end=ui.indexOf('</section>',start);const info=ui.slice(start,end)
 assert.doesNotMatch(info,/거주지|residenceName|기본 원룸|home-retry/)
 assert.ok(info.includes('<dt>자금</dt>'))
 assert.ok(ui.includes('aria-label="원룸"'))
})
