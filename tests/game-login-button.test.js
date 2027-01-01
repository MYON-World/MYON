import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const app=await readFile(new URL('../src/App.vue',import.meta.url),'utf8')
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('game entry opens locally without login',()=>{
 const game=app.slice(app.indexOf("v-else-if=\"page === 'game'\""),app.indexOf("v-else-if=\"page === 'schedule'\""))
 assert.match(game,/<BasicGame v-if="authReady"/)
 assert.match(game,/:api="deviceGameApi"/)
 assert.match(game,/:account="DEVICE_ACCOUNT"/)
 assert.doesNotMatch(game,/game-auth-world|startGoogleLogin|Google 로그인/)
})
test('character creation and status have no login, logout, or region chooser',()=>{
 const story=ui.slice(ui.indexOf('aria-label="첫 진입 스토리"'),ui.indexOf('aria-label="캐릭터 정보" v-show'))
 const character=ui.slice(ui.indexOf('aria-label="캐릭터 정보" v-show'),ui.indexOf('<template v-if="state">'))
 assert.doesNotMatch(story,/class="character-account"|로그아웃|StartRegionPicker|등록 주소/)
 assert.match(story,/@submit.prevent="registerCharacter"/)
 assert.doesNotMatch(character,/class="character-account"|로그아웃|StartRegionPicker|등록 주소/)
 assert.doesNotMatch(character,/@submit.prevent="registerCharacter"/)
 assert.doesNotMatch(ui,/class="desktop-game-auth"|class="mission-login-status"/)
})
