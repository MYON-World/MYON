import {makeKoreanNpcName} from './content/world/0/user-actions/npc-names.js'
import {bankDutyForTitle} from './content/economy/0/server-missions/catalog.js'
import {BANK_STAFF_VARIANTS as staffTemplates} from './content/economy/0/user-actions/bank-staff.js'
const readStaff=(db,regionCode,slot)=>db.prepare(`SELECT npc_id AS npcId,region_code AS regionCode,facility_id AS facilityId,slot,name,gender,image_key AS imageKey FROM game_npcs WHERE region_code=? AND facility_id='bank' AND slot=?`).bind(regionCode,slot).first()
async function ensureStaff(db,regionCode,template,random){
 let saved=await readStaff(db,regionCode,template.slot)
 if(saved)return saved
 // The ID identifies a person, regardless of which common art is reused.
 const npcId='npc:'+regionCode+':bank:'+template.slot
 for(let attempt=0;attempt<12&&!saved;attempt++){
  const name=makeKoreanNpcName(template.gender,()=> (random()+template.slot*.173+attempt*.137)%1)
  await db.prepare(`INSERT OR IGNORE INTO game_npcs(npc_id,region_code,facility_id,slot,name,gender,image_key)
  VALUES(?,?,'bank',?,?,?,?)`).bind(npcId,regionCode,template.slot,name,template.gender,template.imageKey).run()
  saved=await readStaff(db,regionCode,template.slot)
 }
 return saved
}
// Persistent shared staff roster; a fresh visit chooses one slot independently.
export async function selectBankStaff(db,regionCode,random=Math.random){
 const picked=staffTemplates[Math.min(staffTemplates.length-1,Math.floor(random()*staffTemplates.length))]
 const count=await db.prepare("SELECT COUNT(*) AS n FROM game_npcs WHERE region_code=? AND facility_id='bank'").bind(regionCode).first()
 if(Number(count?.n||0)<staffTemplates.length)for(const template of staffTemplates)await ensureStaff(db,regionCode,template,random)
 return await readStaff(db,regionCode,picked.slot)
}

// The six fixed bank job types have designated staff; counter visits remain random.
export async function bankMissionStaff(db,regionCode,mission){
 const dutySlot=bankDutyForTitle(mission.title)?.slot
 const template=staffTemplates.find(t=>t.slot===dutySlot)
 return template?ensureStaff(db,regionCode,template,Math.random):null
}
