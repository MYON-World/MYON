import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {settleBankRewards,readBankAccount} from '../worker/src/game-bank.js'
test('bank payouts are account-scoped, completion-gated, and idempotent',async()=>{
 const sql=new DatabaseSync(':memory:')
 try{
  sql.exec(`CREATE TABLE game_characters(google_sub TEXT PRIMARY KEY);
  CREATE TABLE game_mission_claims(mission_id TEXT PRIMARY KEY,google_sub TEXT,started_at INTEGER,duration_ms INTEGER,reward_amount INTEGER);
  INSERT INTO game_characters VALUES ('a'),('b');`)
  for(const name of ['0018_game_bank_accounts.sql','0019_game_bank_reward_payouts.sql'])
   sql.exec(readFileSync(new URL('../worker/migrations/'+name,import.meta.url),'utf8'))
  sql.exec(`INSERT INTO game_bank_accounts VALUES ('a',0,100),('b',0,100);
  INSERT INTO game_mission_claims VALUES
   ('before','a',0,99,700),('complete','a',90,30,1200),('pending','a',140,60,500),
   ('no-quote','a',90,30,NULL),('other','b',110,10,800);`)
  sql.exec('ALTER TABLE game_mission_claims ADD COLUMN paused_at_ms INTEGER; ALTER TABLE game_mission_claims ADD COLUMN paused_total_ms INTEGER NOT NULL DEFAULT 0; ALTER TABLE game_mission_claims ADD COLUMN paused_reason TEXT; ALTER TABLE game_mission_claims ADD COLUMN region_code TEXT; ALTER TABLE game_mission_claims ADD COLUMN device_id TEXT NOT NULL DEFAULT \'legacy\';')
  const db={prepare(query){const statement=sql.prepare(query);return{bind(...args){return{async run(){return statement.run(...args)},async first(){return statement.get(...args)}}}}}}
  await settleBankRewards(db,'a',150)
  assert.equal((await readBankAccount(db,'a')).balanceM,1200)
  assert.equal((await readBankAccount(db,'b')).balanceM,0)
  await Promise.all([settleBankRewards(db,'a',150),settleBankRewards(db,'a',150)])
  assert.equal((await readBankAccount(db,'a')).balanceM,1200)
  sql.exec("UPDATE game_mission_claims SET paused_at_ms=150 WHERE mission_id='pending'")
  await settleBankRewards(db,'a',200)
  assert.equal((await readBankAccount(db,'a')).balanceM,1200)
  sql.exec("UPDATE game_mission_claims SET paused_at_ms=NULL,paused_total_ms=50 WHERE mission_id='pending'")
  await settleBankRewards(db,'a',249)
  assert.equal((await readBankAccount(db,'a')).balanceM,1200)
  await settleBankRewards(db,'a',250)
  assert.equal((await readBankAccount(db,'a')).balanceM,1700)
  await settleBankRewards(db,'a',250)
  assert.equal((await readBankAccount(db,'a')).balanceM,1700)
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM game_bank_reward_payouts').get().n,2)
  await settleBankRewards(db,'b',200)
  assert.equal((await readBankAccount(db,'b')).balanceM,800)
 }finally{sql.close()}
})
