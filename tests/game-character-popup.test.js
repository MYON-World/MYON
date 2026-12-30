import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const ui=readFileSync(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('world character marker opens the existing character panel as a closable popup',()=>{
 assert.match(ui,/aria-label="캐릭터 정보 열기"[^>]+@click="openCharacterPopup"/)
 assert.match(ui,/selectGameTab\('character',true\)/)
 assert.match(ui,/aria-label="캐릭터 정보 닫기" @click="closeCharacterPopup"/)
 assert.match(ui,/async function closeCharacterPopup\(\)\{\s*closeGamePanel\(\)/)
 assert.match(ui,/gameTab.value='world'/)
 assert.match(ui,/worldMarker.value\?\.focus/)
 assert.match(ui,/\.game-scroll\.character-popup/)
 assert.equal((ui.match(/aria-label="개인 업그레이드"/g)||[]).length,1)
})
