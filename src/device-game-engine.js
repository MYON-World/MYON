// Pure device game engine. All catalogue modules are static GitHub source.
// Only personal changes are stored; no HTTP, Google account or shared DB.
import {availableMissions,missionEpoch,capacityUpgradeDuration} from '../worker/src/game-missions.js'
import {LEVEL_ZERO_FIELD_GOAL} from '../worker/src/game-progression.js'
import {BANK_STAFF_VARIANTS} from '../worker/src/content/economy/0/user-actions/bank-staff.js'
import {ADMIN_STAFF_VARIANTS} from '../worker/src/content/administration/0/user-actions/admin-staff.js'
import {PROPERTY_WORK_ROLES,propertyDutyFor} from '../worker/src/content/property/0/user-actions/staff-roles.js'
import {bankDutyForTitle} from '../worker/src/content/economy/0/server-missions/catalog.js'
import {adminDutyForTitle} from '../worker/src/content/administration/0/server-missions/catalog.js'
import {propertyListingsForRegion} from '../worker/src/content/property/0/user-actions/listings.js'
import {ADMIN_SEASON_ID} from '../worker/src/content/administration/0/user-actions/season.js'
import {rentDueAt} from '../worker/src/game-property-lease.js'
import {localWorldPlace} from '../worker/src/content/world/0/user-actions/rules.js'
import {STORY_ENTRY,STORY_ZERO,STORY_ZERO_MISSIONS} from './story-entry.js'
import {isNpcNameCandidate} from './npc-name-generator.js'
export const DEVICE_ACCOUNT='device-local'
export const WORLD_ID='0000000000'
export const DEVICE_SAVE_ID='rion-device-v1'
// Permanent expansion; first extra slot costs five hours of base mission income.
export const simpleExpansionCost=limit=>5000*limit
export const simpleRewardCost=level=>100000*(level+1)
const rewardLevel=s=>Number.isSafeInteger(s.simpleRewardLevel)&&s.simpleRewardLevel>=0?s.simpleRewardLevel:0
const simpleBoard=(s,now)=>{const data=board(s,now);return {...data,missions:data.missions.map(m=>({...m,rewardAmount:Math.floor(m.rewardAmount*(100+rewardLevel(s))/100)}))}}
const facilityPrefixes={b:'bank',a:'administration',p:'property'}
const facilityOf=m=>facilityPrefixes[m?.id?.[0]]||''
const staffDefinitions=Object.freeze({
 bank:{variants:BANK_STAFF_VARIANTS,names:['오나연','전우진','이지민','송수빈','최재민','서수호']},
 administration:{variants:ADMIN_STAFF_VARIANTS,names:['강민아','김상민','백지원','한재혁']},
 property:{variants:PROPERTY_WORK_ROLES,names:['백유진','김서연','이수진','박민준','정현우','최도윤']}
})
export const deviceRoster=facility=>{const group=staffDefinitions[facility];return group?group.variants.map((v,i)=>({npcId:'npc:'+WORLD_ID+':'+facility+':'+v.slot,regionCode:WORLD_ID,facilityId:facility,slot:v.slot,gender:v.gender,imageKey:v.imageKey,name:group.names[i]})):[]}
const location=(placeId='home',version=0)=>({regionCode:WORLD_ID,placeId,movement:null,version})
const home=(areaM2=16,number=1,tenure='starter')=>({id:WORLD_ID+':studio:'+String(number).padStart(6,'0'),regionCode:WORLD_ID,type:'studio',number,label:'원룸 '+number+'호',areaM2,stage:tenure==='starter'?0:1,tenure})
export function createDeviceState(seed=Math.floor(Math.random()*0x7fffffff)){
 return {id:DEVICE_SAVE_ID,version:1,seed,character:null,location:location(),bankAccount:null,lease:null,seasonId:null,nameChangedAtMs:0,presentFacility:'',missionLimit:1,activeUpgrade:null,fieldCounts:{},activeMissions:[],recentClaims:[],notifications:[],lastCompleted:null,totalDurationMs:0,rionStages:{},npcAssignments:{},storyProgress:{}}
}
const err=(message,code='DEVICE_GAME_ERROR',status=409)=>{throw Object.assign(new Error(message),{status,code})}
const notice=(s,n)=>{s.notifications=[n,...s.notifications].sort((a,b)=>b.completedAtMs-a.completedAtMs).slice(0,5)}
function complete(s,now,simple=false){
 for(const m of [...s.activeMissions]){
  if(m.pausedAtMs!=null||m.endsAtMs>now)continue
  s.activeMissions=s.activeMissions.filter(x=>x.id!==m.id)
  s.fieldCounts[m.fieldId]=(s.fieldCounts[m.fieldId]||0)+1
  s.totalDurationMs+=m.durationMs
  s.lastCompleted=m
  if(s.bankAccount&&m.endsAtMs>=s.bankAccount.openedAtMs)s.bankAccount.balanceM+=m.rewardAmount||0
  notice(s,{id:'mission:'+m.id,kind:'mission',title:m.title,completedAtMs:m.endsAtMs,...(m.npcId?{npcId:m.npcId,npcName:m.npcName,npcImageKey:m.npcImageKey}:{})})
 }
 if(s.activeUpgrade&&s.activeUpgrade.endsAtMs<=now){const u=s.activeUpgrade;s.missionLimit=Math.max(s.missionLimit,u.targetLimit);s.activeUpgrade=null;notice(s,{id:'upgrade:'+u.targetLimit,kind:'upgrade',title:'',targetLimit:u.targetLimit,completedAtMs:u.endsAtMs})}
 const lease=s.lease
 if(!simple&&lease&&s.bankAccount)while(lease.nextDueAtMs<=now&&s.bankAccount.balanceM>=lease.rentM){s.bankAccount.balanceM-=lease.rentM;lease.paidMonths++;lease.nextDueAtMs=rentDueAt(lease.signedAtMs,lease.paidMonths)}
 const epoch=missionEpoch(now+(s.seed%1000000)*300000)
 s.recentClaims=s.recentClaims.filter(id=>Number(id.split(':')[2])>=epoch-1)
}
function pauseOrResume(m,pause,now){
 if(pause&&m.pausedAtMs==null)m.pausedAtMs=now
 if(!pause&&m.pausedAtMs!=null){const elapsed=Math.max(0,now-m.pausedAtMs);m.endsAtMs+=elapsed;m.pausedTotalMs=(m.pausedTotalMs||0)+elapsed;m.pausedAtMs=null}
}
function reconcile(s,now){
 const activeFacility=s.activeMissions.some(m=>facilityOf(m)===s.presentFacility&&s.presentFacility)
 for(const m of s.activeMissions){const f=facilityOf(m);pauseOrResume(m,f?s.presentFacility!==f:activeFacility,now)}
}
function board(s,now,facility=''){
 const list=availableMissions(now+(s.seed%1000000)*300000,s.recentClaims,WORLD_ID,facility).map(m=>{
  if(!facility)return m
  const role=facility==='bank'?bankDutyForTitle(m.title):facility==='administration'?adminDutyForTitle(m.title):propertyDutyFor(m)
  return {...m,intro:role?.intro||'',npc:deviceRoster(facility).find(n=>n.slot===role?.slot)||null}
 })
 return {missions:list,regionCode:s.character?WORLD_ID:null,refreshAtMs:now+30000}
}
function currentProgress(s,now){
 return {state:{missionLimit:s.missionLimit,activeUpgrade:s.activeUpgrade,nextUpgrade:{targetLimit:s.missionLimit+1,durationMs:capacityUpgradeDuration(s.missionLimit+1)},deviceLimit:1,activeDeviceUpgrade:null,nextDeviceUpgrade:null,fieldCounts:s.fieldCounts,completedCount:Object.values(s.fieldCounts).reduce((a,b)=>a+b,0),totalDurationMs:s.totalDurationMs,activeMissions:s.activeMissions,notifications:s.notifications,lastCompleted:s.lastCompleted},serverTime:now}
}
function requireCharacter(s){if(!s.character)err('캐릭터를 먼저 등록해 주세요.','CHARACTER_REQUIRED')}
function requirePlace(s,f){requireCharacter(s);if(s.location.placeId!==f)err('먼저 해당 시설에 들어가 주세요.','FACILITY_REQUIRED')}
function leaseStatus(s,now){return {lease:s.lease,occupiedListingIds:s.lease?[s.lease.listingId]:[],bankAccount:s.bankAccount,serverTime:now}}
export function applyDeviceRequest(s,path,options={},now=Date.now()){
 const route=path.split('?')[0],post=options.method==='POST',body=options.body?JSON.parse(options.body):{}
 const simple=['/api/game-simple/state','/api/game-simple/accept','/api/game-simple/expand','/api/game-simple/reward'].includes(route)
 if(simple){s.bankAccount??={balanceM:0,openedAtMs:0};if(s.presentFacility){s.presentFacility='';reconcile(s,now)}}
 complete(s,now,simple)
 if(route==='/api/game-simple/state')return {...currentProgress(s,now),...simpleBoard(s,now),balanceM:s.bankAccount.balanceM,nextExpansion:{target:s.missionLimit+1,cost:simpleExpansionCost(s.missionLimit)},rewardLevel:rewardLevel(s),rewardPercent:100+rewardLevel(s),nextReward:{target:101+rewardLevel(s),cost:simpleRewardCost(rewardLevel(s))}}
 if(route==='/api/game-simple/reward'){
  const level=rewardLevel(s),cost=simpleRewardCost(level)
  if(!post||body.expectedLevel!==level)err('임무 보상을 다시 확인해 주세요.','REWARD_CHANGED')
  if(!Number.isSafeInteger(cost)||cost<=0)err('더 이상 강화할 수 없습니다.','REWARD_LIMIT')
  if(s.bankAccount.balanceM<cost)err('보유 자금이 부족합니다.','INSUFFICIENT_FUNDS')
  s.bankAccount.balanceM-=cost;s.simpleRewardLevel=level+1
  return {rewardPercent:100+s.simpleRewardLevel,balanceM:s.bankAccount.balanceM,cost}
 }
 if(route==='/api/game-simple/expand'){
  if(!post||body.expectedLimit!==s.missionLimit)err('임무 한도를 다시 확인해 주세요.','CAPACITY_CHANGED')
  const cost=simpleExpansionCost(s.missionLimit)
  if(!Number.isSafeInteger(cost)||cost<=0||!Number.isSafeInteger(s.missionLimit+1))err('더 이상 확장할 수 없습니다.','CAPACITY_LIMIT')
  if(s.bankAccount.balanceM<cost)err('보유 자금이 부족합니다.','INSUFFICIENT_FUNDS')
  s.bankAccount.balanceM-=cost;s.missionLimit++
  return {missionLimit:s.missionLimit,balanceM:s.bankAccount.balanceM,cost}
 }
 if(route==='/api/game-npcs'){
  const role=STORY_ENTRY.npc.role
  const requestedRole=post?body.role:new URLSearchParams(path.split('?')[1]||'').get('role')
  if(requestedRole!==role)err('등록할 NPC 역할을 확인해 주세요.','INVALID_NPC_ROLE',400)
  s.npcAssignments??={}
  const existing=s.npcAssignments[role]
  if(post){
   if(!isNpcNameCandidate(body.name,body.gender))err('생성한 NPC 이름을 선택해 주세요.','INVALID_NPC',400)
   if(existing&&(existing.name!==body.name||existing.gender!==body.gender))err('이미 배정된 NPC입니다.','NPC_ASSIGNED')
   if(!existing)s.npcAssignments[role]={id:STORY_ENTRY.npc.id,role,name:body.name,gender:body.gender}
  }
  return {npc:s.npcAssignments[role]||null}
 }
 if(route==='/api/game-character'){
  if(post&&!s.character){const name=typeof body.name==='string'?body.name.trim().normalize('NFC'):'';if(!name||Array.from(name).length>24||/[\p{Cc}\p{Cf}]/u.test(name)||!['male','female'].includes(body.gender))err('이름과 성별을 확인해 주세요.','INVALID_CHARACTER',400);s.character={name,gender:body.gender,startRegionCode:WORLD_ID,residence:home()};s.nameChangedAtMs=now}
  return {character:s.character,storyZeroCompleted:Number.isFinite(s.storyProgress?.[STORY_ZERO.id]),storyZeroMissionCompleted:Number.isFinite(s.storyProgress?.[STORY_ZERO_MISSIONS.id])}
 }
 if(route==='/api/game-story'){
  const id=post?body.id:new URLSearchParams(path.split('?')[1]||'').get('id')||STORY_ZERO.id
  if(![STORY_ZERO.id,STORY_ZERO_MISSIONS.id].includes(id))err('스토리 정보를 확인해 주세요.','INVALID_STORY',400)
  const entryAvailable=!!s.character&&!!s.npcAssignments?.[STORY_ENTRY.npc.role]
  const available=entryAvailable&&(id===STORY_ZERO.id||Number.isFinite(s.storyProgress?.[STORY_ZERO.id]))
  if(post){
   if(!entryAvailable)err('진입 스토리를 먼저 완료해 주세요.','STORY_ENTRY_REQUIRED')
   if(!available)err('이전 이야기를 먼저 진행해 주세요.','STORY_PREVIOUS_REQUIRED')
   s.storyProgress??={}
   s.storyProgress[id]??=now
  }
  return {available,completed:Number.isFinite(s.storyProgress?.[id])}
 }
 if(route==='/api/game-state')return currentProgress(s,now)
 if(route==='/api/game-missions')return board(s,now)
 if(route==='/api/game-location'){
  requireCharacter(s)
  if(post){if(!localWorldPlace(body.targetId))err('잘못된 시설입니다.','INVALID_DESTINATION',400);s.presentFacility='';reconcile(s,now);s.location=location(body.targetId,s.location.version+1)}
  const npc=s.location.placeId==='bank'?deviceRoster('bank')[Math.abs(s.location.version)%6]:null
  const roster=s.location.placeId==='property'?deviceRoster('property'):null
  return {location:s.location,...(npc?{npc}:{}),...(roster?{staff:roster[0],roster}:{})}
 }
 if(route==='/api/game-bank'){if(post){requirePlace(s,'bank');s.bankAccount??={balanceM:0,openedAtMs:now}}return {bankAccount:s.bankAccount}}
 if(route==='/api/game-admin-season'){requirePlace(s,'administration');if(post&&body.seasonId===ADMIN_SEASON_ID)s.seasonId=body.seasonId;return {seasonId:ADMIN_SEASON_ID,seen:s.seasonId===ADMIN_SEASON_ID}}
 if(route==='/api/game-admin-staff'){requirePlace(s,'administration');return {staff:deviceRoster('administration')}}
 if(route==='/api/game-property-staff'){requirePlace(s,'property');const roster=deviceRoster('property');return {staff:roster[0],roster}}
 if(route==='/api/game-character-name'){requirePlace(s,'administration');if(post){const name=typeof body.name==='string'?body.name.trim().normalize('NFC'):'';if(now<s.nameChangedAtMs+86400000)err('24시간 후 변경할 수 있습니다.','NAME_COOLDOWN');if(!name||Array.from(name).length>24||/[\p{Cc}\p{Cf}]/u.test(name)||name===s.character.name||body.npcId!==deviceRoster('administration')[1].npcId)err('이름을 확인해 주세요.','INVALID_NAME',400);s.character.name=name;s.nameChangedAtMs=now}return {name:s.character.name,availableAtMs:s.nameChangedAtMs+86400000,serverTime:now}}
 if(route==='/api/game-property-lease'){
  requirePlace(s,'property')
  if(!post)return leaseStatus(s,now)
  const l=propertyListingsForRegion(WORLD_ID).housing.find(x=>x.id===body.listingId)
  if(!l||body.signature!==s.character.name||body.areaM2!==l.areaM2||body.depositM!==l.depositM||body.rentM!==l.priceM)err('계약 조건을 확인해 주세요.','LEASE_TERMS',400)
  if(s.lease&&s.lease.listingId!==l.id)err('이미 계약 중입니다.','LEASE_ACTIVE')
  if(!s.lease){if(!s.bankAccount||s.bankAccount.balanceM<l.depositM+l.priceM)err('입주 자금이 부족합니다.','LEASE_FUNDS');s.bankAccount.balanceM-=l.depositM+l.priceM;s.lease={listingId:l.id,regionCode:WORLD_ID,unitNumber:2,areaM2:l.areaM2,tenantName:s.character.name,title:l.title,depositM:l.depositM,rentM:l.priceM,signedAtMs:now,nextDueAtMs:rentDueAt(now,1),paidMonths:1};s.character.residence=home(l.areaM2,2,'rented')}
  return {lease:s.lease,character:s.character,bankAccount:s.bankAccount}
 }
 const match=route.match(/^\/api\/game-(bank|admin|property)-(work|missions)$/)
 if(match){const f=match[1]==='admin'?'administration':match[1];requirePlace(s,f)
  if(match[2]==='missions')return board(s,now,f)
  if(body.action==='enter')s.presentFacility=f
  else if(body.action==='leave'&&s.presentFacility===f)s.presentFacility=''
  else if(body.action!=='leave')err('잘못된 요청입니다.','INVALID_ACTION',400)
  reconcile(s,now);return {present:s.presentFacility===f}
 }
 if(route==='/api/game-upgrades/start'){requireCharacter(s);const target=body.targetLimit;if(s.activeUpgrade||target!==s.missionLimit+1)err('업그레이드를 확인해 주세요.','UPGRADE_UNAVAILABLE');const durationMs=capacityUpgradeDuration(target);s.activeUpgrade={targetLimit:target,startedAtMs:now,durationMs,endsAtMs:now+durationMs};return {upgrade:s.activeUpgrade}}
 if(route==='/api/game-device-upgrades/start')err('기기 연동 기능은 사용하지 않습니다.','DEVICE_UPGRADE_DISABLED')
 if(route==='/api/game-missions/accept'||route==='/api/game-simple/accept'){
  if(!simple)requireCharacter(s)
  const existing=[...s.activeMissions,s.lastCompleted].find(m=>m?.requestId===body.requestId)
  if(existing){if(existing.id!==body.missionId)err('잘못된 요청입니다.','INVALID_REQUEST',400);return {mission:existing}}
  const f=facilityOf({id:body.missionId})
  if(simple&&f)err('일반 임무만 수락할 수 있습니다.','MISSION_UNAVAILABLE')
  if(f){requirePlace(s,f);if(s.presentFacility!==f)err('직원 업무 공간에 들어가 주세요.','WORKSPACE_REQUIRED');if(s.activeMissions.some(m=>facilityOf(m)===f))err('진행 중인 업무를 먼저 완료해 주세요.','DEVICE_LIMIT')}
  else if(s.activeMissions.filter(m=>!facilityOf(m)).length>=s.missionLimit)err('임무 한도에 도달했습니다.','ACTIVE_MISSION')
  const offer=(simple?simpleBoard(s,now):board(s,now,f)).missions.find(m=>m.id===body.missionId)
  if(!offer||s.recentClaims.includes(offer.id))err('갱신된 임무입니다.','MISSION_UNAVAILABLE')
  const completed=s.fieldCounts[offer.fieldId]||0
  if(!simple&&completed>=LEVEL_ZERO_FIELD_GOAL)err('다음 단계 미개발','FIELD_STAGE_UNAVAILABLE')
  if(!simple&&completed+s.activeMissions.filter(m=>m.fieldId===offer.fieldId).length>=LEVEL_ZERO_FIELD_GOAL)err('완료 대기 중','FIELD_GOAL_RESERVED')
  const m={id:offer.id,requestId:body.requestId,fieldId:offer.fieldId,title:offer.title,durationMs:offer.durationMs,rewardAmount:offer.rewardAmount,regionCode:WORLD_ID,startedAtMs:now,endsAtMs:now+offer.durationMs,...(offer.npc?{npcId:offer.npc.npcId,npcName:offer.npc.name,npcImageKey:offer.npc.imageKey}:{})}
  s.recentClaims.push(m.id);s.activeMissions.push(m);reconcile(s,now);return {mission:m}
 }
 err('지원하지 않는 기기 기능입니다.','NOT_FOUND',404)
}
