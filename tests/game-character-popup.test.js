import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const ui=readFileSync(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('world marker toggles two choices and both existing panels are closable',()=>{
 assert.match(ui,/aria-label="내 위치 메뉴"[^>]+@click="toggleWorldMenu"/)
 assert.match(ui,/openWorldPanel\('character'\)/)
 assert.match(ui,/openWorldPanel\('missions'\)/)
 assert.match(ui,/aria-label="팝업 닫기" @click="closeWorldPanel"/)
 assert.match(ui,/async function closeWorldPanel\(\)\{\s*const wasFacility=gameTab\.value==='facility'\s*if\(bankSceneActive\.value&&bankService\.value==='missions'&&!await changeBankWork\(false\)\)return\s*if\(adminSceneActive\.value&&adminArea\.value==='staff'&&!await changeAdminWork\(false\)\)return\s*if\(propertySceneActive\.value&&propertyService\.value==='staff'&&!await changePropertyWork\(false\)\)return\s*closeGamePanel\(\)/)
 assert.match(ui,/gameTab.value='world'/)
 assert.match(ui,/worldMenuOpen=ref\(true\)/)
 assert.match(ui,/aria-label="메뉴 닫기" @click="closeWorldMenu"/)
 assert.match(ui,/worldMarker.value\?\.focus/)
 assert.match(ui,/\.game-scroll\.character-popup/)
 assert.equal((ui.match(/aria-label="개인 업그레이드"/g)||[]).length,1)
})

test('facility panel closes other menus and exposes the bank account action',()=>{
 assert.match(ui,/worldMenuOpen\.value=false;selectedPlace\.value=''/)
 assert.match(ui,/facilityMenuOpen\.value=true;gameTab\.value='facility'/)
 assert.match(ui,/계좌 신설/)
 assert.match(ui,/facilityMenuOpen\.value=false;selectedPlace\.value=''/)
})
