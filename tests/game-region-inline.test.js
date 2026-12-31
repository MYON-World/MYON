import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('mobile regional activity renders ordinary activity panels inline, except dedicated bank scene',()=>{
 assert.match(ui,/inlineRegionPanel=computed\(\(\)=>isRegionPage\.value&&!desktopLayout\.value\)/)
 assert.match(ui,/<Teleport defer :to="regionPanelTarget" :disabled="!inlineActivityPanel">/)
 assert.match(ui,/regionPanelTarget=computed\(\(\)=>inlineRegionPanel\.value\?'#region-inline-'\+panelTab\.value/)
 assert.match(ui,/visitRegionFacility\(group\.place\)[^>]*>[^<]*<\/button>\s*<div :id="'region-inline-'\+group\.place"/)
 assert.match(ui,/toggleRegionPersonal\('character'\)[^>]*>캐릭터<\/button>\s*<div id="region-inline-character"/)
 assert.match(ui,/:inert="bankSceneActive\|\|\(!desktopLayout&&!inlineRegionPanel&&gameTab!=='world'\)"/)
 assert.match(ui,/inlineActivityPanel=computed\(\(\)=>inlineRegionPanel\.value&&!bankSceneActive\.value\)/)
 assert.match(ui,/\.game-scroll\.character-popup\.region-inline-panel \{ position:static;[^}]*box-shadow:none/)
 assert.match(ui,/function toggleRegionGroup\(id\)\{if\(locationBusy\.value\)return;if\(gameTab\.value!=='world'\)closeGamePanel\(\)/)
})
