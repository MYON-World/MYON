import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFile } from 'node:fs/promises'
import worker from '../worker/src/index.js'
const origin='https://myon-world.github.io'
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('')
test('new character is account-scoped, one-time, immutable and required for new work',async()=>{
 const sqlite=new DatabaseSync(':memory:')
 for(const f of ['0002_auth.sql','0011_game_characters.sql','0012_game_character_start_region.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+f,import.meta.url),'utf8'))
 const env={DB:{prepare(sql){return {bind(...args){const p=sqlite.prepare(sql);return {first:async()=>p.get(...args)||null,run:async()=>({meta:p.run(...args)})}}}}}}
 const ta='a'.repeat(72),tb='b'.repeat(72),tc='c'.repeat(72)
 for(const sub of ['a','b'])sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,Date.now())
 for(const [token,sub] of [[ta,'a'],[tb,'a'],[tc,'b']])sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,Date.now()+600000)
 const request=(token,body,path='/api/game-character')=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
 assert.equal((await request(null)).status,401)
 assert.deepEqual(await (await request(ta)).json(),{character:null})
 assert.equal((await request(ta,{name:'',gender:'male'})).status,400)
 assert.equal((await request(ta,{name:'가'.repeat(25),gender:'female'})).status,400)
 assert.equal((await request(ta,{name:'이름',gender:'invalid'})).status,400)
 const blocked=await request(ta,{missionId:'x',requestId:'x'},'/api/game-missions/accept')
 assert.equal(blocked.status,409);assert.equal((await blocked.json()).code,'CHARACTER_REQUIRED')
 assert.equal((await request(ta,{name:'마이온',gender:'female'})).status,400)
 assert.equal((await request(ta,{name:'마이온',gender:'female',startRegionCode:'9999999999'})).status,400)
 const chosen={name:'마이온',gender:'female',startRegionCode:'4111710700'}
 assert.equal((await request(ta,chosen)).status,200)
 assert.deepEqual(await (await request(tb)).json(),{character:chosen})
 assert.equal((await request(tb,chosen)).status,200)
 assert.equal((await request(tb,{name:'변경',gender:'male',startRegionCode:'4111710700'})).status,409)
 assert.deepEqual(await (await request(ta)).json(),{character:chosen})
 assert.equal((await request(tb,{...chosen,startRegionCode:'3611010100'})).status,409)
 assert.deepEqual(await (await request(tc)).json(),{character:null})
 // Earlier two-field records retain their identity and complete location once.
 sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender) VALUES (?,?,?)').run('b','기존','male')
 assert.deepEqual(await (await request(tc)).json(),{character:{name:'기존',gender:'male',startRegionCode:null}})
 const old={name:'기존',gender:'male',startRegionCode:'3611010100'}
 assert.equal((await request(tc,old)).status,200)
 assert.deepEqual(await (await request(tc)).json(),{character:old})
})
