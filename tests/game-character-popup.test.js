import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const ui=readFileSync(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('world marker toggles two choices and both existing panels are closable',()=>{
 assert.match(ui,/aria-label="내 위치 메뉴"[^>]+@click="toggleWorldMenu"/)
 assert.match(ui,/openWorldPanel\('character'\)/)
 assert.match(ui,/openWorldPanel\('missions'\)/)
 assert.match(ui,/aria-label="팝업 닫기" @click="closeWorldPanel"/)
 assert.match(ui,/async function closeWorldPanel\(\)\{\s*closeGamePanel\(\)/)
 assert.match(ui,/gameTab.value='world'/)
 assert.match(ui,/worldMenuOpen=ref\(initialTab==='world'\)/)
 assert.match(ui,/aria-label="메뉴 닫기" @click="closeWorldMenu"/)
 assert.match(ui,/worldMarker.value\?\.focus/)
 assert.match(ui,/\.game-scroll\.character-popup/)
 assert.equal((ui.match(/aria-label="개인 업그레이드"/g)||[]).length,1)
})
