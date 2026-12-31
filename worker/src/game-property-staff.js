import {makeKoreanNpcName} from './content/world/0/user-actions/npc-names.js'
import {PROPERTY_RECEPTION_ROLE,PROPERTY_WORK_ROLES} from './content/property/0/user-actions/staff-roles.js'
const readStaff=(db,regionCode,slot)=>db.prepare("SELECT npc_id AS npcId,region_code AS regionCode,facility_id AS facilityId,slot,name,gender,image_key AS imageKey FROM game_npcs WHERE region_code=? AND facility_id='property' AND slot=?").bind(regionCode,slot).first()
async function ensurePropertyStaff(db,regionCode,role,random){
 let saved=await readStaff(db,regionCode,role.slot)
 for(let attempt=0;attempt<24&&!saved;attempt++){
  const name=makeKoreanNpcName(role.gender,()=> (random()+role.slot*.173+attempt*.137)%1)
  await db.prepare("INSERT OR IGNORE INTO game_npcs(npc_id,region_code,facility_id,slot,name,gender,image_key) VALUES(?,?,'property',?,?,?,?)").bind('npc:'+regionCode+':property:'+role.slot,regionCode,role.slot,name,role.gender,role.imageKey).run()
  saved=await readStaff(db,regionCode,role.slot)
 }
 if(!saved)throw Error('property staff unavailable')
 return saved
}
export async function propertyReceptionStaff(db,regionCode,random=Math.random){return ensurePropertyStaff(db,regionCode,PROPERTY_RECEPTION_ROLE,random)}
export async function propertyStaff(db,regionCode,random=Math.random){
 const roster=[]
 for(const role of PROPERTY_WORK_ROLES)roster.push(await ensurePropertyStaff(db,regionCode,role,random))
 return roster
}
