// The first residence is a public starter unit, not an owned or saleable asset.
// Region/type/serial is the enduring property identity for future operations.
export const PROPERTY_STAGE_RULES=Object.freeze({
 starterHousing:Object.freeze({stage:0,areaM2:16,oneTime:true,saleable:false}),
 transactions:Object.freeze({stage:1,enabled:false})
})
export const STARTER_HOME_AREA_M2=PROPERTY_STAGE_RULES.starterHousing.areaM2
const propertyLabels={studio:'원룸',officetel:'오피스텔',apartment:'아파트',house:'단독주택'}
const readHome=(db,sub)=>db.prepare('SELECT region_code,property_type,unit_number,area_m2,owner_sub,starter_for_sub FROM game_properties WHERE resident_sub=?').bind(sub).first()
function homeDto(row,sub){
 if(!row)return null
 const serial=String(row.unit_number).padStart(6,'0')
 return {id:row.region_code+':'+row.property_type+':'+serial,regionCode:row.region_code,type:row.property_type,number:row.unit_number,label:propertyLabels[row.property_type]+' '+serial+'호',areaM2:row.area_m2,stage:row.starter_for_sub===sub?PROPERTY_STAGE_RULES.starterHousing.stage:PROPERTY_STAGE_RULES.transactions.stage,tenure:row.owner_sub===sub?'owned':row.starter_for_sub===sub?'starter':'rented'}
}
export async function ensureStarterResidence(db,sub,regionCode){
 let row=await readHome(db,sub)
 if(row||!regionCode)return homeDto(row,sub)
 // D1 serializes the single insert. Both unique constraints and the compound
 // key prevent two simultaneous sessions assigning an extra/duplicate home.
 await db.prepare(`INSERT INTO game_properties (region_code,property_type,unit_number,area_m2,owner_sub,resident_sub,starter_for_sub)
 SELECT ?,'studio',COALESCE(MAX(unit_number),0)+1,?,NULL,?,?
 FROM game_properties WHERE region_code=? AND property_type='studio'
 ON CONFLICT DO NOTHING`).bind(regionCode,STARTER_HOME_AREA_M2,sub,sub,regionCode).run()
 row=await readHome(db,sub)
 return homeDto(row,sub)
}
