import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const page=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('서버 임무판에서 직접 로그인할 수 있고 인증 완료 상태를 표시한다',()=>{
 assert.ok(page.includes('class="mission-login" :disabled="loginBusy" @click="loginOnly"'))
 assert.ok(page.includes("'Google 로그인'"))
 assert.ok(page.includes('function loginOnly(){afterLogin=null;props.login()}'))
 assert.ok(page.includes('로그인 완료'))
})
