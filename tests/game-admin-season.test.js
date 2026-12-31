import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {DatabaseSync} from 'node:sqlite'
import {readAdminSeason,acknowledgeAdminSeason} from '../worker/src/game-admin-season.js'
import {ADMIN_SEASON_ID} from '../worker/src/content/administration/0/user-actions/season.js'
test('season acknowledgment is durable, per-account and per-season, and repeat acknowledgment is idempotent',async()=>{
 const sqlite=new DatabaseSync(':memory:')
 sqlite.exec('CREATE TABLE game_characters(google_sub TEXT PRIMARY KEY); INSERT INTO game_characters VALUES (\'a\'),(\'b\');')
 sqlite.exec(await readFile(new URL('../worker/migrations/0024_game_admin_season_views.sql',import.meta.url),'utf8'))
 const db={prepare:sql=>({bind:(...args)=>({first:async()=>sqlite.prepare(sql).get(...args),run:async()=>sqlite.prepare(sql).run(...args)})})}
 const json=(body,status=200)=>({body,status})
 try{
  assert.equal((await readAdminSeason(db,'a',json)).body.seen,false)
  assert.equal((await acknowledgeAdminSeason(db,'a',{seasonId:'old'},json,1)).status,409)
  sqlite.prepare('INSERT INTO game_admin_season_views VALUES (?,?,?)').run('a','old',1)
  assert.equal((await readAdminSeason(db,'a',json)).body.seen,false)
  assert.equal((await acknowledgeAdminSeason(db,'missing',{seasonId:ADMIN_SEASON_ID},json,2)).status,409)
  assert.equal((await acknowledgeAdminSeason(db,'a',{seasonId:ADMIN_SEASON_ID},json,2)).body.seen,true)
  assert.equal((await readAdminSeason(db,'a',json)).body.seen,true)
  assert.equal((await readAdminSeason(db,'b',json)).body.seen,false)
  await acknowledgeAdminSeason(db,'a',{seasonId:ADMIN_SEASON_ID},json,3)
  assert.equal(sqlite.prepare('SELECT seen_at_ms FROM game_admin_season_views WHERE google_sub=? AND season_id=?').get('a',ADMIN_SEASON_ID).seen_at_ms,2)
 }finally{sqlite.close()}
})
