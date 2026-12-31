import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('desktop uses a sidebar and lateral panel rather than the mobile popup overlay',()=>{
 assert.match(ui,/class="desktop-game-sidebar"/)
 assert.match(ui,/toggleDesktopPanel\('character'\)/)
 assert.match(ui,/toggleDesktopPanel\('missions'\)/)
 assert.match(ui,/\.desktop-panel-open \.world-view \{ left:var\(--desktop-info-width\)/)
 assert.match(ui,/\.game-scroll\.character-popup \{ inset:0 auto 0 0;[^}]*box-shadow:none/)
 assert.match(ui,/transform:translateX\(-100%\)/)
 assert.match(ui,/class="world-location-menu"/)
 assert.match(ui,/worldMarker.value\?\.focus/)
})
