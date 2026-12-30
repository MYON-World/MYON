import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFile} from 'node:fs/promises'
test('starter-home backfill preserves existing residents, allocates only missing complete characters',async()=>{
 const db=new DatabaseSync(':memory:')
 for(const file of ['0002_auth.sql','0011_game_characters.sql','0012_game_character_start_region.sql','0015_game_properties.sql'])db.exec(await readFile(new URL('../worker/migrations/'+file,import.meta.url),'utf8'))
 for(const sub of ['a','b','c','d'])db.prepare('INSERT INTO myon_users VALUES (?,?,?,?)').run(sub,sub+'@example.invalid',sub,1)
 for(const [sub,region] of [['a','4111710700'],['b','4111710700'],['c','3611010100'],['d',null]])db.prepare('INSERT INTO game_characters VALUES (?,?,?,?)').run(sub,sub,'male',region)
 db.prepare('INSERT INTO game_properties VALUES (?,?,?,?,?,?,?)').run('4111710700','studio',9,16,null,'a','a')
 const sql=await readFile(new URL('../worker/migrations/0016_backfill_starter_residences.sql',import.meta.url),'utf8')
 db.exec(sql);db.exec(sql)
 assert.deepEqual(db.prepare('SELECT unit_number,resident_sub FROM game_properties ORDER BY resident_sub').all().map(row=>[row.unit_number,row.resident_sub]),[[9,'a'],[10,'b'],[1,'c']])
 db.close()
})
