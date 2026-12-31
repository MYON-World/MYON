import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('bank visit opens a visual-novel encounter, offering account creation only when absent',async()=>{
 const art=await readFile(new URL('../public/assets/scenes/bank-counter.webp',import.meta.url))
 assert.equal(art.toString('ascii',8,12),'WEBP')
 assert.match(ui,/class="bank-encounter-art" :src="bankSceneUrl"/)
 assert.match(ui,/template v-if="bankReady&&!bankAccount"/)
 assert.match(ui,/template v-else-if="bankAccount"/)
 assert.match(ui,/v-if="bankAccount&&bankService==='account'"/)
 assert.match(ui,/v-if="bankAccount&&bankService==='missions'"/)
 assert.match(ui,/bankDialogueTimer=setInterval/)
 assert.match(ui,/@click="finishBankDialogue"/)
 assert.match(ui,/if\(arrivedFacility.value.id==='bank'\)\{bankService.value=''/)
})
