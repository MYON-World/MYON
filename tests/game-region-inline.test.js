import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('mobile regional activity renders ordinary activity panels inline, except dedicated bank and administration scenes',()=>{
 assert.match(ui,/inlineRegionPanel=computed\(\(\)=>isRegionPage\.value&&!desktopLayout\.value\)/)
 assert.match(ui,/<Teleport defer :to="regionPanelTarget" :disabled="!inlineActivityPanel">/)
 assert.match(ui,/regionPanelTarget=computed\(\(\)=>inlineRegionPanel\.value\?'#region-inline-'\+panelTab\.value/)
 assert.match(ui,/visitRegionFacility\(group\.place\)[^>]*>[^<]*<\/button>\s*<div :id="'region-inline-'\+group\.place"/)
 assert.match(ui,/toggleRegionPersonal\('character'\)[^>]*>캐릭터<\/button>\s*<div id="region-inline-character"/)
 assert.match(ui,/:inert="bankSceneActive\|\|adminSceneActive\|\|\(!desktopLayout&&!inlineRegionPanel&&gameTab!=='world'\)"/)
 assert.match(ui,/inlineActivityPanel=computed\(\(\)=>inlineRegionPanel\.value&&!bankSceneActive\.value&&!adminSceneActive\.value\)/)
 assert.match(ui,/\.game-scroll\.character-popup\.region-inline-panel \{ position:static;[^}]*box-shadow:none/)
 assert.match(ui,/function toggleRegionGroup\(id\)\{if\(locationBusy\.value\)return;if\(gameTab\.value!=='world'\)closeGamePanel\(\)/)
})

test('administration arrival opens its season poster before the guide and resets each visit',()=>{
 assert.match(ui,/adminSceneActive=computed\(\(\)=>isRegionPage\.value&&gameTab\.value==='facility'&&panelTab\.value==='administration'\)/)
 assert.match(ui,/watch\(adminSceneActive,open=>\{if\(open\)adminIntroOpen\.value=true\}\)/)
 assert.match(ui,/<article v-if="adminIntroOpen" class="admin-season-card">/)
 assert.match(ui,/:src="adminPosterUrl"/)
 assert.match(ui,/@click="adminIntroOpen=false">행정센터 둘러보기/)
 assert.match(ui,/@click="adminIntroOpen=true">시즌 안내 다시 보기/)
})

test('administration guide has five independent lobby destinations and can return',()=>{
 for(const id of ['information','civil','registration','wiki','staff'])assert.match(ui,new RegExp("id:'"+id+"'"))
 assert.match(ui,/:src="adminLobbyUrl"/)
 assert.match(ui,/@click="adminArea=area.id"/)
 assert.match(ui,/@click="adminArea=''">← 종합 로비/)
 assert.match(ui,/watch\(adminSceneActive,open=>\{if\(open\)adminArea\.value=''\}\)/)
})
