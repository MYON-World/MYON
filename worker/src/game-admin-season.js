import {ADMIN_SEASON_ID} from './content/administration/0/user-actions/season.js'
export async function readAdminSeason(db,sub,json){
 const row=await db.prepare('SELECT 1 AS seen FROM game_admin_season_views WHERE google_sub=? AND season_id=?').bind(sub,ADMIN_SEASON_ID).first()
 return json({seasonId:ADMIN_SEASON_ID,seen:!!row})
}
export async function acknowledgeAdminSeason(db,sub,body,json,nowMs){
 if(body?.seasonId!==ADMIN_SEASON_ID)return json({error:'시즌 안내를 다시 확인해 주세요.'},409)
 const character=await db.prepare('SELECT 1 AS registered FROM game_characters WHERE google_sub=?').bind(sub).first()
 if(!character)return json({error:'캐릭터를 먼저 등록해 주세요.'},409)
 await db.prepare('INSERT OR IGNORE INTO game_admin_season_views (google_sub,season_id,seen_at_ms) VALUES (?,?,?)').bind(sub,ADMIN_SEASON_ID,nowMs).run()
 return json({seasonId:ADMIN_SEASON_ID,seen:true})
}
