import {makeKoreanNpcName} from './content/world/0/user-actions/npc-names.js'
const readReception=(db,regionCode)=>db.prepare("SELECT npc_id AS npcId,region_code AS regionCode,facility_id AS facilityId,slot,name,gender,image_key AS imageKey FROM game_npcs WHERE region_code=? AND facility_id='property' AND slot=0").bind(regionCode).first()
export async function propertyReceptionStaff(db,regionCode,random=Math.random){
 const saved=await readReception(db,regionCode)
 if(saved)return saved
 const name=makeKoreanNpcName('female',random)
 await db.prepare("INSERT OR IGNORE INTO game_npcs(npc_id,region_code,facility_id,slot,name,gender,image_key) VALUES(?,?,'property',0,?,'female','property-reception')").bind('npc:'+regionCode+':property:0',regionCode,name).run()
 const staff=await readReception(db,regionCode)
 if(!staff)throw Error('property receptionist unavailable')
 return staff
}
