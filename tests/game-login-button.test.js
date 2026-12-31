import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const app=await readFile(new URL('../src/App.vue',import.meta.url),'utf8')
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('game entry requires login and exposes one visible login button before loading game data',()=>{
 const game=app.slice(app.indexOf("v-else-if=\"page === 'game'\""),app.indexOf("v-else-if=\"page === 'schedule'\""))
 assert.match(game,/<BasicGame v-if="authReady&&user\?\.email"/)
 assert.match(game,/v-else class="game-auth-world"/)
 assert.match(game,/로그인하면 기존 캐릭터와 진행 기록을 불러옵니다/)
 assert.match(game,/@click="startGoogleLogin"/)
 assert.match(game,/:data-game-ready="String\(authReady&&!user\)"/)
})
test('signed-in account and logout are in the character panel, not the desktop sidebar or mission board',()=>{
 const character=ui.slice(ui.indexOf('aria-label="캐릭터 정보" v-show'),ui.indexOf('<template v-if="state">'))
 assert.match(character,/class="character-account" v-if="account"/)
 assert.match(character,/\{\{account\}\}/)
 assert.match(character,/@click="logout">로그아웃/)
 assert.doesNotMatch(ui,/class="desktop-game-auth"|class="mission-login-status"/)
 assert.match(app,/<BasicGame[^>]*:logout="logout"/)
})
