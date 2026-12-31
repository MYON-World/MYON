import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readdir,readFile} from 'node:fs/promises'
import worker from '../worker/src/index.js'
import {rentDueAt,settlePropertyRents} from '../worker/src/game-property-lease.js'
import {propertyListingsForRegion,studioPrice} from '../worker/src/content/property/0/user-actions/listings.js'
const origin='https://myon-world.github.io'
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('')
test('rent due preserves original Korean calendar day and clamps shorter months',()=>{
 const signed=Date.parse('2027-01-31T15:00:00+09:00')
 assert.equal(rentDueAt(signed,1),Date.parse('2027-02-28T15:00:00+09:00'))
 assert.equal(rentDueAt(signed,2),Date.parse('2027-03-31T15:00:00+09:00'))
})
test('signed regional lease charges once, changes residence and collects prospective rent only when due',async t=>{
 const sqlite=new DatabaseSync(':memory:')
 const migrations=new URL('../worker/migrations/',import.meta.url)
 for(const f of (await readdir(migrations)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(await readFile(new URL(f,migrations),'utf8'))
 const env={DB:{prepare(sql){return{bind(...args){const p=sqlite.prepare(sql);return{first:async()=>p.get(...args)||null,all:async()=>({results:p.all(...args)}),run:async()=>({meta:p.run(...args)})}}}}}}
 let now=Date.parse('2027-01-31T15:00:00+09:00');t.mock.method(Date,'now',()=>now)
 const ta='a'.repeat(72),tb='b'.repeat(72),tc='c'.repeat(72),region='4111710700'
 for(const [token,sub] of [[ta,'a'],[tb,'a'],[tc,'c']]){
  sqlite.prepare('INSERT OR IGNORE INTO myon_users VALUES(?,?,?,?)').run(sub,sub+'@example.invalid',sub,now)
  sqlite.prepare('INSERT INTO myon_sessions VALUES(?,?,?)').run(await digest(token),sub,now+90*86400000)
 }
 const call=(token,path,body)=>worker.fetch(new Request('https://worker.invalid'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)
 const balance=sub=>sqlite.prepare('SELECT balance_m AS balance FROM game_bank_accounts WHERE google_sub=?').get(sub).balance
 const leasePath='/api/game-property-lease',charPath='/api/game-character'
 try{
  for(const [token,sub] of [[ta,'a'],[tc,'c']]){
   assert.equal((await call(token,charPath,{name:sub==='a'?'계약자':'이웃',gender:'male',startRegionCode:region})).status,200)
   sqlite.prepare('INSERT INTO game_bank_accounts(google_sub,balance_m,opened_at_ms) VALUES(?,?,?)').run(sub,sub==='a'?18000:1000,now)
  }
  const terms={listingId:'sample-housing-001',areaM2:24,depositM:3600,rentM:120,signature:'계약자'}
  assert.equal((await call(ta,leasePath,terms)).status,409)
  for(const sub of ['a','c'])sqlite.prepare("INSERT INTO game_local_locations(google_sub,device_id,region_code,place_id,version) VALUES (?,'legacy',?,'property',1)").run(sub,region)
  assert.equal((await call(ta,leasePath,{...terms,rentM:1})).status,400)
  assert.equal((await call(ta,leasePath,{...terms,signature:'잘못된 서명'})).status,400)
  assert.equal((await call(tc,leasePath,{...terms,signature:'이웃'})).status,409)
  assert.equal(balance('c'),1000)
  assert.equal(balance('a'),18000)
  const res=await Promise.all([call(ta,leasePath,terms),call(tb,leasePath,terms)])
  assert.deepEqual(res.map(r=>r.status),[200,200])
  const receipt=await res[0].json()
  assert.equal(receipt.character.residence.tenure,'rented')
  assert.equal(receipt.character.residence.areaM2,24)
  assert.equal(receipt.lease.nextDueAtMs,rentDueAt(now,1))
  assert.equal(balance('a'),14280)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM game_property_leases').get().n,1)
  assert.equal(sqlite.prepare('SELECT resident_sub FROM game_properties WHERE starter_for_sub=?').get('a').resident_sub,null)
  const info=await (await call(tc,leasePath)).json()
  assert.deepEqual(info.occupiedListingIds,['sample-housing-001'])
  sqlite.prepare('UPDATE game_bank_accounts SET balance_m=10000 WHERE google_sub=?').run('c')
  assert.equal((await call(tc,leasePath,{...terms,signature:'이웃'})).status,409)
  assert.equal(balance('c'),10000)
  now=receipt.lease.nextDueAtMs-1;await settlePropertyRents(env.DB,now);assert.equal(balance('a'),14280)
  now++;await Promise.all([settlePropertyRents(env.DB,now),settlePropertyRents(env.DB,now)])
  assert.equal(balance('a'),14160)
  const after=(await (await call(tb,leasePath)).json()).lease
  assert.equal(after.nextDueAtMs,rentDueAt(receipt.lease.signedAtMs,2))
  sqlite.prepare('UPDATE game_bank_accounts SET balance_m=100 WHERE google_sub=?').run('a')
  now=after.nextDueAtMs;await settlePropertyRents(env.DB,now);assert.equal(balance('a'),100)
  assert.equal((await (await call(ta,leasePath)).json()).lease.nextDueAtMs,now)
  sqlite.prepare('UPDATE game_bank_accounts SET balance_m=500 WHERE google_sub=?').run('a')
  await settlePropertyRents(env.DB,now);assert.equal(balance('a'),380)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM game_property_rent_payments').get().n,3)
 }finally{sqlite.close()}
})

test('the same area-based studio prices apply to all five listings and future regions',()=>{assert.deepEqual(studioPrice(16),{depositM:2400,priceM:80});assert.deepEqual(studioPrice(40),{depositM:6000,priceM:200});for(const l of propertyListingsForRegion('4111710700').housing){assert.equal(l.depositM,l.areaM2*150);assert.equal(l.priceM,l.areaM2*5)}assert.deepEqual(propertyListingsForRegion('3611010100'),propertyListingsForRegion('4111710700'))})
