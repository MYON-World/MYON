import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFile } from 'node:fs/promises'
import worker from '../worker/src/index.js'
const origin='https://myon-world.github.io'
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('')
test('new character is account-scoped, one-time, immutable and required for new work',async()=>{
 const sqlite=new DatabaseSync(':memory:')
 for(const f of ['0002_auth.sql','0011_game_characters.sql','0012_game_character_start_region.sql','0015_game_properties.sql'])sqlite.exec(await readFile(new URL('../worker/migrations/'+f,import.meta.url),'utf8'))
 const env={DB:{prepare(sql){return {bind(...args){const p=sqlite.prepare(sql);return {first:async()=>p.get(...args)||null,run:async()=>({meta:p.run(...args)})}}}}}}
 const ta='a'.repeat(72),tb='b'.repeat(72),tc='c'.repeat(72),td='d'.repeat(72)
 for(const sub of ['a','b','c'])sqlite.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,Date.now())
 for(const [token,sub] of [[ta,'a'],[tb,'a'],[tc,'b'],[td,'c']])sqlite.prepare('INSERT INTO myon_sessions VALUES (?,?,?)').run(await digest(token),sub,Date.now()+600000)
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
 const pair=await Promise.all([request(ta,chosen),request(tb,chosen)])
 assert.deepEqual(pair.map(r=>r.status),[200,200])
 const first=(await pair[0].json()).character,other=(await pair[1].json()).character
 assert.deepEqual(first,other)
 assert.deepEqual(first.residence,{id:'4111710700:studio:000001',regionCode:'4111710700',type:'studio',number:1,label:'원룸 000001호',areaM2:16,stage:0,tenure:'starter'})
 assert.deepEqual(await (await request(tb)).json(),{character:first})
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM game_properties').get().count,1)
 sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?)').run('c','이웃','male',chosen.startRegionCode)
 const neighbour=(await (await request(td)).json()).character
 assert.equal(neighbour.residence.label,'원룸 000002호')
 assert.equal(sqlite.prepare('SELECT owner_sub FROM game_properties WHERE resident_sub=?').get('a').owner_sub,null)
 assert.equal((await request(tb,chosen)).status,200)
 assert.equal((await request(tb,{name:'변경',gender:'male',startRegionCode:'4111710700'})).status,409)
 assert.deepEqual(await (await request(ta)).json(),{character:first})
 assert.equal((await request(tb,{...chosen,startRegionCode:'3611010100'})).status,409)
 assert.deepEqual(await (await request(tc)).json(),{character:null})
 // Earlier two-field records retain their identity and complete location once.
 sqlite.prepare('INSERT INTO game_characters (google_sub,name,gender) VALUES (?,?,?)').run('b','기존','male')
 assert.deepEqual(await (await request(tc)).json(),{character:{name:'기존',gender:'male',startRegionCode:null}})
 const old={name:'기존',gender:'male',startRegionCode:'3611010100'}
 assert.equal((await request(tc,old)).status,200)
 const oldComplete=(await (await request(tc)).json()).character
 assert.deepEqual({...oldComplete,residence:undefined},{...old,residence:undefined})
 assert.equal(oldComplete.residence.id,'3611010100:studio:000001')
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM game_properties').get().count,3)
 sqlite.close()
})
