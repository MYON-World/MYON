import {makeKoreanNpcName} from './content/world/0/user-actions/npc-names.js'
import {ADMIN_STAFF_VARIANTS} from './content/administration/0/user-actions/admin-staff.js'
const readStaff=(db,regionCode,slot)=>db.prepare("SELECT npc_id AS npcId,region_code AS regionCode,facility_id AS facilityId,slot,name,gender,image_key AS imageKey FROM game_npcs WHERE region_code=? AND facility_id='administration' AND slot=?").bind(regionCode,slot).first()
export async function administrationStaff(db,regionCode,random=Math.random){
 const roster=[]
 for(const template of ADMIN_STAFF_VARIANTS){
  let row=await readStaff(db,regionCode,template.slot)
  for(let attempt=0;attempt<24&&!row;attempt++){
   const name=makeKoreanNpcName(template.gender,()=> (random()+template.slot*.173+attempt*.137)%1)
   await db.prepare("INSERT OR IGNORE INTO game_npcs(npc_id,region_code,facility_id,slot,name,gender,image_key) VALUES(?,?,'administration',?,?,?,?)").bind('npc:'+regionCode+':administration:'+template.slot,regionCode,template.slot,name,template.gender,template.imageKey).run()
   row=await readStaff(db,regionCode,template.slot)
  }
  if(!row)throw Error('administration staff unavailable')
  roster.push(row)
 }
 return roster
}
