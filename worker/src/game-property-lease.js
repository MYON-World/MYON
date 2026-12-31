import {propertyListingsForRegion} from './content/property/0/user-actions/listings.js'
import {readCharacter,readCharacterWithResidence} from './game-character.js'
import {readBankAccount} from './game-bank.js'
const KST=9*60*60*1000
// Preserve the original calendar day and time, including short months.
export function rentDueAt(signedAt,month){
 const start=new Date(signedAt+KST)
 const date=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+month,1,start.getUTCHours(),start.getUTCMinutes(),start.getUTCSeconds(),start.getUTCMilliseconds()))
 const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()
 date.setUTCDate(Math.min(start.getUTCDate(),last))
 return date.getTime()-KST
}
const readLease=(db,sub)=>db.prepare(`SELECT google_sub AS googleSub,region_code AS regionCode,listing_id AS listingId,unit_number AS unitNumber,area_m2 AS areaM2,tenant_name AS tenantName,title,deposit_m AS depositM,rent_m AS rentM,signed_at_ms AS signedAtMs,next_due_at_ms AS nextDueAtMs,paid_months AS paidMonths FROM game_property_leases WHERE google_sub=?`).bind(sub).first()
const leaseDto=row=>row?{listingId:row.listingId,regionCode:row.regionCode,unitNumber:row.unitNumber,areaM2:row.areaM2,tenantName:row.tenantName,title:row.title,depositM:row.depositM,rentM:row.rentM,signedAtMs:row.signedAtMs,nextDueAtMs:row.nextDueAtMs,paidMonths:row.paidMonths}:null
export async function settlePropertyRents(db,now,sub=null){
 // Pay oldest outstanding month first, never overdraw, never double-charge.
 // Unpaid rent stays due for the next check; no penalty/eviction is applied.
 const rows=await db.prepare(`SELECT l.google_sub AS googleSub,l.rent_m AS rentM,l.signed_at_ms AS signedAtMs,l.next_due_at_ms AS nextDueAtMs,l.paid_months AS paidMonths FROM game_property_leases l JOIN game_bank_accounts a ON a.google_sub=l.google_sub WHERE l.next_due_at_ms<=? AND a.balance_m>=l.rent_m AND (? IS NULL OR l.google_sub=?) ORDER BY l.next_due_at_ms LIMIT 50`).bind(now,sub,sub).all()
 for(const l of rows.results||[]){
  await db.prepare(`INSERT INTO game_property_rent_payments(google_sub,period,due_at_ms,paid_at_ms,amount_m,next_due_at_ms)
   SELECT l.google_sub,l.paid_months,l.next_due_at_ms,?,l.rent_m,? FROM game_property_leases l JOIN game_bank_accounts a ON a.google_sub=l.google_sub WHERE l.google_sub=? AND l.paid_months=? AND l.next_due_at_ms<=? AND a.balance_m>=l.rent_m ON CONFLICT(google_sub,period) DO NOTHING`).bind(now,rentDueAt(l.signedAtMs,l.paidMonths+1),l.googleSub,l.paidMonths,now).run()
 }
}
export async function readPropertyLease(db,sub,json,now){
 const character=await readCharacter(db,sub)
 if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 await settlePropertyRents(db,now,sub)
 const occupied=await db.prepare('SELECT listing_id AS listingId FROM game_property_leases WHERE region_code=?').bind(character.startRegionCode).all()
 return json({lease:leaseDto(await readLease(db,sub)),occupiedListingIds:(occupied.results||[]).map(r=>r.listingId),bankAccount:await readBankAccount(db,sub),serverTime:now})
}
export async function signPropertyLease(db,sub,body,json,now,deviceId='legacy'){
 const character=await readCharacter(db,sub)
 if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 if(typeof body?.signature!=='string'||body.signature.trim()!==character.name)return json({error:'계약자 이름을 정확히 서명해 주세요.',code:'LEASE_SIGNATURE'},400)
 const receipt=async()=>json({lease:leaseDto(await readLease(db,sub)),character:await readCharacterWithResidence(db,sub),bankAccount:await readBankAccount(db,sub)})
 const before=await readLease(db,sub)
 if(before)return before.listingId===body?.listingId?receipt():json({error:'이미 임대 계약 중입니다. 해지 기능은 준비 중입니다.',code:'LEASE_ACTIVE'},409)
 const listing=propertyListingsForRegion(character.startRegionCode).housing.find(l=>l.id===body?.listingId)
 if(!listing||body?.depositM!==listing.depositM||body?.rentM!==listing.priceM||body?.areaM2!==listing.areaM2)return json({error:'계약 조건을 다시 확인해 주세요.',code:'LEASE_TERMS'},400)
 const result=await db.prepare(`INSERT INTO game_property_leases(google_sub,region_code,listing_id,unit_number,area_m2,tenant_name,title,deposit_m,rent_m,signed_at_ms,next_due_at_ms)
 SELECT c.google_sub,c.start_region_code,?,(SELECT COALESCE(MAX(unit_number),0)+1 FROM game_properties WHERE region_code=c.start_region_code AND property_type='studio'),?,c.name,?,?,?,?,?
 FROM game_characters c JOIN game_bank_accounts a ON a.google_sub=c.google_sub
 WHERE c.google_sub=? AND c.name=? AND c.start_region_code=? AND a.balance_m>=?
 AND EXISTS(SELECT 1 FROM game_properties WHERE resident_sub=c.google_sub AND starter_for_sub=c.google_sub)
 AND EXISTS(SELECT 1 FROM game_local_locations WHERE google_sub=c.google_sub AND device_id=? AND region_code=c.start_region_code AND ((target_id IS NULL AND place_id='property') OR (target_id='property' AND arrives_at_ms<=?)))
 ON CONFLICT DO NOTHING`).bind(listing.id,listing.areaM2,listing.title,listing.depositM,listing.priceM,now,rentDueAt(now,1),sub,character.name,character.startRegionCode,listing.depositM+listing.priceM,deviceId,now).run()
 const after=await readLease(db,sub)
 if(after?.listingId===listing.id)return receipt()
 if(after)return json({error:'이미 임대 계약 중입니다.',code:'LEASE_ACTIVE'},409)
 const account=await readBankAccount(db,sub)
 if(!account||account.balanceM<listing.depositM+listing.priceM)return json({error:'입주에 필요한 잔액이 부족합니다.',code:'LEASE_FUNDS'},409)
 const occupied=await db.prepare('SELECT 1 FROM game_property_leases WHERE region_code=? AND listing_id=?').bind(character.startRegionCode,listing.id).first()
 if(occupied)return json({error:'이미 계약된 매물입니다.',code:'LEASE_OCCUPIED'},409)
 return json({error:'부동산 도착 여부 및 기존 거주지를 확인해 주세요.',code:'LEASE_UNAVAILABLE'},409)
}
