import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('PC and mobile share one mobile-first layout and no separate PC navigation',()=>{
 assert.match(ui,/const desktopLayout=ref\(false\)/)
 assert.doesNotMatch(ui,/window\.matchMedia\('/)
 assert.match(ui,/<nav v-if="desktopLayout" class="desktop-game-sidebar"/)
 assert.match(ui,/@media not all \{ \/\* Legacy PC-only presentation intentionally disabled/)
 assert.doesNotMatch(ui,/@media\s*\(min-width:\s*1024px\)/)
 assert.match(ui,/\.basic-game \{ max-width:560px; grid-template-columns:minmax\(0,1fr\)/)
 assert.match(ui,/\.game-scroll\.character-popup\.region-inline-panel \{ position:static;/)
 assert.doesNotMatch(ui,/id="world-location-menu"/)
})
