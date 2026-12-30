import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('account connection errors and retry action appear only inside the mission board',()=>{
 const markup=ui.slice(ui.indexOf('<template>'),ui.indexOf('<style scoped>'))
 const start=markup.indexOf('aria-label="서버 임무판"'),end=markup.indexOf('aria-label="진행 중인 임무"')
 assert.ok(start>0&&end>start)
 assert.ok(markup.slice(start,end).includes('<p v-if="error" class="game-notice" role="alert">'))
 assert.ok(markup.slice(start,end).includes('@click="update()">다시 시도'))
 assert.ok(!markup.slice(0,start).includes('v-if="error"'))
 assert.ok(!markup.slice(end).includes('v-if="error"'))
 assert.ok(markup.includes("!state&&gameTab==='dashboard'"))
})

test('mission board header switches login button to connected status; manual refresh is only an error retry',()=>{
 const header=ui.slice(ui.indexOf('class="status-heading mission-board-heading"'),ui.indexOf('<small v-if="!account" class="mission-auth-hint"'))
 assert.ok(header.includes('Google 로그인')&&header.includes('@click="loginOnly"'))
 assert.ok(header.includes('로그인 완료')&&header.includes('v-if="account"'))
 assert.ok(!ui.includes('class="mission-refresh"'))
 assert.ok(ui.includes('v-if="boardError" class="game-notice" role="alert">{{boardError}} <button type="button" :disabled="boardBusy" @click="loadBoard(true)">다시 시도'))
 assert.ok(ui.includes('props.nowMs>=refreshAt.value)void loadBoard()'))
})
