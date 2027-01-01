<script setup>
import {gameDeviceId} from '../game-device.js'
import NpcNameGenerator from './NpcNameGenerator.vue'
import {STORY_ENTRY,STORY_ZERO,STORY_ZERO_MISSIONS} from '../story-entry.js'
import {transportFieldsForRegion} from '../transport-fields.js'
import { computed,nextTick,onMounted,onUnmounted,ref,watch } from 'vue'
import {DEVICE_ACCOUNT,WORLD_ID} from '../device-game-engine.js'
import {adminSeason} from '../admin-season.js'
import {propertyListingsForRegion} from '../../worker/src/content/property/0/user-actions/listings.js'
import {PROPERTY_CONSULT_ROLES,PROPERTY_WORK_ROLES} from '../../worker/src/content/property/0/user-actions/staff-roles.js'
import {adminStaffVariant} from '../../worker/src/content/administration/0/user-actions/admin-staff.js'
import {normalizeGameView,readLegacyGameView} from '../game-view-state.js'
import {bankStaffVariant,BANK_STAFF_VARIANTS} from '../../worker/src/content/economy/0/user-actions/bank-staff.js'
import { bindGameViewport } from '../game-viewport.js'
import { missionProgress,fieldGrowthRanking,fieldGoalStatus,LEVEL_ZERO_FIELD_GOAL,externalPickupMissions,missionSlot,overlayPickupCards,isLiveBoardRefresh,orderActiveWork } from '../game-basic.js'
import { getGameField,fieldCategories } from '../game-fields.js'
const categoryLabels=new Map(fieldCategories.map(category=>[category.id,category.label]))
const categoryLabel=fieldId=>categoryLabels.get(getGameField(fieldId)?.categoryId)||''
const groupLabels=new Map(fieldCategories.flatMap(category=>category.groups.map(group=>[category.id+':'+group.id,group.label])))
const groupLabel=fieldId=>{const field=getGameField(fieldId);return field?groupLabels.get(field.categoryId+':'+field.groupId)||'':''}
import { transactGame } from '../game-storage.js'
import {LOCAL_WORLD_PLACES,LOCAL_WORLD_MOVE_MS,localWorldPlace,localWorldDisplay,localWorldPosition} from '../../worker/src/content/world/0/user-actions/rules.js'
const props=defineProps({nowMs:{type:Number,required:true},clockReady:Boolean,readMovementTime:{type:Function,default:null},api:{type:Function,required:true},account:{type:String,default:''},login:{type:Function,required:true},logout:{type:Function,required:true},loginBusy:Boolean,loginError:String,initialView:Object,staged:Boolean})
const legacyGameView=props.staged&&typeof document!=='undefined'?readLegacyGameView(document.getElementById('app')):null
let pendingGameView=props.initialView?normalizeGameView({...legacyGameView,...props.initialView}):legacyGameView
if(!pendingGameView&&!props.staged){try{pendingGameView=normalizeGameView(JSON.parse(sessionStorage.getItem('myon-game-view-v1')||'null'));sessionStorage.removeItem('myon-game-view-v1')}catch{}}
const gameViewRestoring=ref(!!pendingGameView),gameViewRestoreFailed=ref(false)
// Two builds coexist during live handover; never teleport into the other build's anchors.
const gameViewInstance='myon-view-'+(globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2))
const gameViewScope='[data-game-view-instance="'+gameViewInstance+'"]'
let restoredAdminIntro=null
let initialTab='story'
try{const savedTab=sessionStorage.getItem('myon-game-panel');if(savedTab==='story')initialTab=savedTab}catch{}
const gameTab=ref(initialTab),panelTab=ref(initialTab==='world'?'character':initialTab),scrollArea=ref(null),gameRoot=ref(null),worldMenuOpen=ref(true),worldMarker=ref(null),popupClose=ref(null)
// Legacy navigation keys remain compatible; no map screen.
const worldPage=ref('region'),regionGroup=ref('personal')
const regionFacilityName=id=>({story:'스토리',npc:'NPC 이름 생성기',character:'캐릭터',missions:'임무판',transport:'교통'}[id]||localWorldPlace(id)?.name||'')
const LOCKED_ACTIVITY_PLACES=new Set(['transport','property','home','bank','administration','character','missions'])
const storyZeroCompleted=ref(false),storyZeroMissionCompleted=ref(false)
const isActivityLocked=id=>LOCKED_ACTIVITY_PLACES.has(id)&&(id==='character'?!storyZeroCompleted.value:id==='missions'?!storyZeroMissionCompleted.value:true)
// The legacy character management panels remain gated until their own redesign.
const legacyCharacterExtrasEnabled=false
const regionGroups=computed(()=>[{id:'story',label:'스토리',place:'story'},{id:'npc',label:'NPC 이름 생성기',place:'npc'},{id:'character',label:'캐릭터',place:'character'},{id:'missions',label:'임무판',place:'missions'},{id:'transport',label:'교통',place:'transport'},{id:'living',label:'생활',place:'home'},{id:'administration',label:'행정',place:'administration'},{id:'finance',label:'금융',place:'bank'},{id:'property',label:'부동산',place:'property'}].sort((a,b)=>Number(isActivityLocked(a.place))-Number(isActivityLocked(b.place))||regionFacilityName(a.place).localeCompare(regionFacilityName(b.place),'ko')))
watch(worldPage,value=>{try{sessionStorage.setItem('myon-world-page',value)}catch{}})

let gameViewport=null
// All devices use the same mobile-first game view.
const desktopLayout=ref(false)
const desktopSection=ref(initialTab)
const transportField=ref('')
const transportFields=computed(()=>transportFieldsForRegion(character.value?.startRegionCode))
function chooseTransportField(id){if(transportFields.value.some(field=>field.id===id))transportField.value=id}
async function returnTransportFields(){if(bankService.value==='missions'&&!await changeBankWork(false))return;clearBankWork();bankService.value='';transportField.value=''}
const desktopSectionLabels={story:'스토리',npc:'NPC 이름 생성기',home:'원룸',transport:'교통',bank:'은행 업무',administration:'행정 업무',property:'부동산',character:'캐릭터 정보',missions:'임무판',upgrades:'개인 업그레이드',active:'진행 중인 임무',notifications:'알림판',operations:'전체 운영 현황'}
watch(()=>props.loginBusy,busy=>{if(!busy)gameViewport?.refresh()})
function selectGameTab(tab){
 if(!['story','npc','character','missions'].includes(tab)||isActivityLocked(tab))return
 facilityMenuOpen.value=false;selectedPlace.value=''
 desktopSection.value=tab
 if(gameTab.value===tab)return
 panelTab.value=tab;gameTab.value=tab
 try{sessionStorage.setItem('myon-game-panel',tab);sessionStorage.removeItem('myon-game-popup')}catch{}
 if(scrollArea.value)scrollArea.value.scrollTop=0
}
function closeGamePanel(){
 facilityMenuOpen.value=false
 gameTab.value='world'
 try{sessionStorage.setItem('myon-game-panel','world')}catch{}
}
function toggleWorldMenu(){
 const open=!worldMenuOpen.value
 if(gameTab.value==='facility')closeGamePanel()
 facilityMenuOpen.value=false;selectedPlace.value='';worldMenuOpen.value=open
}
async function closeWorldMenu(){worldMenuOpen.value=false;await nextTick();worldMarker.value?.focus({preventScroll:true})}
async function openWorldPanel(tab){
 worldMenuOpen.value=false
 selectGameTab(tab)
 await nextTick();popupClose.value?.focus({preventScroll:true})
}
async function toggleDesktopPanel(tab){
 if(desktopRegionNavigationBusy.value)return
 if(gameTab.value!=='world'&&desktopSection.value===tab){void closeWorldPanel();return}
 if(isRegionPage.value&&gameTab.value==='facility'){await closeWorldPanel();if(gameTab.value!=='world')return}
 selectGameTab(tab==='missions'?'missions':'character')
 desktopSection.value=tab
 if(scrollArea.value)scrollArea.value.scrollTop=0
 await nextTick();popupClose.value?.focus({preventScroll:true})
}
async function closeWorldPanel(){
 if(!characterComplete.value){selectGameTab('story');return}
 const wasFacility=gameTab.value==='facility'
 if(bankSceneActive.value&&bankService.value==='missions'&&!await changeBankWork(false))return
 if(adminSceneActive.value&&adminArea.value==='staff'&&!await changeAdminWork(false))return
 if(propertySceneActive.value&&propertyService.value==='staff'&&!await changePropertyWork(false))return
 closeGamePanel()
 await nextTick()
 if(inlineRegionPanel.value&&!wasFacility){gameRoot.value?.querySelector('.region-personal-button[data-panel="'+panelTab.value+'"]')?.focus({preventScroll:true});return}
 if(wasFacility){gameRoot.value?.querySelector('.region-facility-button[data-place="'+desktopSection.value+'"]')?.focus({preventScroll:true});return}
 const desktopButton=gameRoot.value?.querySelector('.desktop-game-sidebar button[data-panel="'+desktopSection.value+'"]')
 if(desktopButton?.getClientRects().length)desktopButton.focus({preventScroll:true})
 else worldMarker.value?.focus({preventScroll:true})
}
const localState=ref(null),accountState=ref(null),loadedAccount=ref(''),busy=ref(false),error=ref('')
const state=computed(()=>props.account?(loadedAccount.value===props.account?accountState.value:null):localState.value)
const activeMissions=computed(()=>props.account?(state.value?.activeMissions||[]):state.value?.active?[state.value.active]:[])
const missionLimit=computed(()=>Math.max(1,state.value?.missionLimit||1))
const occupiedMissionSlots=computed(()=>activeMissions.value.filter(m=>!['a','b','p'].some(prefix=>m.id.startsWith(prefix+m.regionCode+':'))).length)
const activeUpgrade=computed(()=>props.account?state.value?.activeUpgrade:null)
const deviceLimit=computed(()=>Math.max(1,state.value?.deviceLimit||1))
const activeDeviceUpgrade=computed(()=>props.account?state.value?.activeDeviceUpgrade:null)
const nextDeviceUpgrade=computed(()=>props.account?state.value?.nextDeviceUpgrade:null)
const workingDevices=computed(()=>new Set(activeMissions.value.filter(m=>m.pausedAtMs==null&&['a','b','p'].some(prefix=>m.id.startsWith(prefix+m.regionCode+':'))).map(m=>m.deviceId||'legacy')))
const deviceLimitReached=computed(()=>props.account!==DEVICE_ACCOUNT&&Number.isInteger(state.value?.deviceLimit)&&!workingDevices.value.has(gameDeviceId)&&workingDevices.value.size>=deviceLimit.value)
const deviceLimitMessage=()=> '동시 업무 기기 한도에 도달했습니다. ('+workingDevices.value.size+'/'+deviceLimit.value+'대)'
const activeWork=computed(()=>orderActiveWork(activeMissions.value,activeUpgrade.value,activeDeviceUpgrade.value))
const upgradeServerReady=computed(()=>!props.account||Number.isInteger(state.value?.missionLimit))
const nextUpgrade=computed(()=>props.account?state.value?.nextUpgrade:{targetLimit:2,durationMs:30*60000})
const upgradeBusy=ref(false),upgradeError=ref(''),deviceUpgradeBusy=ref(false),deviceUpgradeError=ref('')
const syncing=ref(false),pendingId=ref('')
const offers=ref([]),boardBusy=ref(false),boardError=ref(''),acceptBusy=ref(false),acceptError=ref('')
const refreshAt=ref(0),pickupCards=ref([]),boardSnapshotPending=ref(true)
const displayOffers=computed(()=>overlayPickupCards(offers.value,pickupCards.value))
const sortedOffers=computed(()=>[...displayOffers.value].sort((a,b)=>a.durationMs-b.durationMs))
const ranking=computed(()=>fieldGrowthRanking(state.value).slice(0,5))
const notifications=computed(()=>(state.value?.notifications||[]).slice(0,5))
const notificationClock=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const notificationTitle=notice=>notice.kind==='upgrade'?'동시 임무 수락 한도 '+notice.targetLimit+'건으로 증가':notice.kind==='device-upgrade'?'동시 업무 기기 한도 '+notice.targetLimit+'대로 증가':notice.title+' 완료'
const goalStatus=fieldId=>props.account?fieldGoalStatus(state.value,fieldId,activeMissions.value):''
let disposed=false,boardFetchedAt=0,boardLastSuccessAt=0,boardGeneration=0,refreshAfterBusy=false,afterLogin=null,progressSequence=0,progressFetchedAt=0,timer,migratedAccount=''
const pickupTimers=new Map()
function clearPickups(){for(const timeout of pickupTimers.values())clearTimeout(timeout);pickupTimers.clear();pickupCards.value=[]}
function requireBoardSnapshot(){
 boardGeneration++;boardSnapshotPending.value=true;clearPickups()
 if(boardBusy.value)refreshAfterBusy=true
}
function showPickup(mission){
 const slot=missionSlot(mission)
 clearTimeout(pickupTimers.get(slot))
 pickupCards.value=[...pickupCards.value.filter(m=>missionSlot(m)!==slot),mission]
 pickupTimers.set(slot,setTimeout(()=>{
  pickupCards.value=pickupCards.value.filter(m=>missionSlot(m)!==slot)
  pickupTimers.delete(slot)
 },5000))
}
const number=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2})
const km=value=>number.format(value/1000)+' km'
const weight=value=>value>=1000?number.format(value/1000)+' t':number.format(value)+' kg'
function duration(ms){
 const sec=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=sec%60
 return [d?d+'일':'',h?h+'시간':'',m?m+'분':'',s||!d&&!h&&!m?s+'초':''].filter(Boolean).join(' ')
}
function info(mission){return [mission.weightKg?weight(mission.weightKg):'',mission.distanceM?km(mission.distanceM):'',duration(mission.durationMs)].filter(Boolean).join(' · ')}
const progress=mission=>missionProgress(mission,props.clockReady?props.nowMs:null)
const now=()=>props.clockReady?props.nowMs:null
async function syncProgress(force=false){
 const account=props.account
 if(!account||disposed||(!force&&(syncing.value||Date.now()-progressFetchedAt<15000)))return
 const sequence=++progressSequence
 syncing.value=true;progressFetchedAt=Date.now()
 try{
  let data
  if(account!==DEVICE_ACCOUNT&&migratedAccount!==account){
   const saved=await transactGame({type:'legacy-import',account,nowMs:now()})
   if(disposed||props.account!==account||progressSequence!==sequence)return
   const fieldCounts=saved.legacyImportAccount===account?saved.fieldCounts:{}
   if(Object.values(fieldCounts).some(n=>n>0))data=await props.api('/api/game-state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fieldCounts})})
   if(disposed||props.account!==account||progressSequence!==sequence)return
   migratedAccount=account
  }
  if(!data)data=await props.api('/api/game-state')
  if(!data.state||!Array.isArray(data.state.activeMissions)||!data.state.fieldCounts)throw Error('invalid')
  if(!disposed&&props.account===account&&progressSequence===sequence){
   accountState.value=data.state;loadedAccount.value=account;error.value='';void loadBankAccount()
  }
 }catch{if(!disposed&&props.account===account&&progressSequence===sequence)error.value='기기 진행 상황을 확인하지 못했습니다. 다시 시도해 주세요.'}
 finally{if(!disposed&&progressSequence===sequence)syncing.value=false}
}
async function update(){
 if(props.account){await syncProgress(true);return}
 if(busy.value||disposed)return
 busy.value=true;error.value=''
 try{const saved=await transactGame({type:'load',nowMs:now()});if(!disposed)localState.value=saved}
 catch{if(!disposed&&!props.account)error.value='이 기기의 기존 기록을 확인하지 못했습니다.'}
 finally{if(!disposed)busy.value=false}
}
async function loadBoard(force=false){
 if(boardBusy.value||disposed||document.hidden||(!force&&Date.now()-boardFetchedAt<30000))return
 if(!isLiveBoardRefresh(boardLastSuccessAt,Date.now(),boardSnapshotPending.value)){
  boardSnapshotPending.value=true;clearPickups()
 }
 const generation=boardGeneration
 refreshAfterBusy=false;boardBusy.value=true;boardError.value='';boardFetchedAt=Date.now()
 try{
  const regionCode=character.value?.startRegionCode||''
  const data=await props.api('/api/game-missions'+(regionCode?'?regionCode='+encodeURIComponent(regionCode):''))
  if((data.regionCode||'')!==regionCode)throw Error('invalid region')
  if(!Array.isArray(data.missions)||!Number.isFinite(data.refreshAtMs))throw Error('invalid')
  if(props.account)await syncProgress(true)
  if(!disposed&&!document.hidden&&generation===boardGeneration){
    const live=isLiveBoardRefresh(boardLastSuccessAt,Date.now(),boardSnapshotPending.value)
    if(live){
     const removed=externalPickupMissions(offers.value,data.missions,[...activeMissions.value.map(m=>m.id),state.value?.lastCompleted?.id,pendingId.value])
     for(const mission of removed)showPickup(mission)
    }else clearPickups()
    offers.value=data.missions;refreshAt.value=data.refreshAtMs
    boardLastSuccessAt=Date.now();boardSnapshotPending.value=false
  }
 }catch{if(!disposed&&generation===boardGeneration&&!document.hidden){boardError.value='임무를 불러오지 못했습니다. 다시 확인해 주세요.';offers.value=[];refreshAt.value=0;boardSnapshotPending.value=true;clearPickups()}}
 finally{if(!disposed){boardBusy.value=false;if(refreshAfterBusy&&!document.hidden)void loadBoard(true)}}
}

const character=ref(null),characterReady=ref(false),characterBusy=ref(false),characterError=ref('')
const characterName=ref(''),characterGender=ref(''),characterRegion=ref(WORLD_ID)
const characterComplete=computed(()=>!!character.value?.startRegionCode)
const isRegionPage=computed(()=>props.account===DEVICE_ACCOUNT||characterComplete.value)
const inlineRegionPanel=computed(()=>isRegionPage.value&&!desktopLayout.value)
const bankSceneActive=computed(()=>isRegionPage.value&&gameTab.value==='facility'&&panelTab.value==='bank')
const adminSceneActive=computed(()=>isRegionPage.value&&gameTab.value==='facility'&&panelTab.value==='administration')
const propertySceneActive=computed(()=>isRegionPage.value&&gameTab.value==='facility'&&panelTab.value==='property')
const propertyReception=ref(null),propertyRoster=ref([]),propertyReceptionLoading=ref(false),propertyReceptionError=ref('')
let propertyReceptionSequence=0
const propertySceneUrl=computed(()=>import.meta.env.BASE_URL+'assets/scenes/'+(propertyService.value==='staff'?(desktopLayout.value?'property-workroom-hd.webp':'property-workroom.webp'):propertyReception.value&&!selectedPropertyConsult.value?(desktopLayout.value?'property-reception-hd.webp':'property-reception.webp'):(desktopLayout.value?'property-lobby-hd.webp':'property-lobby.webp')))
function applyPropertyRoster(data,regionCode){
 const npc=data.staff
 if(npc?.regionCode!==regionCode||npc.facilityId!=='property'||npc.slot!==0||npc.imageKey!=='property-reception'||npc.gender!=='female'||!(/^[가-힣]{3}$/).test(npc.name))return false
 const roster=Array.isArray(data.roster)?data.roster:[npc]
 const valid=roster.filter(person=>{const role=PROPERTY_WORK_ROLES.find(r=>r.slot===person.slot);return role&&person.regionCode===regionCode&&person.facilityId==='property'&&person.gender===role.gender&&person.imageKey===role.imageKey&&/^[가-힣]{3}$/.test(person.name)})
 if(valid.length!==PROPERTY_WORK_ROLES.length||new Set(valid.map(person=>person.slot)).size!==PROPERTY_WORK_ROLES.length||valid.find(person=>person.slot===0)?.npcId!==npc.npcId)return false
 propertyRoster.value=valid;propertyReception.value=npc;propertyReceptionError.value='';return true
}
async function loadPropertyReception(){
 if(arrivedFacility.value?.id!=='property'||!props.account||propertyReceptionLoading.value)return false
 const account=props.account,regionCode=character.value?.startRegionCode,seq=++propertyReceptionSequence
 propertyReceptionLoading.value=true;propertyReceptionError.value=''
 try{
  const data=await props.api('/api/game-property-staff')
  if(disposed||seq!==propertyReceptionSequence||account!==props.account||arrivedFacility.value?.id!=='property'||character.value?.startRegionCode!==regionCode)return false
  if(!applyPropertyRoster(data,regionCode))throw Error('invalid property roster')
  return true
 }catch{if(!disposed&&seq===propertyReceptionSequence&&account===props.account)propertyReceptionError.value='상담사를 불러오지 못했습니다.';return false}
 finally{if(!disposed&&seq===propertyReceptionSequence&&account===props.account)propertyReceptionLoading.value=false}
}
const propertyService=ref('')
const propertyConsultRoles=PROPERTY_CONSULT_ROLES
const propertyWorkRoles=PROPERTY_WORK_ROLES
const propertyWorkRoleId=ref(''),propertyWorkReceipt=ref(null)
const propertyWorkOffers=ref([]),propertyWorkLoading=ref(false),propertyWorkError=ref(''),propertyPresenceBusy=ref(false),propertyPresenceError=ref('')
let propertyWorkSequence=0
const propertyFacilityWork=computed(()=>activeMissions.value.filter(m=>m.regionCode===character.value?.startRegionCode&&m.id.startsWith('p'+m.regionCode+':')))
const selectedPropertyWork=computed(()=>propertyWorkRoles.find(role=>role.id===propertyWorkRoleId.value)||null)
const propertyRoleForMission=mission=>mission?propertyWorkRoles.find(role=>role.slot===mission.npc?.slot||role.imageKey===mission.npcImageKey)||null:null
const selectedPropertyMission=computed(()=>propertyWorkOffers.value.find(m=>m.npc?.slot===selectedPropertyWork.value?.slot)||null)
const propertyAcceptBlock=computed(()=>{const m=selectedPropertyMission.value;if(!m)return '업무를 확인 중입니다.';if(propertyPresenceBusy.value)return '업무 공간을 확인 중입니다.';if(!state.value||!props.clockReady||busy.value)return '임무 정보를 확인 중입니다.';if(error.value)return '기기 저장 상태를 확인해 주세요.';if(goalStatus(m.fieldId))return '현재 해당 분야의 임무 수락이 제한되어 있습니다.';if(deviceLimitReached.value)return deviceLimitMessage();return ''})
function selectPropertyWork(role){if(!role||propertyFacilityWork.value.length)return;propertyWorkReceipt.value=null;propertyWorkRoleId.value=role.id;acceptError.value=''}
function clearPropertyWork(){propertyWorkRoleId.value='';propertyWorkReceipt.value=null;acceptError.value=''}
async function changePropertyWork(present){
 if(propertyPresenceBusy.value||!props.account)return false
 const account=props.account;propertyPresenceBusy.value=true;propertyPresenceError.value=''
 try{const result=await props.api('/api/game-property-work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:present?'enter':'leave'})});if(result.present!==present||disposed||props.account!==account)throw Error('invalid');await syncProgress(true);return true}
 catch{if(props.account===account&&!disposed)propertyPresenceError.value='업무 진행 상태를 확인하지 못했습니다. 다시 시도해 주세요.';return false}
 finally{if(props.account===account)propertyPresenceBusy.value=false}
}
async function loadPropertyMissions(){
 if(!props.account||!propertySceneActive.value||propertyService.value!=='staff'||arrivedFacility.value?.id!=='property'||propertyWorkLoading.value||disposed)return
 const account=props.account,seq=++propertyWorkSequence;propertyWorkLoading.value=true;propertyWorkError.value=''
 try{const data=await props.api('/api/game-property-missions');if(disposed||seq!==propertyWorkSequence||props.account!==account||propertyService.value!=='staff')return;propertyWorkOffers.value=Array.isArray(data.missions)?data.missions:[]}
 catch{if(!disposed&&seq===propertyWorkSequence&&props.account===account)propertyWorkError.value='부동산 업무를 불러오지 못했습니다.'}
 finally{if(!disposed&&seq===propertyWorkSequence&&props.account===account)propertyWorkLoading.value=false}
}
async function togglePropertyWork(){
 if(propertyPresenceBusy.value)return
 const next=propertyService.value==='staff'?'':'staff'
 if(!await changePropertyWork(next==='staff'))return
 clearPropertyConsult();clearPropertyWork();propertyService.value=next
 if(next==='staff'&&(desktopLayout.value||!propertyFacilityWork.value.length))void loadPropertyMissions()
}
watch(propertyFacilityWork,(next,previous)=>{if(propertyService.value==='staff'&&previous?.length&&!next.length){clearPropertyWork();void loadPropertyMissions()}})
const propertyConsultRoleId=ref('')
const selectedPropertyConsult=computed(()=>propertyConsultRoleId.value==='housing'?propertyConsultRoles.find(role=>role.id==='housing')||null:null)
// One clearly marked fictional listing for testing the PC layout; no server records or transactions.
const propertyStudioImagePool=Object.freeze({'studio-01':'property-sample-studio.webp','studio-02':'property-sample-studio-02.webp','studio-03':'property-sample-studio-03.webp','studio-04':'property-sample-studio-full-04.webp','studio-05':'property-sample-studio-full-05.webp'})
const propertySampleSelection=ref('')
const propertyTypeSelection=ref('')
const propertyHousingTypeMenu=computed(()=>selectedPropertyConsult.value?.id==='housing')
function selectPropertyType(type){if(!propertyHousingTypeMenu.value||type!=='원룸')return;propertyTypeSelection.value=type;propertySampleSelection.value=''}
const currentPropertySamples=computed(()=>character.value?.startRegionCode&&(!propertyHousingTypeMenu.value||propertyTypeSelection.value==='원룸')?(propertyListingsForRegion(character.value.startRegionCode)[selectedPropertyConsult.value?.id]||[]).map(listing=>{const lease=propertyLeaseState.value?.lease;return lease?.listingId===listing.id?{...listing,depositM:lease.depositM,priceM:lease.rentM,areaM2:lease.areaM2}:listing}):[])
const selectedPropertySample=computed(()=>currentPropertySamples.value.find(item=>item.id===propertySampleSelection.value)||null)
const propertySampleImage=sample=>import.meta.env.BASE_URL+'assets/scenes/'+(propertyStudioImagePool[sample.imageKey]||sample.image)
const propertyLeaseState=ref(null),propertyLeaseStep=ref(''),propertyLeaseSignature=ref(''),propertyLeaseBusy=ref(false),propertyLeaseError=ref('')
const propertyLeaseDate=ms=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(ms)
const propertyLeaseTotal=computed(()=>selectedPropertySample.value?.depositM!=null?selectedPropertySample.value.depositM+selectedPropertySample.value.priceM:0)
const propertyLeaseBalance=computed(()=>propertyLeaseState.value?.bankAccount?.balanceM??null)
const propertyLeaseAffordable=computed(()=>propertyLeaseBalance.value!==null&&propertyLeaseBalance.value>=propertyLeaseTotal.value)
const propertyListingOccupied=sample=>propertyLeaseState.value?.occupiedListingIds?.includes(sample.id)&&propertyLeaseState.value?.lease?.listingId!==sample.id
let propertyLeaseSequence=0
async function loadPropertyLease(){
 const account=props.account,seq=++propertyLeaseSequence
 if(!account||disposed)return
 try{const data=await props.api('/api/game-property-lease');if(!disposed&&props.account===account&&seq===propertyLeaseSequence){propertyLeaseState.value=data;return data}}
 catch{if(!disposed&&props.account===account&&seq===propertyLeaseSequence)propertyLeaseError.value='계약 정보를 확인하지 못했습니다. 다시 시도해 주세요.'}
}
function resetPropertyLeaseForm(){propertyLeaseStep.value='';propertyLeaseSignature.value='';propertyLeaseError.value=''}
watch(propertySampleSelection,resetPropertyLeaseForm)
watch(selectedPropertyConsult,role=>{resetPropertyLeaseForm();if(role?.id==='housing')void loadPropertyLease()})
watch(()=>props.account,()=>{++propertyLeaseSequence;propertyLeaseState.value=null;resetPropertyLeaseForm()})
async function openPropertyLease(){
 const sample=selectedPropertySample.value
 if(!sample||selectedPropertyConsult.value?.id!=='housing'||propertyLeaseBusy.value)return
 propertyLeaseBusy.value=true;propertyLeaseError.value=''
 try{const data=await loadPropertyLease();if(!data||selectedPropertySample.value?.id!==sample.id)return
 if(data.lease?.listingId===sample.id){propertyLeaseStep.value='receipt';return}
 if(data.lease){propertyLeaseError.value='이미 임대 계약 중입니다.';return}
 if(data.occupiedListingIds?.includes(sample.id)){propertyLeaseError.value='이미 계약된 매물입니다.';return}
 propertyLeaseSignature.value='';propertyLeaseStep.value='contract'
 }finally{propertyLeaseBusy.value=false}
}
async function confirmPropertyLease(){
 const sample=selectedPropertySample.value,account=props.account
 if(!sample||propertyLeaseStep.value!=='contract'||propertyLeaseBusy.value||!propertyLeaseAffordable.value||propertyLeaseSignature.value.trim()!==character.value?.name)return
 propertyLeaseBusy.value=true;propertyLeaseError.value=''
 try{
 const data=await props.api('/api/game-property-lease',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({listingId:sample.id,areaM2:sample.areaM2,depositM:sample.depositM,rentM:sample.priceM,signature:propertyLeaseSignature.value.trim()})})
 if(disposed||props.account!==account)return
 propertyLeaseState.value={...propertyLeaseState.value,lease:data.lease,bankAccount:data.bankAccount,occupiedListingIds:[...new Set([...(propertyLeaseState.value?.occupiedListingIds||[]),sample.id])]}
 if(selectedPropertySample.value?.id===sample.id)propertyLeaseStep.value='receipt'
 await Promise.all([loadCharacter(),loadBankAccount()])
 }catch(e){if(!disposed&&props.account===account){propertyLeaseError.value=e.code==='LEASE_FUNDS'?'입주에 필요한 잔액이 부족합니다.':e.code==='LEASE_OCCUPIED'?'이미 계약된 매물입니다.':e.code==='LEASE_ACTIVE'?'이미 임대 계약 중입니다.':'계약 상태를 확인해 주세요. 다시 시도할 수 있습니다.';await loadPropertyLease()}}
 finally{propertyLeaseBusy.value=false}
}

function selectPropertyConsult(role){if(role?.id!=='housing')return;propertyConsultRoleId.value=role.id;propertyTypeSelection.value='';propertySampleSelection.value=''}
function clearPropertyConsult(){propertyConsultRoleId.value='';propertySampleSelection.value='';propertyTypeSelection.value=''}
watch(propertySceneActive,open=>{
 if(open){propertyService.value='';clearPropertyConsult();clearPropertyWork();if(!propertyReception.value&&!propertyReceptionError.value)void loadPropertyReception()}
 else{++propertyReceptionSequence;++propertyWorkSequence;propertyReception.value=null;propertyRoster.value=[];propertyWorkOffers.value=[];propertyReceptionLoading.value=false;propertyWorkLoading.value=false;propertyReceptionError.value='';propertyWorkError.value='';propertyPresenceError.value=''}
})
function propertyStaffForRole(role){return role?propertyRoster.value.find(person=>person.slot===role.slot)||null:null}
function propertyNameForRole(role){return propertyStaffForRole(role)?.name||role.name+' 상담사'}
const propertySpeakingRole=computed(()=>propertyService.value==='staff'?(propertyRoleForMission(propertyFacilityWork.value[0]||propertyWorkReceipt.value)||selectedPropertyWork.value):selectedPropertyConsult.value)
const propertyProfilePerson=computed(()=>propertyStaffForRole(propertySpeakingRole.value))
const propertyWorkProfile=role=>role?import.meta.env.BASE_URL+'assets/profiles/'+role.profile:''
const propertyProfileUrl=computed(()=>propertyWorkProfile(propertySpeakingRole.value))
const propertyStaffOfficeLayers=Object.freeze({'property-reception':'property-reception-waist-layer.webp','property-housing':'property-housing-waist-layer.webp','property-commercial':'property-commercial-waist-layer.webp','property-office':'property-office-waist-layer.webp','property-industry':'property-industry-waist-layer.webp','property-land':'property-land-waist-layer.webp'})
const propertyConsultLayerUrl=computed(()=>{if(!desktopLayout.value||propertyService.value!=='consult'||!selectedPropertyConsult.value)return '';const filename=propertyStaffOfficeLayers[selectedPropertyConsult.value.imageKey];return filename?import.meta.env.BASE_URL+'assets/scenes/'+filename:''})
const propertyStaffLayerUrl=computed(()=>{if(!desktopLayout.value||propertyService.value!=='staff')return '';const work=propertyFacilityWork.value[0]||propertyWorkReceipt.value;const key=work?.npcImageKey||propertyRoleForMission(work)?.imageKey||(selectedPropertyMission.value?selectedPropertyWork.value?.imageKey:'');const filename=key&&propertyStaffOfficeLayers[key];return filename?import.meta.env.BASE_URL+'assets/scenes/'+filename:''})
const propertyDialogue=computed(()=>{
 if(propertyService.value==='staff')return propertyWorkReceipt.value?'업무를 맡아주셔서 감사합니다. 완료되면 결과를 확인해 드리겠습니다.':propertyFacilityWork.value.length?'맡으신 업무가 진행 중입니다. 완료까지 이어서 진행해 주세요.':selectedPropertyMission.value?.intro||''
 if(selectedPropertyConsult.value)return propertyProfilePerson.value?selectedPropertyConsult.value.greeting:''
 return propertyReception.value?(propertyService.value==='consult'?'어떤 종류의 매물을 찾으세요?':'어서 오세요. 어떤 매물을 찾으세요?'):''
})
const propertyDialogueVisible=ref('')
let propertyDialogueTimer=0
function finishPropertyDialogue(){clearInterval(propertyDialogueTimer);propertyDialogueTimer=0;propertyDialogueVisible.value=propertyDialogue.value}
watch([propertySceneActive,propertyDialogue],([open,line],_,onCleanup)=>{
 clearInterval(propertyDialogueTimer);propertyDialogueTimer=0
 if(!open||!line){propertyDialogueVisible.value='';return}
 if(typeof window==='undefined'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){propertyDialogueVisible.value=line;return}
 const letters=Array.from(line);let cursor=0;propertyDialogueVisible.value=''
 propertyDialogueTimer=setInterval(()=>{propertyDialogueVisible.value=letters.slice(0,++cursor).join('');if(cursor>=letters.length)finishPropertyDialogue()},30)
 onCleanup(()=>{clearInterval(propertyDialogueTimer);propertyDialogueTimer=0})
},{immediate:true})
function togglePropertyConsult(){clearPropertyConsult();clearPropertyWork();propertyService.value=propertyService.value==='consult'?'':'consult'}
const adminIntroOpen=ref(true)
const adminArea=ref('')
const adminWorkSceneActive=computed(()=>adminSceneActive.value&&adminArea.value==='staff'&&!adminIntroOpen.value&&!adminSeasonLoading.value)
const adminLobbySceneActive=computed(()=>adminSceneActive.value&&!selectedAdminArea.value&&!adminIntroOpen.value&&!adminSeasonLoading.value)
const adminWorkOffers=ref([]),adminWorkLoading=ref(false),adminWorkError=ref(''),adminPresenceBusy=ref(false),adminPresenceError=ref('')
let adminWorkSequence=0
const adminFacilityWork=computed(()=>activeMissions.value.filter(m=>m.regionCode===character.value?.startRegionCode&&m.id.startsWith('a'+m.regionCode+':')))
const adminActivePerson=computed(()=>adminStaffDisplay.value.find(x=>x.npc.npcId===adminFacilityWork.value[0]?.npcId)||null)
const selectedAdminMission=computed(()=>adminWorkOffers.value.find(m=>m.npc?.npcId===adminSelectedNpcId.value)||null)
const adminAcceptBlock=computed(()=>{const m=selectedAdminMission.value;if(!m)return '업무를 확인 중입니다.';if(adminPresenceBusy.value)return '업무 공간을 확인 중입니다.';if(!state.value||!props.clockReady||busy.value)return '임무 정보를 확인 중입니다.';if(error.value)return '기기 저장 상태를 확인해 주세요.';if(goalStatus(m.fieldId))return '현재 해당 분야의 임무 수락이 제한되어 있습니다.';if(deviceLimitReached.value)return deviceLimitMessage();return ''})
async function changeAdminWork(present){
 if(adminPresenceBusy.value||!props.account)return false
 const account=props.account;adminPresenceBusy.value=true;adminPresenceError.value=''
 try{const result=await props.api('/api/game-admin-work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:present?'enter':'leave'})});if(result.present!==present||disposed||props.account!==account)throw Error('invalid');await syncProgress(true);return true}
 catch{if(props.account===account&&!disposed)adminPresenceError.value='업무 진행 상태를 확인하지 못했습니다. 다시 시도해 주세요.';return false}
 finally{if(props.account===account)adminPresenceBusy.value=false}
}
async function loadAdminMissions(){
 if(!props.account||!adminSceneActive.value||adminArea.value!=='staff'||arrivedFacility.value?.id!=='administration'||adminWorkLoading.value||disposed)return
 const account=props.account,seq=++adminWorkSequence;adminWorkLoading.value=true;adminWorkError.value=''
 try{const data=await props.api('/api/game-admin-missions');if(disposed||seq!==adminWorkSequence||props.account!==account||adminArea.value!=='staff')return;adminWorkOffers.value=Array.isArray(data.missions)?data.missions:[]}
 catch{if(!disposed&&seq===adminWorkSequence&&props.account===account)adminWorkError.value='행정 업무를 불러오지 못했습니다.'}
 finally{if(!disposed&&seq===adminWorkSequence&&props.account===account)adminWorkLoading.value=false}
}
async function chooseAdminArea(area){
 if(adminPresenceBusy.value)return
 if(area.id==='staff'&&!await changeAdminWork(true))return
 adminArea.value=area.id
 if(area.id==='staff'&&(desktopLayout.value||!adminFacilityWork.value.length))void loadAdminMissions()
}
watch(adminFacilityWork,(next,previous)=>{if(adminArea.value==='staff'&&previous?.length&&!next.length){adminSelectedNpcId.value='';void loadAdminMissions()}})
const adminStaff=ref([]),adminStaffLoading=ref(false),adminStaffError=ref(''),adminCounterNpcId=ref(''),adminSelectedNpcId=ref('')
let adminStaffSequence=0
const adminStaffDisplay=computed(()=>adminStaff.value.map(npc=>({npc,variant:adminStaffVariant(npc.imageKey)})).filter(x=>x.variant))
const adminCounterPerson=computed(()=>adminStaffDisplay.value.find(x=>x.npc.npcId===adminCounterNpcId.value)||null)
const adminSelectedPerson=computed(()=>adminStaffDisplay.value.find(x=>x.npc.npcId===adminSelectedNpcId.value)||null)
const adminRenameOpen=ref(false),adminRenameStatus=ref(null),adminRenameName=ref(''),adminRenameBusy=ref(false),adminRenameError=ref(''),adminRenameDone=ref(false)
let adminRenameSequence=0,pendingAdminRenameRestore=false
const adminNameRemaining=computed(()=>adminRenameStatus.value&&props.clockReady?Math.max(0,adminRenameStatus.value.availableAtMs-props.nowMs):null)
const adminNameValid=computed(()=>{const name=adminRenameName.value.normalize('NFC').trim();return !!name&&Array.from(name).length<=24&&name!==adminRenameStatus.value?.name&&!/[\p{Cc}\p{Cf}]/u.test(name)})
watch(adminCounterNpcId,()=>{++adminRenameSequence;adminRenameOpen.value=false;adminRenameStatus.value=null;adminRenameName.value='';adminRenameBusy.value=false;adminRenameError.value='';adminRenameDone.value=false})
async function loadAdminRename(){
 if(adminCounterPerson.value?.variant.slot!==1||!props.account)return
 const seq=++adminRenameSequence,account=props.account
 adminRenameBusy.value=true;adminRenameError.value=''
 try{const data=await props.api('/api/game-character-name');if(seq!==adminRenameSequence||account!==props.account||!adminRenameOpen.value)return;if(typeof data.name!=='string'||!Number.isFinite(data.availableAtMs))throw Error('invalid');adminRenameStatus.value=data;if(character.value&&character.value.name!==data.name)character.value={...character.value,name:data.name}}
 catch{if(seq===adminRenameSequence&&account===props.account)adminRenameError.value='이름 변경 정보를 확인하지 못했습니다.'}
 finally{if(seq===adminRenameSequence&&account===props.account)adminRenameBusy.value=false}
}
function openAdminRename(){adminRenameOpen.value=true;adminRenameDone.value=false;void loadAdminRename()}
watch(adminCounterPerson,person=>{if(pendingAdminRenameRestore&&person?.variant.slot===1){pendingAdminRenameRestore=false;openAdminRename()}})
async function submitAdminRename(){
 if(adminRenameBusy.value||adminNameRemaining.value!==0||!adminNameValid.value||adminCounterPerson.value?.variant.slot!==1)return
 const seq=++adminRenameSequence,account=props.account,npcId=adminCounterPerson.value.npc.npcId
 adminRenameBusy.value=true;adminRenameError.value='';adminRenameDone.value=false
 try{
  const data=await props.api('/api/game-character-name',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:adminRenameName.value,npcId})})
  if(seq!==adminRenameSequence||account!==props.account)return
  if(typeof data.name!=='string'||!Number.isFinite(data.availableAtMs))throw Error('invalid')
  if(character.value)character.value={...character.value,name:data.name}
  adminRenameStatus.value=data;adminRenameName.value='';adminRenameDone.value=true
 }catch(e){if(seq===adminRenameSequence&&account===props.account){adminRenameError.value=e.code==='NAME_COOLDOWN'?'24시간 후 다시 변경할 수 있습니다.':e.code==='NAME_UNCHANGED'?'현재 이름과 같습니다.':'이름 변경을 확인하지 못했습니다.';if(e.code==='NAME_COOLDOWN')void loadAdminRename()}}
 finally{if(seq===adminRenameSequence&&account===props.account)adminRenameBusy.value=false}
}
const adminCounterArt=computed(()=>adminCounterPerson.value?import.meta.env.BASE_URL+'assets/scenes/'+(desktopLayout.value?adminCounterPerson.value.variant.desktop:adminCounterPerson.value.variant.mobile):'')
const adminWorkroomUrl=computed(()=>import.meta.env.BASE_URL+'assets/scenes/'+(desktopLayout.value?'administration-workroom-hd.webp':'administration-workroom.webp'))
const adminStaffOfficeLayers=Object.freeze({'admin-registration':'admin-registration-waist-layer.webp','admin-civil':'admin-civil-waist-layer.webp','admin-regional':'admin-regional-waist-layer.webp','admin-records':'admin-records-waist-layer.webp'})
const adminStaffSceneUrl=computed(()=>adminWorkroomUrl.value)
const adminStaffLayerUrl=computed(()=>{const art=desktopLayout.value?adminStaffVariant(adminFacilityWork.value[0]?.npcImageKey||selectedAdminMission.value?.npc?.imageKey):null;const filename=art&&adminStaffOfficeLayers[art.imageKey];return filename?import.meta.env.BASE_URL+'assets/scenes/'+filename:''})
const adminSceneArt=computed(()=>adminArea.value==='staff'?adminWorkroomUrl.value:adminArea.value==='civil'&&adminCounterPerson.value?adminCounterArt.value:adminLobbyUrl.value)
const adminDialogue=computed(()=>adminArea.value==='civil'?adminCounterPerson.value?.variant.greeting||'':adminArea.value==='staff'?(adminFacilityWork.value.length?'맡으신 업무가 진행 중입니다. 완료까지 이어서 진행해 주세요.':adminSelectedPerson.value?(selectedAdminMission.value?.intro||adminSelectedPerson.value.variant.description):''):'')
const adminDialogueVisible=ref('')
let adminDialogueTimer=0
function finishAdminDialogue(){clearInterval(adminDialogueTimer);adminDialogueTimer=0;adminDialogueVisible.value=adminDialogue.value}
watch([adminSceneActive,adminDialogue,desktopLayout],([open,line,desktop],_,onCleanup)=>{
 clearInterval(adminDialogueTimer);adminDialogueTimer=0
 if(!open||!line){adminDialogueVisible.value='';return}
 if(typeof window==='undefined'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){adminDialogueVisible.value=line;return}
 const letters=Array.from(line);let cursor=0;adminDialogueVisible.value=''
 adminDialogueTimer=setInterval(()=>{adminDialogueVisible.value=letters.slice(0,++cursor).join('');if(cursor>=letters.length)finishAdminDialogue()},30)
 onCleanup(()=>{clearInterval(adminDialogueTimer);adminDialogueTimer=0})
},{immediate:true})
const adminProfile=person=>person?import.meta.env.BASE_URL+'assets/profiles/'+person.variant.profile:''
function selectAdminCounter(person){adminCounterNpcId.value=person.npc.npcId}
async function loadAdminStaff(){
 if(!adminSceneActive.value||!props.account||adminStaffLoading.value)return
 if(adminStaff.value.length)return
 const seq=++adminStaffSequence,account=props.account,regionCode=character.value?.startRegionCode
 adminStaffLoading.value=true;adminStaffError.value=''
 try{
  const data=await props.api('/api/game-admin-staff')
  if(seq!==adminStaffSequence||account!==props.account||!adminSceneActive.value)return
  const roster=Array.isArray(data.staff)?data.staff.filter(npc=>npc.regionCode===regionCode&&npc.facilityId==='administration'&&adminStaffVariant(npc.imageKey)?.gender===npc.gender&&typeof npc.name==='string'):[]
  if(roster.length!==4)throw Error('invalid roster')
  adminStaff.value=roster
 }catch{if(seq===adminStaffSequence&&account===props.account)adminStaffError.value='직원 정보를 확인하지 못했습니다.'}
 finally{if(seq===adminStaffSequence&&account===props.account)adminStaffLoading.value=false}
}
watch(adminSceneActive,open=>{if(!open){++adminStaffSequence;adminStaff.value=[];adminStaffLoading.value=false;adminStaffError.value='';adminCounterNpcId.value='';adminSelectedNpcId.value='';++adminWorkSequence;adminWorkLoading.value=false;adminWorkOffers.value=[]}})
watch(adminArea,area=>{if(area==='civil'||area==='staff')void loadAdminStaff()})
async function returnAdminLobby(){if(adminArea.value==='staff'&&!await changeAdminWork(false))return;adminSelectedNpcId.value='';adminArea.value='';adminCounterNpcId.value='';++adminWorkSequence;adminWorkLoading.value=false;adminWorkOffers.value=[]}

const adminAreas=Object.freeze([
 {id:'civil',name:'민원 창구',description:'개인 행정 및 각종 안내'},
 {id:'staff',name:'직원 업무 공간',description:'담당자와 행정 업무 진행'}
])
const selectedAdminArea=computed(()=>adminAreas.find(area=>area.id===adminArea.value)||null)
const adminLobbyUrl=computed(()=>import.meta.env.BASE_URL+'assets/scenes/'+(desktopLayout.value?'administration-lobby-hd.webp':'administration-lobby.webp'))
watch(adminSceneActive,open=>{if(open)adminArea.value=''})
const adminSeasonLoading=ref(false),adminSeasonSeen=ref(false),adminSeasonSaving=ref(false),adminSeasonSaveError=ref('')
let adminEntrySequence=0
watch(adminSceneActive,open=>{if(open)void loadAdminSeason();else ++adminEntrySequence})
async function loadAdminSeason(){
 const sequence=++adminEntrySequence,account=props.account,resumeIntro=restoredAdminIntro
 restoredAdminIntro=null
 adminIntroOpen.value=true;adminSeasonSeen.value=false;adminSeasonLoading.value=true;adminSeasonSaving.value=false;adminSeasonSaveError.value=''
 try{
  const data=await props.api('/api/game-admin-season')
  if(sequence!==adminEntrySequence||account!==props.account||!adminSceneActive.value)return
  adminSeasonSeen.value=data?.seasonId===adminSeason.id&&data.seen===true
  adminIntroOpen.value=!adminSeasonSeen.value
  if(typeof resumeIntro==='boolean')adminIntroOpen.value=resumeIntro
 }catch{if(sequence===adminEntrySequence&&account===props.account)adminSeasonSaveError.value='시즌 확인 기록을 불러오지 못했습니다.'}
 finally{if(sequence===adminEntrySequence&&account===props.account)adminSeasonLoading.value=false}
}
async function continueAdminSeason(){
 if(adminSeasonSaving.value)return
 if(adminSeasonSeen.value){adminIntroOpen.value=false;return}
 const sequence=adminEntrySequence,account=props.account
 adminSeasonSaving.value=true
 try{
  const data=await props.api('/api/game-admin-season',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({seasonId:adminSeason.id})})
  if(sequence!==adminEntrySequence||account!==props.account||!adminSceneActive.value)return
  if(data?.seasonId!==adminSeason.id||data.seen!==true)throw Error('invalid season response')
  adminSeasonSeen.value=true;adminSeasonSaveError.value=''
 }catch{if(sequence===adminEntrySequence&&account===props.account)adminSeasonSaveError.value='시즌 확인 기록을 저장하지 못했습니다. 다음 방문 시 다시 확인합니다.'}
 finally{if(sequence===adminEntrySequence&&account===props.account&&adminSceneActive.value){adminSeasonSaving.value=false;adminIntroOpen.value=false}}
}
const adminPosterUrl=computed(()=>import.meta.env.BASE_URL+'assets/scenes/'+(desktopLayout.value?adminSeason.desktopArt:adminSeason.mobileArt))
const desktopRegionMenuTarget=ref(null),desktopFacilityMenuTarget=ref(null),desktopFacilityBack=ref(null)
const desktopFacilitySidebarActive=computed(()=>desktopLayout.value&&isRegionPage.value&&gameTab.value==='facility'&&['bank','administration','property'].includes(panelTab.value))
const desktopFacilityName=computed(()=>desktopSection.value==='transport'?'교통':panelTab.value==='administration'?'행정센터':localWorldPlace(panelTab.value)?.name||'지역 활동')
const inlineActivityPanel=computed(()=>inlineRegionPanel.value&&!bankSceneActive.value&&!adminSceneActive.value&&!propertySceneActive.value)
const desktopRegionNavigationBusy=computed(()=>desktopLayout.value&&isRegionPage.value&&(locationBusy.value||bankPresenceBusy.value||adminPresenceBusy.value||propertyPresenceBusy.value||acceptBusy.value||adminRenameBusy.value||adminSeasonSaving.value))
const regionPanelTarget=computed(()=>gameViewScope+(inlineRegionPanel.value?' #region-inline-'+panelTab.value:' .game-view'))
watch(inlineRegionPanel,inline=>{if(inline&&gameTab.value!=='world')regionGroup.value=gameTab.value==='facility'?(regionGroups.value.find(group=>group.place===panelTab.value)?.id||''):'personal'})
function toggleRegionGroup(id){if(locationBusy.value)return;if(gameTab.value!=='world')closeGamePanel();regionGroup.value=regionGroup.value===id?'':id}
function toggleRegionPersonal(tab){if(locationBusy.value||isActivityLocked(tab))return;if(gameTab.value===tab){closeGamePanel();return}void openWorldPanel(tab)}
function toggleStory(){if(locationBusy.value)return;if(gameTab.value==='story'){closeGamePanel();return}regionGroup.value='';void openWorldPanel('story')}
const storyEntryExpanded=ref(true)
const storyZeroExpanded=ref(true),storyZeroBusy=ref(false),storyZeroError=ref('')
const storyZeroMissionExpanded=ref(true),storyZeroMissionError=ref('')
const storyZeroAvailable=computed(()=>characterComplete.value&&!!storyNpc.value)
const storyZeroMissionAvailable=computed(()=>storyZeroAvailable.value&&storyZeroCompleted.value)
const latestStoryStageLabel=computed(()=>storyZeroAvailable.value?STORY_ZERO.stageLabel:STORY_ENTRY.stageLabel)
async function completeStoryZero(){
 if(!storyZeroAvailable.value||storyZeroCompleted.value||storyZeroBusy.value)return
 storyZeroBusy.value=true;storyZeroError.value=''
 try{const data=await props.api('/api/game-story',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:STORY_ZERO.id})});if(!data.completed)throw Error('Story not completed');if(!disposed){storyZeroCompleted.value=true;storyZeroExpanded.value=false;storyZeroMissionExpanded.value=true}}
 catch{if(!disposed)storyZeroError.value='스토리 진행을 확인하지 못했습니다. 다시 시도해 주세요.'}
 finally{storyZeroBusy.value=false}
}
async function completeStoryZeroMission(){
 if(!storyZeroMissionAvailable.value||storyZeroMissionCompleted.value||storyZeroBusy.value)return
 storyZeroBusy.value=true;storyZeroMissionError.value=''
 try{const data=await props.api('/api/game-story',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:STORY_ZERO_MISSIONS.id})});if(!data.completed)throw Error('Story not completed');if(!disposed)storyZeroMissionCompleted.value=true}
 catch{if(!disposed)storyZeroMissionError.value='스토리 진행을 확인하지 못했습니다. 다시 시도해 주세요.'}
 finally{storyZeroBusy.value=false}
}
const npcGenerator=ref(null),npcGeneratorView=ref(null)
const storyNpc=ref(null),storyNpcReady=ref(false),storyNpcBusy=ref(false),storyNpcError=ref('')
async function loadStoryNpc(){
 if(!props.account||storyNpcBusy.value)return
 storyNpcBusy.value=true;storyNpcError.value=''
 try{const data=await props.api('/api/game-npcs?role='+STORY_ENTRY.npc.role);if(!disposed){storyNpc.value=data.npc||null;storyNpcReady.value=true}}
 catch{if(!disposed)storyNpcError.value='NPC 정보를 확인하지 못했습니다.'}
 finally{storyNpcBusy.value=false}
}
function beginStoryNpc(){if(storyNpcReady.value&&!storyNpc.value){regionGroup.value='';selectGameTab('npc')}}
async function confirmStoryNpc(candidate){
 if(!storyNpcReady.value||storyNpc.value||storyNpcBusy.value||!candidate)return
 storyNpcBusy.value=true;storyNpcError.value=''
 try{const data=await props.api('/api/game-npcs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:STORY_ENTRY.npc.role,name:candidate.name,gender:candidate.gender})});if(!disposed){if(!data.npc)throw Error('missing NPC');storyEntryExpanded.value=true;storyNpc.value=data.npc;regionGroup.value='';selectGameTab('story')}}
 catch{if(!disposed)storyNpcError.value='NPC 배정을 확인하지 못했습니다. 다시 시도해 주세요.'}
 finally{storyNpcBusy.value=false}
}
function enterRegion(){
 if(!characterComplete.value)return
 if(gameTab.value!=='world')closeGamePanel()
 selectedPlace.value='';facilityMenuOpen.value=false;worldMenuOpen.value=false;regionGroup.value=''
 worldPage.value='region'
}
async function leaveRegion(){
 if(desktopRegionNavigationBusy.value)return
 if(desktopLayout.value&&gameTab.value==='facility'){await closeWorldPanel();if(gameTab.value!=='world')return}
 if(gameTab.value!=='world')closeGamePanel()
 selectedPlace.value='';facilityMenuOpen.value=false;worldMenuOpen.value=false
 worldPage.value='world'
}
watch(()=>props.account,account=>{if(!account)worldPage.value='region'})

const worldLocation=ref(null),locationBusy=ref(false),locationError=ref(''),selectedPlace=ref('')
let locationSequence=0
const displayLocation=computed(()=>localWorldDisplay(worldLocation.value,props.clockReady?props.nowMs:null))
const playerPosition=computed(()=>isRegionPage.value?localWorldPosition(displayLocation.value,props.clockReady?props.nowMs:null):{x:50,y:50})
const worldPlayer=ref(null)
let moveFrame=0
function stopMovementAnimation(){if(moveFrame){cancelAnimationFrame(moveFrame);moveFrame=0}}
function paintMovement(){
 moveFrame=0
 const movement=worldLocation.value?.movement,element=worldPlayer.value
 if(!isRegionPage.value||!element||!movement||!props.clockReady)return
 const serverNow=props.readMovementTime?.()??props.nowMs
 const p=localWorldPosition(worldLocation.value,serverNow)
 element.style.left=p.x+'%';element.style.top=p.y+'%'
 if(serverNow<movement.arrivesAtMs)moveFrame=requestAnimationFrame(paintMovement)
}
function startMovementAnimation(){
 stopMovementAnimation()
 if(typeof window==='undefined'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
 if(isRegionPage.value&&worldLocation.value?.movement&&props.clockReady)moveFrame=requestAnimationFrame(paintMovement)
}
watch([worldPlayer,isRegionPage,()=>worldLocation.value?.movement?.startedAtMs,()=>worldLocation.value?.movement?.targetId,()=>props.clockReady],startMovementAnimation,{flush:'post'})

const selectedFacility=computed(()=>localWorldPlace(selectedPlace.value))
const currentFacility=computed(()=>localWorldPlace(displayLocation.value?.placeId))
const facilityMenuOpen=ref(false)
const arrivedFacility=computed(()=>isRegionPage.value&&!displayLocation.value?.movement&&['home','bank','administration','property'].includes(currentFacility.value?.id)?currentFacility.value:null)
watch(()=>arrivedFacility.value?.id,()=>{if(gameTab.value==='facility')closeGamePanel();facilityMenuOpen.value=false})
async function toggleFacilityMenu(){
 if(!arrivedFacility.value||isActivityLocked(arrivedFacility.value.id))return
 if(gameTab.value==='facility'){void closeWorldPanel();return}
 if(arrivedFacility.value.id==='property'&&!propertyReception.value&&!propertyReceptionError.value){await loadPropertyReception();if(disposed||arrivedFacility.value?.id!=='property')return}
 worldMenuOpen.value=false;selectedPlace.value=''
 facilityMenuOpen.value=true;gameTab.value='facility';panelTab.value=arrivedFacility.value.id;desktopSection.value=arrivedFacility.value.id
 try{sessionStorage.setItem('myon-game-panel','world')}catch{}
 if(arrivedFacility.value.id==='bank'){bankService.value='';bankWorkSelected.value='';bankWorkReceipt.value=null;void loadBankAccount()}
 if(scrollArea.value)scrollArea.value.scrollTop=0
 await nextTick();(desktopFacilitySidebarActive.value?desktopFacilityBack.value:popupClose.value)?.focus({preventScroll:true})
}
const bankAccount=ref(null),bankReady=ref(false),bankBusy=ref(false),bankError=ref('')
const bankService=ref('')
const bankPresenceBusy=ref(false),bankPresenceError=ref('')
const bankFacilityWork=computed(()=>activeMissions.value.filter(m=>m.regionCode===character.value?.startRegionCode&&m.id.startsWith('b'+m.regionCode+':')))
async function changeBankWork(present){
 if(bankPresenceBusy.value||!props.account)return false
 const account=props.account;bankPresenceBusy.value=true;bankPresenceError.value=''
 try{const result=await props.api('/api/game-bank-work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:present?'enter':'leave'})});if(result.present!==present||disposed||props.account!==account)throw Error('invalid');await syncProgress(true);return true}
 catch{if(props.account===account&&!disposed)bankPresenceError.value='업무 진행 상태를 확인하지 못했습니다. 다시 시도해 주세요.';return false}
 finally{if(props.account===account)bankPresenceBusy.value=false}
}
const bankWorkSelected=ref(''),bankWorkReceipt=ref(null)
watch(bankFacilityWork,(next,previous)=>{if(bankService.value==='missions'&&previous?.length&&!next.length){bankWorkReceipt.value=null;bankWorkSelected.value='';void loadBankMissions()}})
const bankStaff=ref(null)
function validBankStaff(npc,regionCode){return !!npc&&npc.regionCode===regionCode&&npc.facilityId==='bank'&&typeof npc.npcId==='string'&&/^[가-힣]{3}$/.test(npc.name)&&!!bankStaffVariant(npc.imageKey)&&bankStaffVariant(npc.imageKey).gender===npc.gender}
const bankStaffOfficeLayers=Object.freeze({'bank-female':'bank-female-waist-layer.webp','bank-female-bob':'bank-female-bob-waist-layer.webp','bank-male':'bank-male-waist-layer.webp','bank-male-glasses':'bank-male-glasses-waist-layer.webp','bank-male-crop':'bank-male-crop-waist-layer.webp','bank-female-pony':'bank-female-pony-waist-layer.webp'})
const bankStaffLayerUrl=computed(()=>{if(!desktopLayout.value||bankService.value!=='missions')return '';const work=bankFacilityWork.value[0]||bankWorkReceipt.value;const art=bankStaffVariant(work?.npcImageKey||selectedBankMission.value?.npc?.imageKey);const filename=art&&bankStaffOfficeLayers[art.imageKey];return filename?import.meta.env.BASE_URL+'assets/scenes/'+filename:''})
const bankSceneUrl=computed(()=>{if(bankService.value==='missions')return import.meta.env.BASE_URL+'assets/scenes/'+(desktopLayout.value?'bank-workroom-hd.png':'bank-workroom.webp');const art=bankStaffVariant(bankStaff.value?.imageKey)||bankStaffVariant('bank-female');return import.meta.env.BASE_URL+'assets/scenes/'+(desktopLayout.value?art.desktop:art.mobile)+'?v=3'})
const selectedBankMission=computed(()=>bankOffers.value.find(m=>m.id===bankWorkSelected.value)||null)
const bankAcceptBlock=computed(()=>{const m=selectedBankMission.value;if(!m)return '';if(bankPresenceBusy.value)return '업무 공간을 확인 중입니다.';if(!m.npc)return '담당 직원을 확인 중입니다.';if(!state.value||!props.clockReady||busy.value)return '임무 정보를 확인 중입니다.';if(error.value)return '기기 저장 상태를 확인해 주세요.';if(goalStatus(m.fieldId))return '현재 해당 분야의 임무 수락이 제한되어 있습니다.';if(deviceLimitReached.value)return deviceLimitMessage();return ''})
const bankDutySpeaker=computed(()=>{const work=bankFacilityWork.value[0]||bankWorkReceipt.value;return work?{name:work.npcName,imageKey:work.npcImageKey}:selectedBankMission.value?.npc||null})
const bankWorkProfile=npc=>{const art=bankStaffVariant(npc?.imageKey);return art?import.meta.env.BASE_URL+'assets/profiles/'+art.profile:''}
const adminWorkProfile=npc=>{const art=adminStaffVariant(npc?.imageKey);return art?import.meta.env.BASE_URL+'assets/profiles/'+art.profile:''}
const bankDutyProfile=computed(()=>bankWorkProfile(bankDutySpeaker.value))
function selectBankWork(mission){if(bankFacilityWork.value.length)return;bankWorkReceipt.value=null;bankWorkSelected.value=mission.id;acceptError.value=''}
function clearBankWork(){bankWorkSelected.value='';bankWorkReceipt.value=null;acceptError.value=''}
const bankDialogue=computed(()=>bankService.value==='missions'?(bankWorkReceipt.value?'업무를 맡아주셔서 감사합니다. 완료되면 결과를 확인해 드리겠습니다.':bankFacilityWork.value.length?'맡으신 업무가 진행 중입니다. 완료까지 이어서 진행해 주세요.':selectedBankMission.value?(selectedBankMission.value.intro||'담당 업무를 확인해 주세요.'):'') : !bankReady.value?'어서 오세요. 계좌 정보를 확인하고 있습니다.':bankAccount.value?'어서 오세요. 어떤 업무를 도와드릴까요?':'어서 오세요. 아직 개인 계좌가 없으시네요. 계좌를 개설하시면 임무 보상을 받으실 수 있습니다.')
const bankDialogueVisible=ref('')
let bankDialogueTimer=0
function finishBankDialogue(){clearInterval(bankDialogueTimer);bankDialogueTimer=0;bankDialogueVisible.value=bankDialogue.value}
watch([gameTab,panelTab,bankDialogue],([tab,panel,line],_,onCleanup)=>{
 clearInterval(bankDialogueTimer);bankDialogueTimer=0
 if(tab!=='facility'||panel!=='bank'||!line){bankDialogueVisible.value='';return}
 if(!bankReady.value||typeof window==='undefined'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){bankDialogueVisible.value=line;return}
 const letters=Array.from(line);let cursor=0;bankDialogueVisible.value=''
 bankDialogueTimer=setInterval(()=>{bankDialogueVisible.value=letters.slice(0,++cursor).join('');if(cursor>=letters.length)finishBankDialogue()},30)
 onCleanup(()=>{clearInterval(bankDialogueTimer);bankDialogueTimer=0})
},{immediate:true})

async function toggleBankService(service){if(!bankAccount.value||bankPresenceBusy.value)return;const next=bankService.value===service?'':service;if(bankService.value==='missions'&&next!=='missions'&&!await changeBankWork(false))return;if(next==='missions'&&!await changeBankWork(true))return;clearBankWork();bankService.value=next;if(next==='missions'&&(desktopLayout.value||!bankFacilityWork.value.length))void loadBankMissions();if(next==='account')void loadBankAccount()}
const bankOffers=ref([]),bankBoardBusy=ref(false),bankBoardError=ref('')
// All facilities share one PC staff menu; mobile keeps the original portrait cards.
function desktopWorkCards(offers,active,receipt,selected,select,loading,waitingForStaff=false){
 const assigned=receipt?[...active,receipt]:active
 return {offers:offers.filter(m=>!assigned.some(work=>work.id===m.id||(work.npcId&&work.npcId===m.npc?.npcId)||work.title===m.title)),selectedId:assigned.length?null:selected?.id,select,loading,waitingForStaff,locked:assigned.length>0}
}
const desktopStaffMenu=computed(()=>{
 if(!desktopFacilitySidebarActive.value)return null
 if(bankSceneActive.value&&bankAccount.value&&bankService.value==='missions')return desktopWorkCards(bankOffers.value,bankFacilityWork.value,bankWorkReceipt.value,selectedBankMission.value,selectBankWork,bankBoardBusy.value)
 if(adminWorkSceneActive.value)return desktopWorkCards(adminWorkOffers.value,adminFacilityWork.value,null,selectedAdminMission.value,mission=>{adminSelectedNpcId.value=mission.npc.npcId;acceptError.value=''},adminStaffLoading.value||adminWorkLoading.value,adminStaffLoading.value&&!adminStaff.value.length)
 if(propertySceneActive.value&&propertyService.value==='staff')return desktopWorkCards(propertyWorkOffers.value,propertyFacilityWork.value,propertyWorkReceipt.value,selectedPropertyMission.value,mission=>selectPropertyWork(propertyRoleForMission(mission)),propertyWorkLoading.value)
 return null
})
// A staff workspace with no open conversation has no desktop bottom panel.
const desktopStaffConsulting=computed(()=>!!desktopStaffMenu.value?.selectedId&&!desktopStaffMenu.value.locked)
const desktopStaffActive=computed(()=>!!desktopStaffMenu.value?.locked)
const desktopStaffIdle=computed(()=>{
 const menu=desktopStaffMenu.value
 if(!menu||menu.selectedId||menu.locked||acceptError.value)return false
 if(panelTab.value==='bank')return !bankPresenceError.value&&!bankError.value&&!bankBoardError.value
 if(panelTab.value==='administration')return !adminPresenceError.value&&!adminStaffError.value&&!adminWorkError.value
 if(panelTab.value==='property')return !propertyPresenceError.value&&!propertyReceptionError.value&&!propertyWorkError.value
 return false
})
watch(desktopLayout,desktop=>{
 if(!desktop)return
 if(bankSceneActive.value&&bankService.value==='missions')void loadBankMissions()
 if(adminWorkSceneActive.value)void loadAdminMissions()
 if(propertySceneActive.value&&propertyService.value==='staff')void loadPropertyMissions()
})
let bankSequence=0,bankBoardSequence=0
watch(()=>props.account,()=>{
 ++bankSequence;++bankBoardSequence;bankService.value='';bankPresenceBusy.value=false;bankPresenceError.value='';bankStaff.value=null;bankWorkSelected.value='';bankWorkReceipt.value=null;bankAccount.value=null;bankReady.value=false;bankBusy.value=false;bankError.value='';bankOffers.value=[];bankBoardBusy.value=false;bankBoardError.value=''
 if(props.account)void loadBankAccount()
})
async function loadBankAccount(){
 if(!props.account||disposed||bankBusy.value)return
 const account=props.account,seq=++bankSequence
 try{
  const data=await props.api('/api/game-bank')
  if(disposed||account!==props.account||seq!==bankSequence)return
  bankAccount.value=data.bankAccount||null;bankReady.value=true;bankError.value=''
 }catch{if(!disposed&&account===props.account&&seq===bankSequence)bankError.value='계좌 정보를 확인하지 못했습니다.'}
}
async function openBankAccount(){
 if(!props.account||!bankReady.value||bankAccount.value||bankBusy.value||arrivedFacility.value?.id!=='bank')return
 const account=props.account,seq=++bankSequence;bankBusy.value=true;bankError.value=''
 try{
  const data=await props.api('/api/game-bank',{method:'POST'})
  if(disposed||account!==props.account||seq!==bankSequence)return
  bankAccount.value=data.bankAccount||null;bankReady.value=true;if(bankAccount.value)bankService.value='account'
 }catch{if(!disposed&&account===props.account&&seq===bankSequence)bankError.value='계좌 신설을 확인하지 못했습니다.'}
 finally{if(!disposed&&account===props.account&&seq===bankSequence){bankBusy.value=false;void loadBankAccount()}}
}
async function loadBankMissions(){
 if(!props.account||arrivedFacility.value?.id!=='bank'||bankBoardBusy.value||disposed)return
 const account=props.account,seq=++bankBoardSequence;bankBoardBusy.value=true;bankBoardError.value=''
 try{
  const data=await props.api('/api/game-bank-missions')
  if(disposed||account!==props.account||seq!==bankBoardSequence||arrivedFacility.value?.id!=='bank')return
  bankOffers.value=Array.isArray(data.missions)?data.missions:[]
 }catch{if(!disposed&&account===props.account&&seq===bankBoardSequence)bankBoardError.value='은행 임무를 불러오지 못했습니다.'}
 finally{if(!disposed&&seq===bankBoardSequence)bankBoardBusy.value=false}
}

const destinationFacility=computed(()=>localWorldPlace(displayLocation.value?.movement?.targetId))
const positionStyle=position=>({left:position.x+'%',top:position.y+'%'})
const moveRemaining=computed(()=>displayLocation.value?.movement&&props.clockReady?Math.max(0,displayLocation.value.movement.arrivesAtMs-props.nowMs):null)
watch([()=>props.account,()=>character.value?.startRegionCode||''],()=>{
 ++locationSequence;worldLocation.value=null;selectedPlace.value='';locationError.value='';locationBusy.value=false
 if(props.account&&characterComplete.value)void loadWorldLocation()
})
async function loadWorldLocation(){
 if(!props.account||!characterComplete.value||locationBusy.value||disposed)return
 const account=props.account,regionCode=character.value.startRegionCode,sequence=++locationSequence
 try{
  const data=await props.api('/api/game-location')
  if(disposed||sequence!==locationSequence||account!==props.account||regionCode!==character.value?.startRegionCode)return
  if(data.location?.regionCode!==regionCode||!localWorldPlace(data.location.placeId))throw Error('invalid')
  worldLocation.value=data.location;locationError.value='';await nextTick();await restoreGameView(data.location);void loadBankAccount();if(gameTab.value==='facility'&&arrivedFacility.value?.id==='bank'&&bankService.value==='missions'&&(desktopLayout.value||!bankFacilityWork.value.length))void loadBankMissions();if(adminSceneActive.value&&adminArea.value==='staff'&&(desktopLayout.value||!adminFacilityWork.value.length))void loadAdminMissions();if(propertySceneActive.value&&propertyService.value==='staff'&&(desktopLayout.value||!propertyFacilityWork.value.length))void loadPropertyMissions()
 }catch{if(!disposed&&sequence===locationSequence&&account===props.account)locationError.value='위치 정보를 확인하지 못했습니다.'}
}
async function visitRegionFacility(id){
 if(isActivityLocked(id))return
 const entryId=id
 if(id==='transport')id='bank' // Template only: use the existing bank content and state.
 if(!isRegionPage.value||!props.account||!characterComplete.value||locationBusy.value||!localWorldPlace(id))return
 if(inlineRegionPanel.value&&gameTab.value==='facility'&&panelTab.value===id){closeGamePanel();return}
 if(desktopRegionNavigationBusy.value)return
 if(desktopLayout.value&&gameTab.value==='facility'){
  if(panelTab.value===id)return
  await closeWorldPanel();if(gameTab.value!=='world')return
 }
 if(gameTab.value!=='world')closeGamePanel()
 worldMenuOpen.value=false;facilityMenuOpen.value=false;selectedPlace.value='';locationError.value='';if(inlineRegionPanel.value)regionGroup.value=regionGroups.value.find(group=>group.place===entryId)?.id||'';else regionGroup.value=''
 const account=props.account,regionCode=character.value.startRegionCode,sequence=++locationSequence
 locationBusy.value=true
 try{
  const data=await props.api('/api/game-location',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({targetId:id,action:'visit'})})
  if(disposed||sequence!==locationSequence||account!==props.account||regionCode!==character.value?.startRegionCode||!isRegionPage.value)return
  if(data.location?.regionCode!==regionCode||data.location?.placeId!==id||data.location.movement)throw Error('invalid')
  worldLocation.value=data.location
  bankStaff.value=id==='bank'&&validBankStaff(data.npc,regionCode)?data.npc:null
  if(id==='property'){propertyReception.value=null;propertyRoster.value=[];propertyReceptionError.value='';applyPropertyRoster(data,regionCode)}
  await nextTick()
  if(!disposed&&sequence===locationSequence&&arrivedFacility.value?.id===id){await toggleFacilityMenu();if(gameTab.value==='facility'&&entryId==='transport'){desktopSection.value='transport';transportField.value=''}}
 }catch{if(!disposed&&sequence===locationSequence&&account===props.account)locationError.value='시설 정보를 확인하지 못했습니다. 다시 시도해 주세요.'}
 finally{if(!disposed&&sequence===locationSequence&&account===props.account){locationBusy.value=false;void loadWorldLocation()}}
}

function captureGameView(){
 return {account:props.account,accountRequired:!!props.account,regionCode:character.value?.startRegionCode||'',worldPage:worldPage.value,gameTab:gameTab.value,panelTab:panelTab.value,desktopSection:desktopSection.value,transportField:transportField.value,regionGroup:regionGroup.value,adminIntro:adminIntroOpen.value,adminSeasonId:adminSeason.id,adminArea:adminArea.value,adminCounterNpcId:adminCounterNpcId.value,adminRenameOpen:adminRenameOpen.value,adminSelectedNpcId:adminSelectedNpcId.value,propertyService:propertyService.value,propertyConsultRoleId:propertyConsultRoleId.value,propertyWorkRoleId:propertyWorkRoleId.value,bankService:bankService.value,bankStaff:bankStaff.value?{...bankStaff.value}:null,bankWorkSelected:bankWorkSelected.value,storyEntryExpanded:storyEntryExpanded.value,storyZeroExpanded:storyZeroExpanded.value,storyZeroMissionExpanded:storyZeroMissionExpanded.value,characterDraft:characterComplete.value?null:{name:characterName.value,gender:characterGender.value},npcGeneratorView:npcGenerator.value?.captureView?.()??npcGeneratorView.value,regionScrollTop:gameRoot.value?.querySelector('.region-activity-menu')?.scrollTop||0}
}
defineExpose({captureGameView})
function saveGameView(){if(!gameViewRestoring.value){try{sessionStorage.setItem('myon-game-view-v1',JSON.stringify(captureGameView()))}catch{}}}
async function restoreGameView(location){
 const view=pendingGameView
 if(!view)return
 if(view.accountRequired&&!props.account)return
 pendingGameView=null
 try{
  if(view.account&&view.account!==props.account)return
  if(view.regionCode&&view.regionCode!==character.value?.startRegionCode)return
  worldPage.value='region'
  if(view.gameTab!=='world'&&((!characterComplete.value&&!['story','npc'].includes(view.gameTab))||isActivityLocked(view.panelTab))){regionGroup.value='';selectGameTab('story');return}
  if(view.worldPage==='world'&&view.gameTab==='world'){regionGroup.value='';selectGameTab('story');return}
  storyEntryExpanded.value=view.storyEntryExpanded
  storyZeroExpanded.value=view.storyZeroExpanded
  storyZeroMissionExpanded.value=view.storyZeroMissionExpanded
  if(!characterComplete.value&&view.characterDraft){characterName.value=view.characterDraft.name;characterGender.value=view.characterDraft.gender}
  npcGeneratorView.value=view.npcGeneratorView
  await nextTick()
  if(view.gameTab==='facility'&&isActivityLocked(view.panelTab)){
   // A previously opened facility must not bypass a newly locked menu.
   regionGroup.value='';selectGameTab('story');return
  }
  if(view.gameTab==='facility'){
   // A UI handover must not enter, leave, pause or randomly redraw a facility.
   // Only resume the saved screen if the server still confirms that location.
   if(location?.movement||location?.placeId!==view.panelTab||arrivedFacility.value?.id!==view.panelTab)return
   if(view.panelTab==='bank'){
    bankService.value=view.bankService
    transportField.value=view.desktopSection==='transport'&&transportFields.value.some(field=>field.id===view.transportField)?view.transportField:''
    if(view.desktopSection==='transport'&&!transportField.value)bankService.value=''
    if(validBankStaff(view.bankStaff,location.regionCode))bankStaff.value=view.bankStaff
    else if(view.bankName&&view.bankImage){
     const art=BANK_STAFF_VARIANTS.find(x=>x.desktop===view.bankImage||x.mobile===view.bankImage||(x.imageKey==='bank-female-pony'&&['bank-female-pony-hd.png','bank-female-pony.webp'].includes(view.bankImage)))
     if(art){const candidate={npcId:'npc:'+location.regionCode+':bank:'+art.slot,regionCode:location.regionCode,facilityId:'bank',slot:art.slot,name:view.bankName,gender:art.gender,imageKey:art.imageKey};if(validBankStaff(candidate,location.regionCode))bankStaff.value=candidate}
    }
    bankWorkSelected.value=view.bankWorkSelected||''
   }
   if(view.panelTab==='property'&&!propertyReception.value){await loadPropertyReception();if(disposed||arrivedFacility.value?.id!=='property')return}
   if(view.panelTab==='administration'&&(!view.adminSeasonId||view.adminSeasonId===adminSeason.id))restoredAdminIntro=view.adminIntro
   facilityMenuOpen.value=true;worldMenuOpen.value=false
  }
  panelTab.value=view.panelTab;desktopSection.value=view.desktopSection;gameTab.value=view.gameTab;regionGroup.value=view.regionGroup
  await nextTick()
  // Do not release a staged build until the open panel is inside this instance.
  if(['story','npc'].includes(view.gameTab)&&!gameRoot.value?.querySelector('#region-inline-'+view.gameTab)?.contains(scrollArea.value)){gameViewRestoreFailed.value=true;return}
  npcGenerator.value?.restoreView?.(view.npcGeneratorView)
  const activityMenu=gameRoot.value?.querySelector('.region-activity-menu');if(activityMenu)activityMenu.scrollTop=view.regionScrollTop
  if(view.panelTab==='administration'&&view.gameTab==='facility'){adminCounterNpcId.value=view.adminCounterNpcId||'';adminSelectedNpcId.value=view.adminSelectedNpcId||'';adminArea.value=view.adminArea;await nextTick();if(view.adminArea==='civil'&&view.adminRenameOpen){pendingAdminRenameRestore=true;if(adminCounterPerson.value?.variant.slot===1){pendingAdminRenameRestore=false;openAdminRename()}}if(view.adminArea==='staff'&&(desktopLayout.value||!adminFacilityWork.value.length))await loadAdminMissions()}
  if(view.panelTab==='property'&&view.gameTab==='facility'){propertyService.value=view.propertyService||'';propertyConsultRoleId.value=view.propertyConsultRoleId==='housing'?'housing':'';propertyWorkRoleId.value=view.propertyWorkRoleId||'';if(propertyService.value==='staff'&&(desktopLayout.value||!propertyFacilityWork.value.length))await loadPropertyMissions()}
  if(view.panelTab==='bank'&&view.gameTab==='facility'&&view.bankService==='missions'&&(desktopLayout.value||!bankFacilityWork.value.length))await loadBankMissions()
 }finally{gameViewRestoring.value=false}
}
watch(characterReady,ready=>{if(ready&&pendingGameView&&(pendingGameView.gameTab!=='facility'||!characterComplete.value))void restoreGameView(null)})
const residenceTypeLabels={studio:'원룸',officetel:'오피스텔',apartment:'아파트',house:'단독주택'}
const residenceName=computed(()=>{const home=character.value?.residence,label=residenceTypeLabels[home?.type]||'주거 공간';return home?.tenure==='rented'?label+' '+home.number+'호':label})
watch(()=>character.value?.startRegionCode||'',()=>{requireBoardSnapshot();offers.value=[];refreshAt.value=0;void loadBoard(true)})
let characterSequence=0,homeRetryTimer,homeRetryAttempted=false
async function loadCharacter(openIfMissing=false){
 const account=props.account
 if(!account||disposed)return
 const sequence=++characterSequence
 characterReady.value=false;characterError.value=''
 try{
  let data=await props.api('/api/game-character')
  if(disposed||props.account!==account||sequence!==characterSequence)return
  // Older/partially deployed account responses may not yet include a home.
  // Reissue the existing immutable registration once; the server is idempotent.
  if(data.character?.startRegionCode&&!data.character.residence){
   const {name,gender,startRegionCode}=data.character
   try{const recovered=await props.api('/api/game-character',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,gender,startRegionCode})});if(recovered.character)data=recovered}catch{}
   if(disposed||props.account!==account||sequence!==characterSequence)return
  }
  character.value=data.character||null;storyZeroCompleted.value=data.storyZeroCompleted===true;storyZeroMissionCompleted.value=data.storyZeroMissionCompleted===true;characterReady.value=true
  if(characterComplete.value&&!character.value.residence){
   characterError.value='원룸 배정 정보를 아직 확인하지 못했습니다.'
   clearTimeout(homeRetryTimer)
   if(!homeRetryAttempted){homeRetryAttempted=true;homeRetryTimer=setTimeout(()=>{if(!disposed&&props.account===account&&gameTab.value==='character'&&!character.value?.residence)void loadCharacter()},12000)}
  }else clearTimeout(homeRetryTimer)
  if(character.value&&!characterComplete.value){characterName.value=character.value.name;characterGender.value=character.value.gender}
  if(openIfMissing&&!characterComplete.value)selectGameTab('story')
 }catch{if(!disposed&&props.account===account&&sequence===characterSequence)characterError.value='캐릭터 정보를 불러오지 못했습니다. 다시 시도해 주세요.'}
}
async function registerCharacter(){
 if(!props.account||!storyNpc.value||!characterReady.value||characterComplete.value||characterBusy.value||!characterName.value.trim()||!characterGender.value)return
 const account=props.account
 characterBusy.value=true;characterError.value=''
 try{
  const data=await props.api('/api/game-character',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:characterName.value,gender:characterGender.value,startRegionCode:WORLD_ID})})
  if(!disposed&&props.account===account){character.value=data.character;storyZeroCompleted.value=data.storyZeroCompleted===true;storyZeroMissionCompleted.value=data.storyZeroMissionCompleted===true;characterReady.value=true;characterName.value='';characterGender.value='';characterRegion.value=WORLD_ID;storyEntryExpanded.value=false;storyZeroExpanded.value=true}
 }catch(e){if(!disposed&&props.account===account){await loadCharacter();if(!characterComplete.value)characterError.value=e.status===400?'이름과 성별을 확인해 주세요.':'캐릭터 등록을 확인하지 못했습니다. 다시 시도해 주세요.'}}
 finally{if(!disposed&&props.account===account)characterBusy.value=false}
}
function requireCharacter(){
 if(characterReady.value&&characterComplete.value)return true
 afterLogin=null;selectGameTab('character')
 if(!characterReady.value&&!characterBusy.value)void loadCharacter()
 return false
}
function loginOnly(){afterLogin=null;props.login()}
async function startUpgrade(){
 if(!props.account){loginOnly();return}
 if(!requireCharacter())return
 if(disposed||upgradeBusy.value||activeUpgrade.value||!nextUpgrade.value||!props.clockReady||error.value)return
 const account=props.account,targetLimit=nextUpgrade.value.targetLimit
 upgradeBusy.value=true;upgradeError.value=''
 try{
  const data=await props.api('/api/game-upgrades/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({targetLimit})})
  if(data.upgrade?.targetLimit!==targetLimit)throw Error('invalid upgrade')
  if(!disposed&&props.account===account)await syncProgress(true)
 }catch(e){if(!disposed&&props.account===account){if(e.code==='CHARACTER_REQUIRED'){await loadCharacter(true);return}upgradeError.value=e.status===409?'이미 시작한 업그레이드를 확인해 주세요.':'업그레이드 상태를 확인하지 못했습니다.';await syncProgress(true)}}
 finally{if(!disposed)upgradeBusy.value=false}
}
async function startDeviceUpgrade(){
 if(!props.account){loginOnly();return}
 if(!requireCharacter()||disposed||deviceUpgradeBusy.value||activeDeviceUpgrade.value||!nextDeviceUpgrade.value||!props.clockReady||error.value)return
 const account=props.account,targetLimit=nextDeviceUpgrade.value.targetLimit
 deviceUpgradeBusy.value=true;deviceUpgradeError.value=''
 try{
  const data=await props.api('/api/game-device-upgrades/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({targetLimit})})
  if(data.upgrade?.targetLimit!==targetLimit)throw Error('invalid upgrade')
  if(!disposed&&props.account===account)await syncProgress(true)
 }catch(e){if(!disposed&&props.account===account){if(e.code==='CHARACTER_REQUIRED'){await loadCharacter(true);return}deviceUpgradeError.value=e.status===409?'이미 시작한 업그레이드를 확인해 주세요.':'기기 한도 업그레이드 상태를 확인하지 못했습니다.';await syncProgress(true)}}
 finally{if(!disposed)deviceUpgradeBusy.value=false}
}
async function accept(missionId){
 if(gameTab.value==='missions'&&!bankAccount.value)return
 if(disposed||busy.value||acceptBusy.value||!state.value||!props.clockReady)return
 if(boardSnapshotPending.value&&!bankOffers.value.some(m=>m.id===missionId)&&!adminWorkOffers.value.some(m=>m.id===missionId)&&!propertyWorkOffers.value.some(m=>m.id===missionId))return
 if(!props.account){afterLogin=missionId;props.login();return}
 if(!requireCharacter())return
 const bankMission=bankOffers.value.find(m=>m.id===missionId)
 const adminMission=adminWorkOffers.value.find(m=>m.id===missionId)
 const propertyMission=propertyWorkOffers.value.find(m=>m.id===missionId)
 const mission=bankMission||adminMission||propertyMission||offers.value.find(m=>m.id===missionId)
 if(bankMission&&bankFacilityWork.value.length||adminMission&&adminFacilityWork.value.length||propertyMission&&propertyFacilityWork.value.length)return
 if(adminMission&&(arrivedFacility.value?.id!=='administration'||adminArea.value!=='staff'||adminPresenceBusy.value))return
 if(bankMission&&(arrivedFacility.value?.id!=='bank'||bankPresenceBusy.value))return
 if(propertyMission&&(arrivedFacility.value?.id!=='property'||propertyService.value!=='staff'||propertyPresenceBusy.value))return
 if(mission?.regionCode!==character.value.startRegionCode){void loadBoard(true);return}
 if((!bankMission&&!adminMission&&!propertyMission&&occupiedMissionSlots.value>=missionLimit.value)||error.value||goalStatus(mission?.fieldId))return
 if((bankMission||adminMission||propertyMission)&&deviceLimitReached.value){acceptError.value=deviceLimitMessage();return}
 const account=props.account
 acceptBusy.value=true;acceptError.value='';pendingId.value=missionId
 try{
  const requestId=crypto.randomUUID()
  const data=await props.api('/api/game-missions/accept',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({missionId,requestId})})
  if(data.mission?.id!==missionId||data.mission?.requestId!==requestId)throw Error('invalid receipt')
  if(props.account!==account||disposed)return
  if(bankMission&&gameTab.value==='facility'&&panelTab.value==='bank'&&bankService.value==='missions'){bankWorkReceipt.value=data.mission;bankWorkSelected.value=''}
  if(propertyMission&&propertySceneActive.value&&propertyService.value==='staff'){propertyWorkReceipt.value=data.mission;propertyWorkRoleId.value=''}
  await syncProgress(true)
  await loadBoard(true);if(bankMission)await loadBankMissions();if(adminMission)await loadAdminMissions();if(propertyMission)await loadPropertyMissions()
 }catch(e){
  if(disposed||props.account!==account)return
  if(e.code==='CHARACTER_REQUIRED'){await loadCharacter(true);return}
  if(e.status===409){
   acceptError.value=e.code==='FIELD_STAGE_UNAVAILABLE'?'다음 단계 미개발':e.code==='FIELD_GOAL_RESERVED'?'해당 분야 100건 완료 대기 중':e.code==='ACTIVE_MISSION'?'동시 임무 수락 한도에 도달했습니다.':e.code==='DEVICE_LIMIT'?deviceLimitMessage():e.code==='BANK_WORKSPACE_REQUIRED'?'은행 직원 업무 공간에 다시 들어가 주세요.':e.code==='BANK_WORK_ACTIVE'?'진행 중인 은행 업무를 먼저 완료하거나 중단해 주세요.':e.code==='ADMIN_WORKSPACE_REQUIRED'?'행정센터 직원 업무 공간에 다시 들어가 주세요.':e.code==='ADMIN_WORK_ACTIVE'?'진행 중인 행정 업무를 먼저 완료하거나 중단해 주세요.':e.code==='PROPERTY_WORKSPACE_REQUIRED'?'부동산 직원 업무 공간에 다시 들어가 주세요.':e.code==='PROPERTY_WORK_ACTIVE'?'진행 중인 부동산 업무를 먼저 완료하거나 중단해 주세요.':'NPC가 해당 임무를 이미 수령했습니다. 다른 임무를 선택해 주세요.'
   await syncProgress(true);await loadBoard(true);if(bankMission)await loadBankMissions();if(adminMission)await loadAdminMissions();if(propertyMission)await loadPropertyMissions()
  }else if(e.status===400)acceptError.value='임무 요청을 확인하지 못했습니다. 다른 임무를 선택해 주세요.'
  else if(e.status===401)acceptError.value='로그인이 만료되었습니다. 다시 로그인해 주세요.'
  else{acceptError.value='수락 결과를 다시 확인하고 있어요.';await syncProgress(true)}
 }
 finally{if(!disposed){pendingId.value='';acceptBusy.value=false}}
}
function onVisible(){
 if(document.hidden){requireBoardSnapshot();return}
 if(props.account&&characterReady.value&&characterComplete.value&&!character.value?.residence&&!characterBusy.value)void loadCharacter()
 if(!boardSnapshotPending.value&&!isLiveBoardRefresh(boardLastSuccessAt,Date.now()))requireBoardSnapshot()
 void update();void loadBoard(true);void loadWorldLocation()
}
function onPageShow(event){if(event.persisted){requireBoardSnapshot();onVisible()}}
onMounted(async()=>{window.addEventListener('pagehide',saveGameView);if(pendingGameView&&!pendingGameView.accountRequired&&!props.account)void restoreGameView(null);gameViewport=bindGameViewport(gameRoot.value?.closest('.myon-game-screen'));if(props.account){void loadCharacter(true);void loadBankAccount();void loadStoryNpc()}await update();if(disposed)return;void loadBoard(true);document.addEventListener('visibilitychange',onVisible);window.addEventListener('focus',onVisible);window.addEventListener('pageshow',onPageShow);timer=setInterval(()=>{if(!document.hidden&&props.account){void syncProgress();void loadWorldLocation()}},15000)})
onUnmounted(()=>{window.removeEventListener('pagehide',saveGameView);stopMovementAnimation();gameViewport?.dispose();disposed=true;clearTimeout(homeRetryTimer);clearInterval(timer);clearPickups();document.removeEventListener('visibilitychange',onVisible);window.removeEventListener('focus',onVisible);window.removeEventListener('pageshow',onPageShow)})
watch(()=>props.account,async account=>{
 clearTimeout(homeRetryTimer);homeRetryAttempted=false;++characterSequence;character.value=null;storyZeroCompleted.value=false;storyZeroMissionCompleted.value=false;characterReady.value=false;characterBusy.value=false;characterError.value='';characterName.value='';characterGender.value='';characterRegion.value=WORLD_ID
 ++progressSequence;migratedAccount='';accountState.value=null;loadedAccount.value='';syncing.value=false;progressFetchedAt=0;error.value='';acceptError.value='';upgradeError.value='';deviceUpgradeError.value=''
 if(!account){afterLogin=null;void update();return}
 await Promise.all([syncProgress(true),loadCharacter(true)])
 if(account!==props.account||disposed)return
 if(afterLogin){afterLogin=null;selectGameTab(characterComplete.value?'missions':'character')}
})
watch([()=>props.nowMs,()=>props.clockReady],()=>{
 if(!props.clockReady||document.hidden)return
 if((activeMissions.value.some(m=>props.nowMs>=m.endsAtMs)||activeUpgrade.value&&props.nowMs>=activeUpgrade.value.endsAtMs||activeDeviceUpgrade.value&&props.nowMs>=activeDeviceUpgrade.value.endsAtMs)&&!busy.value&&!syncing.value&&!acceptBusy.value&&!upgradeBusy.value&&!deviceUpgradeBusy.value&&!error.value)void update()
 if(refreshAt.value&&props.nowMs>=refreshAt.value)void loadBoard()
})
</script>

<template>
 <section ref="gameRoot" :data-game-view-instance="gameViewInstance" class="basic-game" :class="{'game-entry-pending':!characterComplete&&!isActivityLocked('character'),'bank-scene-active':bankSceneActive||propertySceneActive,'admin-scene-active':adminSceneActive,'desktop-region-active':desktopLayout&&isRegionPage,'desktop-facility-menu-active':desktopFacilitySidebarActive,'desktop-staff-idle':desktopStaffIdle,'desktop-staff-consulting':desktopStaffConsulting,'desktop-staff-active':desktopStaffActive}" aria-label="게임" data-pickup-display="card" :data-game-ready="String(!gameViewRestoring&&!adminSeasonLoading&&!adminStaffLoading&&!propertyReceptionLoading&&(!bankSceneActive||bankReady)&&!!state&&!!offers.length&&!error&&!boardError&&!boardSnapshotPending&&!gameViewRestoreFailed)" :data-game-busy="String(acceptBusy||upgradeBusy||deviceUpgradeBusy||characterBusy||busy||loginBusy||locationBusy||bankPresenceBusy||propertyPresenceBusy||adminSeasonSaving||adminPresenceBusy||adminRenameBusy||storyNpcBusy||storyZeroBusy)">
  <nav v-if="desktopLayout" class="desktop-game-sidebar" aria-label="PC 게임 메뉴">
   <button type="button" data-panel="character" :aria-pressed="gameTab!=='world'&&desktopSection==='character'" @click="toggleDesktopPanel('character')">캐릭터</button>
   <button type="button" data-panel="missions" :aria-pressed="gameTab!=='world'&&desktopSection==='missions'" @click="toggleDesktopPanel('missions')">임무판</button>
   <div class="desktop-status-menu" aria-label="개인 현황 메뉴">
    <button type="button" data-panel="upgrades" :aria-pressed="gameTab!=='world'&&desktopSection==='upgrades'" @click="toggleDesktopPanel('upgrades')">개인 업그레이드</button>
    <button type="button" data-panel="active" :aria-pressed="gameTab!=='world'&&desktopSection==='active'" @click="toggleDesktopPanel('active')">진행 중인 임무 <span v-if="activeWork.length" class="desktop-status-count">{{activeWork.length}}</span></button>
    <button type="button" data-panel="notifications" :aria-pressed="gameTab!=='world'&&desktopSection==='notifications'" @click="toggleDesktopPanel('notifications')">알림판</button>
    <button type="button" data-panel="operations" :aria-pressed="gameTab!=='world'&&desktopSection==='operations'" @click="toggleDesktopPanel('operations')">운영 현황</button>
   </div>
  </nav>
  <aside v-show="desktopLayout&&isRegionPage" class="desktop-region-sidebar" aria-label="지역 활동">
   <div class="desktop-region-heading">
    <button v-if="desktopFacilitySidebarActive" ref="desktopFacilityBack" type="button" class="world-region-back" :disabled="desktopRegionNavigationBusy" @click="closeWorldPanel">← 지역 활동</button>
    <h2>{{desktopFacilitySidebarActive?desktopFacilityName:'지역 활동'}}</h2>
   </div>
   
   <div v-show="!desktopFacilitySidebarActive" ref="desktopRegionMenuTarget" class="desktop-region-menu"></div>
   <div v-show="desktopFacilitySidebarActive" ref="desktopFacilityMenuTarget" class="desktop-facility-menu"></div>
   <div v-if="desktopStaffMenu" class="desktop-staff-work-list" aria-label="직원 업무 목록">
    <p v-if="desktopStaffIdle&&!desktopStaffMenu.offers.length" class="game-empty" role="status">{{desktopStaffMenu.loading?'업무 확인 중…':'현재 수락 가능한 업무가 없습니다.'}}</p>
    <button v-for="mission in desktopStaffMenu.offers" :key="mission.npc?.npcId||mission.id" type="button" class="desktop-staff-work-card" :aria-pressed="desktopStaffMenu.selectedId===mission.id" :disabled="desktopStaffMenu.locked||!mission.npc||acceptBusy||desktopStaffMenu.waitingForStaff" @click="desktopStaffMenu.select(mission)">
     <strong>{{mission.title}}</strong>
     <small>{{duration(mission.durationMs)}} · {{number.format(mission.rewardAmount)}} M</small>
     <small v-if="mission.npc">담당: {{mission.npc.name}}</small>
    </button>
   </div>
   <div v-if="desktopFacilitySidebarActive&&adminSceneActive&&adminArea==='civil'&&!adminIntroOpen&&!adminSeasonLoading" class="desktop-staff-work-list" aria-label="민원 업무 선택">
    <button v-for="person in adminStaffDisplay" :key="person.npc.npcId" type="button" class="desktop-staff-work-card" :aria-pressed="adminCounterNpcId===person.npc.npcId" :disabled="adminRenameBusy||adminStaffLoading" @click="selectAdminCounter(person)">
     <strong>{{person.variant.role}}</strong>
     <small>담당: {{person.npc.name}}</small>
    </button>
   </div>
   <p v-if="locationError" class="game-notice" role="alert">{{locationError}} <button type="button" :disabled="locationBusy" @click="loadWorldLocation">다시 확인</button></p>
  </aside>
  <div class="game-view" :class="{'desktop-panel-open':gameTab!=='world'}">
   <section class="world-view" aria-label="게임 메뉴"  :inert="bankSceneActive||adminSceneActive||propertySceneActive||(!desktopLayout&&!inlineRegionPanel&&gameTab!=='world')">
    <div v-if="isRegionPage" class="world-heading"><h2>활동 메뉴</h2></div>
     <Teleport defer :to="desktopRegionMenuTarget||'body'" :disabled="!desktopLayout||!isRegionPage||!desktopRegionMenuTarget">
    <div v-if="isRegionPage" class="region-activity-menu" :class="{'region-mobile-scroll':!desktopLayout}" aria-label="지역 활동 메뉴">
     <template v-for="group in regionGroups" :key="group.id">
     <section v-if="group.place==='story'" class="region-menu-group story-menu-group">
      <div class="region-submenu region-facility-direct">
       <button type="button" class="region-personal-button" data-panel="story" :disabled="locationBusy" :aria-expanded="gameTab==='story'" @click="toggleStory">스토리<span class="dev-tag region-facility-tag" aria-label="최신 리온 단계">{{latestStoryStageLabel}}</span></button>
       <div id="region-inline-story" v-show="gameTab==='story'" class="region-inline-anchor"></div>
      </div>
     </section>
     <section v-else-if="group.place==='npc'" class="region-menu-group npc-menu-group">
      <div class="region-submenu region-facility-direct">
       <button type="button" class="region-personal-button" data-panel="npc" :disabled="locationBusy" :aria-expanded="gameTab==='npc'" @click="toggleRegionPersonal('npc')">NPC 이름 생성기</button>
       <div id="region-inline-npc" v-show="gameTab==='npc'" class="region-inline-anchor"></div>
      </div>
     </section>
     <section v-else-if="group.place==='character'" class="region-menu-group character-menu-group">
      <div class="region-submenu region-facility-direct">
       <button type="button" class="region-personal-button" data-panel="character" :disabled="isActivityLocked('character')||locationBusy" :aria-expanded="gameTab==='character'" @click="toggleRegionPersonal('character')">캐릭터<span v-if="isActivityLocked('character')" class="dev-tag region-facility-tag">잠김</span></button>
       <div id="region-inline-character" v-show="gameTab==='character'" class="region-inline-anchor"></div>
      </div>
     </section>
     <section v-else-if="group.place==='missions'" class="region-menu-group mission-menu-group">
      <div class="region-submenu region-facility-direct">
       <button type="button" class="region-personal-button" data-panel="missions" :disabled="isActivityLocked('missions')||locationBusy" :aria-expanded="gameTab==='missions'" @click="toggleRegionPersonal('missions')">임무판<span v-if="isActivityLocked('missions')" class="dev-tag region-facility-tag">잠김</span></button>
       <div id="region-inline-missions" v-show="gameTab==='missions'" class="region-inline-anchor"></div>
      </div>
     </section>
     <section v-else class="region-menu-group">
      <div class="region-submenu region-facility-direct">
       <button type="button" class="region-facility-button" :data-place="group.place" :disabled="isActivityLocked(group.place)||locationBusy||desktopRegionNavigationBusy" @click="visitRegionFacility(group.place)" :aria-expanded="gameTab==='facility'&&(desktopSection===group.place||(desktopSection!=='transport'&&panelTab===group.place))">{{regionFacilityName(group.place)}}<span v-if="isActivityLocked(group.place)" class="dev-tag region-facility-tag">잠김</span><span v-else-if="group.place==='property'" class="dev-tag region-facility-tag">베타 서비스</span><span v-else-if="group.place==='transport'" class="dev-tag region-facility-tag">개발 중</span></button>
       <div :id="'region-inline-'+group.place" v-show="gameTab==='facility'&&panelTab===group.place" class="region-inline-anchor"></div>
      </div>
     </section>
     </template>
     <p v-if="locationBusy" class="game-notice" role="status">시설 확인 중…</p>
    </div>
    </Teleport>
    <div v-if="locationError" class="world-location-error" role="alert">{{locationError}} <button type="button" :disabled="locationBusy" @click="loadWorldLocation">다시 확인</button></div>
    </section>
   <Teleport defer :to="regionPanelTarget" :disabled="!inlineActivityPanel">
   <Transition :name="inlineRegionPanel?'region-inline':'game-panel'">
   <div v-show="gameTab!=='world'" ref="scrollArea" class="game-scroll character-popup" :class="{'region-inline-panel':inlineActivityPanel,'bank-scene-panel':bankSceneActive||propertySceneActive||adminWorkSceneActive||adminLobbySceneActive,'admin-scene-panel':adminSceneActive&&!adminWorkSceneActive&&!adminLobbySceneActive}" :role="inlineActivityPanel||bankSceneActive||adminSceneActive||propertySceneActive?'region':'dialog'" :data-desktop-section="desktopSection" :aria-label="desktopLayout?desktopSectionLabels[desktopSection]:(desktopSectionLabels[panelTab]||'게임 정보')" :inert="gameTab==='world'" @keydown.esc="closeWorldPanel">
   <div v-if="!bankSceneActive&&!adminSceneActive&&!propertySceneActive" class="character-popup-toolbar"><button v-if="characterComplete" ref="popupClose" type="button" aria-label="팝업 닫기" @click="closeWorldPanel">×</button></div>
   <div v-else-if="bankSceneActive||propertySceneActive||adminWorkSceneActive||adminLobbySceneActive" class="bank-scene-toolbar"><button ref="popupClose" type="button" aria-label="지역 활동으로 돌아가기" @click="closeWorldPanel" :disabled="bankPresenceBusy||propertyPresenceBusy||adminPresenceBusy">← 지역 활동</button><span>{{adminWorkSceneActive?'직원 업무 공간':adminLobbySceneActive?'행정센터':propertySceneActive?(propertyService==='staff'?'직원 업무 공간':propertyService==='consult'?(selectedPropertyConsult?selectedPropertyConsult.name+' 상담':'매물 상담'):'부동산'):bankService==='missions'?'직원 업무 공간':'은행 창구'}}</span></div>
   <div v-else class="admin-scene-toolbar" :class="{'admin-overlay-toolbar':!adminIntroOpen&&!adminSeasonLoading}"><button ref="popupClose" type="button" aria-label="지역 활동으로 돌아가기" @click="closeWorldPanel">← 지역 활동</button><span>행정센터</span></div>
   <section v-if="panelTab==='bank'&&arrivedFacility?.id==='bank'" id="facility-action-menu" class="game-section bank-scene-body" aria-label="은행 업무">
    <div class="bank-encounter" :class="{'bank-work-list':bankService==='missions'&&!bankDutySpeaker}" :style="{'--bank-scene-image':'url('+bankSceneUrl+')'}">
     <div class="desktop-staff-scene"><div class="desktop-staff-scene-frame">
     <img class="bank-encounter-art" :src="bankSceneUrl" alt="은행 창구에서 맞이하는 직원" loading="lazy" width="1536" height="1024" />
      <img v-if="bankStaffLayerUrl" class="desktop-staff-character-layer" :src="bankStaffLayerUrl" :alt="bankDutySpeaker?.name||'은행 직원'" width="1536" height="1024" />

      </div>
     </div>
     <div class="bank-encounter-dialog">
      <div v-if="bankService==='missions'&&bankDutySpeaker" class="bank-work-conversation">
       <div class="bank-work-speaker"><img v-if="bankDutyProfile" :src="bankDutyProfile" class="bank-duty-avatar" alt="" /><strong class="bank-speaker">{{bankDutySpeaker?.name||'은행 업무 안내'}}</strong></div>
       <button type="button" class="bank-dialogue-copy" :aria-label="bankDialogue" @click="finishBankDialogue"><span aria-hidden="true">{{bankDialogueVisible}}</span></button>
      </div>
      <template v-else-if="bankService!=='missions'"><strong class="bank-speaker">{{bankStaff?.name||'은행 직원'}}</strong>
       <button type="button" class="bank-dialogue-copy" :aria-label="bankDialogue" @click="finishBankDialogue"><span aria-hidden="true">{{bankDialogueVisible}}</span></button></template>
      <Teleport defer :to="desktopFacilityMenuTarget||'body'" :disabled="!desktopFacilitySidebarActive||!desktopFacilityMenuTarget">
      <div v-if="desktopSection==='transport'&&!transportField" class="bank-service-choices" aria-label="교통 분야 선택"><button v-for="field in transportFields" :key="field.id" type="button" @click="chooseTransportField(field.id)">{{field.name}}</button></div>
      <template v-else>
      <div v-if="desktopSection==='transport'" class="bank-service-choices"><button type="button" :disabled="bankPresenceBusy" @click="returnTransportFields">← 교통 분야</button></div>
      <template v-if="bankReady&&!bankAccount">
       <button type="button" class="mission-login" :disabled="bankBusy" @click="openBankAccount">{{bankBusy?'신설 중…':'계좌 신설'}}</button>
      </template>
      <template v-else-if="bankAccount">
       <div v-if="bankService==='missions'" class="bank-service-choices"><button type="button" @click="toggleBankService('missions')" :disabled="bankPresenceBusy">← 창구로 돌아가기</button></div>
       <div v-else class="bank-service-choices">
        <button type="button" :aria-expanded="bankService==='account'" @click="toggleBankService('account')">계좌 확인</button>
        <button type="button" :aria-expanded="bankService==='missions'" @click="toggleBankService('missions')" :disabled="bankPresenceBusy">직원 업무 공간</button>
       </div>
      </template>
      </template>
      </Teleport>
      <p v-if="bankPresenceError" class="game-notice" role="alert">{{bankPresenceError}}</p>
      <p v-if="bankError" class="game-notice" role="alert">{{bankError}} <button type="button" :disabled="bankBusy" @click="loadBankAccount">다시 확인</button></p>
     <div v-if="bankAccount&&bankService" class="bank-service-detail">
    <div v-if="bankAccount&&bankService==='account'" class="bank-account-card">
     <strong>개인 계좌</strong>
     <div class="bank-balance"><span>잔액</span><strong>{{number.format(bankAccount.balanceM)}} M</strong></div>
    </div>
    <template v-if="bankAccount&&bankService==='missions'">
    <section v-if="bankFacilityWork.length" class="bank-active-work" aria-label="진행 중인 은행 업무">
     <h3 class="bank-work-heading">진행 중인 은행 업무</h3>
     <article v-for="work in bankFacilityWork" :key="work.id" class="active-mission">
      <div class="mission-line"><strong>{{work.title}}</strong><span class="mission-running">{{work.pausedAtMs!=null?'일시 중단':'진행 중'}}</span></div>
      <small v-if="work.npcName" class="mission-info">담당: {{work.npcName}}</small>
      <progress :value="progress(work).percent" max="100" aria-label="은행 업무 진행률"></progress>
      <div class="mission-line mission-info"><span>{{duration(progress(work).remainingMs)}} 남음</span><span>{{progress(work).percent}}%</span></div>
     </article>
    </section>
    <template v-if="!bankFacilityWork.length">
    <h3 v-if="!desktopFacilitySidebarActive&&!selectedBankMission&&!bankWorkReceipt" class="bank-work-heading">은행 임무</h3>
    <small v-if="!desktopFacilitySidebarActive&&!selectedBankMission&&!bankWorkReceipt" class="mission-info">계좌 개설 후 완료한 임무 보상이 자동 입금됩니다.</small>
    <p v-if="bankBoardError" class="game-notice" role="alert">{{bankBoardError}} <button type="button" @click="loadBankMissions">다시 시도</button></p>
    <p v-if="acceptError" class="game-notice" role="alert">{{acceptError}}</p>
    <p v-if="bankBoardBusy&&!bankOffers.length" class="game-empty">은행 임무 확인 중…</p>
    <p v-else-if="!bankOffers.length&&!bankBoardError" class="game-empty">현재 수락 가능한 은행 임무가 없습니다.</p>
    <template v-if="bankWorkReceipt"><p class="game-empty">임무 수락 상태 확인 중입니다.</p><button type="button" class="mission-login" @click="syncProgress(true)">다시 확인</button></template>
    <article v-else-if="selectedBankMission" class="mission-card shared-mission-card bank-mission-card">
     <strong>{{selectedBankMission.title}}</strong>
     <small>{{duration(selectedBankMission.durationMs)}} · 예상 보상 {{number.format(selectedBankMission.rewardAmount)}} M</small>
     <span v-if="goalStatus(selectedBankMission.fieldId)" class="npc-picked-label field-stage-label">{{goalStatus(selectedBankMission.fieldId)==='complete'?'다음 단계 미개발':'100건 완료 대기'}}</span>
    </article>
    <template v-else-if="!desktopFacilitySidebarActive"><article v-for="mission in bankOffers" :key="mission.id" class="mission-card shared-mission-card bank-mission-card">
     <div class="bank-work-card-person"><img v-if="bankWorkProfile(mission.npc)" :src="bankWorkProfile(mission.npc)" :alt="mission.npc?.name||''" class="bank-duty-avatar" width="58" height="58" /><div class="bank-work-card-details">
     <strong>{{mission.title}}</strong>
     <small>{{duration(mission.durationMs)}} · 예상 보상 {{number.format(mission.rewardAmount)}} M</small>
     <small v-if="mission.npc">담당: {{mission.npc.name}}</small>
     </div></div>
     <button type="button" class="mission-login" :disabled="!mission.npc||acceptBusy" @click="selectBankWork(mission)">업무 상담</button>
    </article></template>
    </template>
    </template>
     </div>
     <div v-if="bankService==='missions'&&!bankFacilityWork.length&&selectedBankMission" class="bank-work-actions">
      <small v-if="bankAcceptBlock" class="bank-accept-reason" role="status">{{bankAcceptBlock}}</small>
      <button type="button" class="mission-login" :disabled="acceptBusy||!!bankAcceptBlock" @click="accept(selectedBankMission.id)">{{acceptBusy?'수락 중…':'임무 수락'}}</button>
      <button v-if="!desktopFacilitySidebarActive" type="button" class="bank-work-back" @click="clearBankWork">다른 업무 보기</button>
     </div>
     </div>
    </div>
   </section>
   <section v-else-if="panelTab==='property'&&arrivedFacility?.id==='property'" id="facility-action-menu" class="game-section bank-scene-body" aria-label="부동산">
     <div class="bank-encounter"  :class="{'bank-work-list':propertyService==='consult'||propertyService==='staff'&&!propertyFacilityWork.length&&!selectedPropertyMission&&!propertyWorkReceipt,'property-consult-desktop':desktopLayout&&propertyService==='consult'&&!!selectedPropertyConsult}" :style="{'--bank-scene-image':'url('+propertySceneUrl+')'}">
      <div class="desktop-staff-scene"><div class="desktop-staff-scene-frame">
      <img class="bank-encounter-art" :src="propertySceneUrl"  :alt="propertyService==='staff'?'부동산 직원 업무 공간':propertyReception&&!selectedPropertyConsult?'부동산 종합 상담사 '+propertyReception.name:'부동산 상담 로비'" width="1536" height="1024" />
      <img v-if="propertyStaffLayerUrl" class="desktop-staff-character-layer" :src="propertyStaffLayerUrl" :alt="propertyProfilePerson?.name||'부동산 직원'" width="1536" height="1024" />
      <img v-if="propertyConsultLayerUrl" class="desktop-staff-character-layer property-consult-character" :src="propertyConsultLayerUrl" :alt="propertyProfilePerson?.name||'부동산 상담사'" width="1536" height="1024" />
       </div>
      </div>
      <div class="bank-encounter-dialog">
       <div v-if="propertyProfilePerson" class="bank-work-conversation">
        <div class="bank-work-speaker"><img :src="propertyProfileUrl" :alt="propertyProfilePerson.name" class="bank-duty-avatar" width="58" height="58" /><strong class="bank-speaker">{{propertyProfilePerson.name}}</strong></div>
        <button type="button" class="bank-dialogue-copy" :aria-label="propertyDialogue" @click="finishPropertyDialogue"><span aria-hidden="true">{{propertyDialogueVisible}}</span></button>
       </div>
       <template v-else-if="propertyReception&&propertyService!=='staff'&&!selectedPropertyConsult">
        <strong class="bank-speaker">{{propertyReception.name}}</strong>
        <button type="button" class="bank-dialogue-copy" :aria-label="propertyDialogue" @click="finishPropertyDialogue"><span aria-hidden="true">{{propertyDialogueVisible}}</span></button>
       </template>
       <p v-if="propertyPresenceError&&propertyService!=='staff'" class="game-notice" role="alert">{{propertyPresenceError}}</p>
       <p v-if="propertyReceptionError" class="game-notice" role="alert">{{propertyReceptionError}} <button type="button" @click="loadPropertyReception">다시 확인</button></p>
       <template v-if="propertyService==='consult'">
        <Teleport defer :to="desktopFacilityMenuTarget||'body'" :disabled="!desktopFacilitySidebarActive||!desktopFacilityMenuTarget"><div class="bank-service-choices"><button v-if="selectedPropertyConsult" type="button" @click="clearPropertyConsult">← 상담 분야</button><button v-else type="button" @click="togglePropertyConsult">← 부동산 로비</button></div></Teleport>
        
        <Teleport v-if="!selectedPropertyConsult" defer :to="desktopFacilityMenuTarget||'body'" :disabled="!desktopFacilitySidebarActive||!desktopFacilityMenuTarget"><div class="property-consult-roles" aria-label="매물 상담 분야">
         <button v-for="role in propertyConsultRoles" :key="role.id" type="button" :disabled="role.id!=='housing'" @click="selectPropertyConsult(role)">{{role.name}} 상담 <small v-if="role.id!=='housing'">잠김</small><small v-else-if="propertyStaffForRole(role)">{{propertyStaffForRole(role).name}}</small></button>
        </div></Teleport>
        <div v-else-if="!desktopLayout" class="property-consult-roles" aria-label="상담 가능한 매물 유형">
         <strong>{{selectedPropertyConsult.name}} 매물 유형</strong>
         <button v-for="type in selectedPropertyConsult.types" :key="type" type="button" disabled>{{type}} <span class="dev-tag">매물 준비 중</span></button>
        </div>
       </template>
       <template v-else-if="propertyService==='staff'">
        <Teleport defer :to="desktopFacilityMenuTarget||'body'" :disabled="!desktopFacilitySidebarActive||!desktopFacilityMenuTarget"><div class="bank-service-choices"><button type="button" @click="togglePropertyWork" :disabled="propertyPresenceBusy">← 부동산 로비로 돌아가기</button></div></Teleport>
        <p v-if="propertyPresenceError" class="game-notice" role="alert">{{propertyPresenceError}}</p>
        <div class="bank-service-detail">
         <section v-if="propertyFacilityWork.length" class="bank-active-work" aria-label="진행 중인 부동산 업무">
          <h3 class="bank-work-heading">진행 중인 부동산 업무</h3>
          <article v-for="work in propertyFacilityWork" :key="work.id" class="active-mission">
           <div class="mission-line"><strong>{{work.title}}</strong><span class="mission-running">{{work.pausedAtMs!=null?'일시 중단':'진행 중'}}</span></div>
           <small v-if="work.npcName" class="mission-info">담당: {{work.npcName}}</small>
           <progress :value="progress(work).percent" max="100" aria-label="부동산 업무 진행률"></progress>
           <div class="mission-line mission-info"><span>{{duration(progress(work).remainingMs)}} 남음</span><span>{{progress(work).percent}}%</span></div>
          </article>
         </section>
         <template v-else>
          <h3 v-if="!desktopFacilitySidebarActive&&!selectedPropertyMission&&!propertyWorkReceipt" class="bank-work-heading">부동산 임무</h3>
          <small v-if="!desktopFacilitySidebarActive&&!selectedPropertyMission&&!propertyWorkReceipt" class="mission-info">계좌 개설 후 완료한 임무 보상이 자동 입금됩니다.</small>
          <p v-if="propertyWorkError" class="game-notice" role="alert">{{propertyWorkError}} <button type="button" @click="loadPropertyMissions">다시 시도</button></p>
          <p v-if="acceptError" class="game-notice" role="alert">{{acceptError}}</p>
          <p v-if="propertyWorkLoading&&!propertyWorkOffers.length" class="game-empty">부동산 임무 확인 중…</p>
          <p v-else-if="!propertyWorkOffers.length&&!propertyWorkError" class="game-empty">현재 수락 가능한 부동산 임무가 없습니다.</p>
          <template v-if="propertyWorkReceipt"><p class="game-empty">임무 수락 상태 확인 중입니다.</p><button type="button" class="mission-login" @click="syncProgress(true)">다시 확인</button></template>
          <article v-else-if="selectedPropertyMission" class="mission-card shared-mission-card bank-mission-card">
           <strong>{{selectedPropertyMission.title}}</strong>
           <small>{{duration(selectedPropertyMission.durationMs)}} · 예상 보상 {{number.format(selectedPropertyMission.rewardAmount)}} M</small>
           <span v-if="goalStatus(selectedPropertyMission.fieldId)" class="npc-picked-label field-stage-label">{{goalStatus(selectedPropertyMission.fieldId)==='complete'?'다음 단계 미개발':'100건 완료 대기'}}</span>
          </article>
          <template v-else-if="!desktopFacilitySidebarActive"><article v-for="mission in propertyWorkOffers" :key="mission.id" class="mission-card shared-mission-card bank-mission-card">
           <div class="bank-work-card-person"><img v-if="propertyRoleForMission(mission)" :src="propertyWorkProfile(propertyRoleForMission(mission))" :alt="mission.npc?.name||''" class="bank-duty-avatar" width="58" height="58" /><div class="bank-work-card-details">
           <strong>{{mission.title}}</strong>
           <small>{{duration(mission.durationMs)}} · 예상 보상 {{number.format(mission.rewardAmount)}} M</small>
           <small v-if="mission.npc">담당: {{mission.npc.name}}</small>
           </div></div>
           <button type="button" class="mission-login" :disabled="!mission.npc||acceptBusy" @click="selectPropertyWork(propertyRoleForMission(mission))">업무 상담</button>
          </article></template>
         </template>
        </div>
        <div v-if="!propertyFacilityWork.length&&selectedPropertyMission" class="bank-work-actions">
         <small v-if="propertyAcceptBlock" class="bank-accept-reason" role="status">{{propertyAcceptBlock}}</small>
         <button type="button" class="mission-login" :disabled="acceptBusy||!!propertyAcceptBlock" @click="accept(selectedPropertyMission.id)">{{acceptBusy?'수락 중…':'임무 수락'}}</button>
         <button v-if="!desktopFacilitySidebarActive" type="button" class="bank-work-back" @click="clearPropertyWork">다른 업무 보기</button>
        </div>
       </template>
       <Teleport v-else defer :to="desktopFacilityMenuTarget||'body'" :disabled="!desktopFacilitySidebarActive||!desktopFacilityMenuTarget"><div class="bank-service-choices property-service-choices">
        <button type="button" @click="togglePropertyConsult">매물 상담</button>
        <button type="button" @click="togglePropertyWork" :disabled="propertyPresenceBusy">직원 업무 공간</button>
       </div></Teleport>
      </div>
       <aside v-if="desktopLayout&&propertyService==='consult'&&selectedPropertyConsult" class="property-listings-panel" aria-label="지역 매물 목록">
        <header class="property-listings-heading"><div><small>지역 매물 상담</small><h2>{{selectedPropertyConsult.name}} 매물</h2></div><span class="dev-tag">{{currentPropertySamples.length?(propertyHousingTypeMenu?'매물 ':'샘플 ')+currentPropertySamples.length+'건':propertyHousingTypeMenu?'유형 선택':'매물 준비 중'}}</span></header>
        
        <section class="property-listings-types" aria-label="상담 가능한 매물 유형"><strong>매물 유형</strong><div class="property-type-tags"><template v-if="propertyHousingTypeMenu"><button v-for="type in selectedPropertyConsult.types" :key="type" type="button" :disabled="type!=='원룸'" :aria-pressed="propertyTypeSelection===type" @click="selectPropertyType(type)">{{type}}<small v-if="type!=='원룸'">잠김</small></button></template><template v-else><span v-for="type in selectedPropertyConsult.types" :key="type">{{type}}</span></template></div></section>
        <section v-if="currentPropertySamples.length&&!selectedPropertySample" class="property-sample-list" aria-label="샘플 매물">
         <button v-for="sample in currentPropertySamples" :key="sample.id" type="button" class="property-sample-card" :disabled="!!propertyListingOccupied(sample)" :aria-pressed="propertySampleSelection===sample.id" @click="propertySampleSelection=sample.id">
          <img :src="propertySampleImage(sample)" :alt="sample.title+' 가상 매물 이미지'" width="960" height="640" loading="lazy" />
          <div><small>{{propertyListingOccupied(sample)?'계약 완료':propertyLeaseState?.lease?.listingId===sample.id?'내 계약':sample.transaction}}<template v-if="sample.optionType"> · {{sample.optionType}}</template></small><strong>{{sample.title}}</strong><span>{{sample.areaM2}}㎡</span><strong>{{sample.priceLabel}} {{number.format(sample.priceM)}} M</strong></div>
         </button>
        </section>
        <section v-else-if="!selectedPropertySample" class="property-listings-empty" aria-label="매물 등록 대기"><template v-if="propertyHousingTypeMenu&&!propertyTypeSelection"><h3>매물 유형을 선택해 주세요</h3><p>현재는 원룸을 확인할 수 있습니다.</p></template><template v-else><h3>등록된 매물 없음</h3><p>이 지역의 {{selectedPropertyConsult.name}} 매물 정보는 준비 중입니다.</p></template></section>
        <section v-if="selectedPropertySample" class="property-listings-detail" aria-label="매물 상세 정보"><div class="property-detail-heading"><h3>{{selectedPropertySample.title}}</h3><button type="button" class="property-detail-back" @click="propertySampleSelection=''" :disabled="propertyLeaseBusy">목록으로</button></div><img v-if="!propertyLeaseStep" class="property-detail-image" :src="propertySampleImage(selectedPropertySample)" :alt="selectedPropertySample.title+' 가상 매물 이미지'" width="960" height="640" />
         <template v-if="!propertyLeaseStep"><p v-if="selectedPropertyConsult.id!=='housing'">화면 확인용 가상 매물입니다. 실제 계약이나 결제는 지원하지 않습니다.</p><dl><div><dt>위치</dt><dd>{{selectedPropertySample.location}}</dd></div><div><dt>면적</dt><dd>{{selectedPropertySample.areaM2}}㎡</dd></div><div><dt>{{selectedPropertySample.priceLabel}}</dt><dd>{{number.format(selectedPropertySample.priceM)}} M</dd></div><div v-if="selectedPropertySample.depositM!=null"><dt>보증금</dt><dd>{{number.format(selectedPropertySample.depositM)}} M</dd></div><div v-if="selectedPropertySample.optionType"><dt>옵션</dt><dd>{{selectedPropertySample.optionType}}</dd></div><div v-if="selectedPropertySample.options?.length" class="property-options-detail"><dt>포함 품목</dt><dd>{{selectedPropertySample.options.join(', ')}}</dd></div><div><dt>거래 조건</dt><dd>{{selectedPropertySample.transaction}}</dd></div></dl><button v-if="selectedPropertyConsult.id==='housing'" type="button" class="property-contract-button" :disabled="propertyLeaseBusy||propertyListingOccupied(selectedPropertySample)" @click="openPropertyLease">{{propertyLeaseState?.lease?.listingId===selectedPropertySample.id?'계약 확인':'계약하기'}}</button><button v-else type="button" class="mission-login" disabled>계약 준비 중</button></template>
         <template v-else-if="propertyLeaseStep==='contract'"><h3>주택 임대차 계약서</h3><dl><div><dt>계약자</dt><dd>{{character.name}}</dd></div><div><dt>면적</dt><dd>{{selectedPropertySample.areaM2}}㎡</dd></div><div><dt>보증금</dt><dd>{{number.format(selectedPropertySample.depositM)}} M</dd></div><div><dt>선불 월세</dt><dd>{{number.format(selectedPropertySample.priceM)}} M</dd></div><div><dt>계약일</dt><dd>{{propertyLeaseDate(propertyLeaseState.serverTime)}}</dd></div><div><dt>입주 총액</dt><dd>{{number.format(propertyLeaseTotal)}} M</dd></div><div class="property-options-detail"><dt>계좌 잔액</dt><dd>{{number.format(propertyLeaseBalance??0)}} M</dd></div></dl>
         <p>서명 시 보증금과 첫 달 월세를 납부합니다. 이후 매달 계약일에 월세를 선불 납부합니다. 짧은 달은 마지막 날이 납부일입니다. 현재 계약 해지 및 보증금 반환 기능은 준비 중입니다.</p><label class="property-signature">계약자 서명<input v-model="propertyLeaseSignature" :placeholder="character.name" autocomplete="off" :disabled="propertyLeaseBusy" /></label><p v-if="!propertyLeaseAffordable" role="alert">입주 자금이 부족합니다.</p><button type="button" class="property-contract-button" :disabled="propertyLeaseBusy||!propertyLeaseAffordable||propertyLeaseSignature.trim()!==character.name" @click="confirmPropertyLease">{{propertyLeaseBusy?'계약 확인 중…':'서명 및 계약 확정'}}</button><button type="button" class="property-detail-back" :disabled="propertyLeaseBusy" @click="resetPropertyLeaseForm">계약 취소</button></template>
         <template v-else-if="propertyLeaseStep==='receipt'&&propertyLeaseState?.lease"><h3>계약 완료</h3><dl><div><dt>계약자</dt><dd>{{propertyLeaseState.lease.tenantName}}</dd></div><div><dt>거주지</dt><dd>원룸 {{propertyLeaseState.lease.unitNumber}}호</dd></div><div><dt>계약일</dt><dd>{{propertyLeaseDate(propertyLeaseState.lease.signedAtMs)}}</dd></div><div><dt>다음 월세</dt><dd>{{propertyLeaseDate(propertyLeaseState.lease.nextDueAtMs)}}</dd></div><div><dt>보증금</dt><dd>{{number.format(propertyLeaseState.lease.depositM)}} M</dd></div><div><dt>월세</dt><dd>{{number.format(propertyLeaseState.lease.rentM)}} M</dd></div></dl><p>새 거주지가 등록되었습니다.</p></template>
         <p v-if="propertyLeaseError" role="alert">{{propertyLeaseError}}</p>
        </section>
       </aside>
     </div>
   </section>
      <section v-else-if="adminWorkSceneActive&&arrivedFacility?.id==='administration'" id="facility-action-menu" class="game-section bank-scene-body" aria-label="행정 직원 업무">
    <div class="bank-encounter" :class="{'bank-work-list':!adminFacilityWork.length&&!selectedAdminMission}" :style="{'--bank-scene-image':'url('+adminStaffSceneUrl+')'}">
     <div class="desktop-staff-scene"><div class="desktop-staff-scene-frame">
     <img class="bank-encounter-art" :src="adminStaffSceneUrl" alt="행정센터 직원 업무 공간" loading="lazy" width="1536" height="1024" />
      <img v-if="adminStaffLayerUrl" class="desktop-staff-character-layer" :src="adminStaffLayerUrl" :alt="adminFacilityWork[0]?.npcName||adminSelectedPerson?.npc?.name||'행정센터 직원'" width="1536" height="1024" />
      </div>
     </div>
     <div class="bank-encounter-dialog">
      <div v-if="adminFacilityWork.length||adminSelectedPerson" class="bank-work-conversation">
       <div class="bank-work-speaker"><img v-if="adminFacilityWork.length?adminActivePerson:adminSelectedPerson" :src="adminProfile(adminFacilityWork.length?adminActivePerson:adminSelectedPerson)" class="bank-duty-avatar" alt="" /><strong class="bank-speaker">{{adminFacilityWork.length?adminFacilityWork[0].npcName:adminSelectedPerson?.npc.name}}</strong></div>
       <button type="button" class="bank-dialogue-copy" :aria-label="adminDialogue" @click="finishAdminDialogue"><span aria-hidden="true">{{adminDialogueVisible}}</span></button>
      </div>
      <Teleport defer :to="desktopFacilityMenuTarget||'body'" :disabled="!desktopFacilitySidebarActive||!desktopFacilityMenuTarget"><div class="bank-service-choices"><button type="button" @click="returnAdminLobby" :disabled="adminPresenceBusy">← 로비로 돌아가기</button></div></Teleport>
      <p v-if="adminPresenceError" class="game-notice" role="alert">{{adminPresenceError}}</p>
      <div class="bank-service-detail">
       <section v-if="adminFacilityWork.length" class="bank-active-work" aria-label="진행 중인 행정 업무">
        <h3 class="bank-work-heading">진행 중인 행정 업무</h3>
        <article v-for="work in adminFacilityWork" :key="work.id" class="active-mission">
         <div class="mission-line"><strong>{{work.title}}</strong><span class="mission-running">{{work.pausedAtMs!=null?'일시 중단':'진행 중'}}</span></div>
         <small v-if="work.npcName" class="mission-info">담당: {{work.npcName}}</small>
         <progress :value="progress(work).percent" max="100" aria-label="행정 업무 진행률"></progress>
         <div class="mission-line mission-info"><span>{{duration(progress(work).remainingMs)}} 남음</span><span>{{progress(work).percent}}%</span></div>
        </article>
       </section>
       <template v-if="!adminFacilityWork.length">
        <h3 v-if="!desktopFacilitySidebarActive&&!selectedAdminMission" class="bank-work-heading">행정 임무</h3>
        <small v-if="!desktopFacilitySidebarActive&&!selectedAdminMission" class="mission-info">계좌 개설 후 완료한 임무 보상이 자동 입금됩니다.</small>
        <p v-if="adminStaffError" class="game-notice" role="alert">{{adminStaffError}} <button type="button" @click="loadAdminStaff">다시 확인</button></p>
        <p v-if="adminWorkError" class="game-notice" role="alert">{{adminWorkError}} <button type="button" @click="loadAdminMissions">다시 시도</button></p>
        <p v-if="acceptError" class="game-notice" role="alert">{{acceptError}}</p>
        <p v-if="(adminWorkLoading||adminStaffLoading)&&!adminWorkOffers.length" class="game-empty">행정 임무 확인 중…</p>
        <p v-else-if="!adminWorkOffers.length&&!adminWorkError" class="game-empty">현재 수락 가능한 행정 임무가 없습니다.</p>
        <article v-if="selectedAdminMission" class="mission-card shared-mission-card bank-mission-card">
         <strong>{{selectedAdminMission.title}}</strong>
         <small>{{duration(selectedAdminMission.durationMs)}} · 예상 보상 {{number.format(selectedAdminMission.rewardAmount)}} M</small>
         <span v-if="goalStatus(selectedAdminMission.fieldId)" class="npc-picked-label field-stage-label">{{goalStatus(selectedAdminMission.fieldId)==='complete'?'다음 단계 미개발':'100건 완료 대기'}}</span>
        </article>
        <template v-else-if="!desktopFacilitySidebarActive"><article v-for="mission in adminWorkOffers" :key="mission.id" class="mission-card shared-mission-card bank-mission-card">
         <div class="bank-work-card-person"><img v-if="adminWorkProfile(mission.npc)" :src="adminWorkProfile(mission.npc)" :alt="mission.npc?.name||''" class="bank-duty-avatar" width="58" height="58" /><div class="bank-work-card-details">
         <strong>{{mission.title}}</strong>
         <small>{{duration(mission.durationMs)}} · 예상 보상 {{number.format(mission.rewardAmount)}} M</small>
         <small v-if="mission.npc">담당: {{mission.npc.name}}</small>
         </div></div>
         <button type="button" class="mission-login" :disabled="!mission.npc||acceptBusy||adminStaffLoading" @click="adminSelectedNpcId=mission.npc.npcId">업무 상담</button>
        </article></template>
       </template>
      </div>
      <div v-if="!adminFacilityWork.length&&selectedAdminMission" class="bank-work-actions">
       <small v-if="adminAcceptBlock" class="bank-accept-reason" role="status">{{adminAcceptBlock}}</small>
       <button type="button" class="mission-login" :disabled="acceptBusy||!!adminAcceptBlock" @click="accept(selectedAdminMission.id)">{{acceptBusy?'수락 중…':'임무 수락'}}</button>
       <button v-if="!desktopFacilitySidebarActive" type="button" class="bank-work-back" @click="adminSelectedNpcId=''">다른 업무 보기</button>
      </div>
      <button v-if="!adminFacilityWork.length&&adminSelectedPerson?.variant.slot===0" type="button" class="mission-login admin-unlock-placeholder" disabled>신규 분야 해금 · 준비 중</button>
     </div>
    </div>
   </section>
   <section v-else-if="adminLobbySceneActive&&arrivedFacility?.id==='administration'" id="facility-action-menu" class="game-section bank-scene-body" aria-label="행정센터">
    <div class="bank-encounter" :style="{'--bank-scene-image':'url('+adminLobbyUrl+')'}">
     <img class="bank-encounter-art" :src="adminLobbyUrl" alt="행정센터 로비" loading="lazy" width="1536" height="1024" />
     <div class="bank-encounter-dialog">
      <p v-if="adminSeasonSaveError" class="game-empty" role="status">{{adminSeasonSaveError}}</p>
      <Teleport defer :to="desktopFacilityMenuTarget||'body'" :disabled="!desktopFacilitySidebarActive||!desktopFacilityMenuTarget"><div class="bank-service-choices" aria-label="행정센터 구역 선택">
       <button v-for="area in adminAreas" :key="area.id" type="button" :disabled="adminPresenceBusy" @click="chooseAdminArea(area)">{{area.name}}</button>
       <button type="button" class="admin-poster-button" @click="adminIntroOpen=true">시즌 포스터</button>
      </div></Teleport>
     </div>
    </div>
   </section>
<section v-else-if="panelTab==='administration'&&arrivedFacility?.id==='administration'" id="facility-action-menu" class="admin-scene-body" :class="{'admin-facility-view':!adminIntroOpen&&!adminSeasonLoading,'admin-poster-view':adminIntroOpen&&!adminSeasonLoading}" aria-label="행정센터">
    <p v-if="adminSeasonLoading" class="game-empty" role="status">시즌 안내 확인 중…</p>
    <article v-else-if="adminIntroOpen" class="admin-season-card">
     <div class="admin-poster-sheet">
      <img :src="adminPosterUrl" class="admin-season-poster" alt="리온이 구축 중인 마이온 도시의 새벽 전경" width="1536" height="1024" />
      <header class="admin-season-heading"><span>{{adminSeason.label}}</span><h2>{{adminSeason.title}}</h2></header>
      <div class="admin-season-copy"><p v-for="paragraph in adminSeason.story" :key="paragraph">{{paragraph}}</p></div>
     </div>
     <Teleport defer :to="desktopFacilityMenuTarget||'body'" :disabled="!desktopFacilitySidebarActive||!desktopFacilityMenuTarget">
      <button type="button" :class="desktopFacilitySidebarActive?'admin-lobby-back':'admin-season-next'" @click="continueAdminSeason" :disabled="adminSeasonSaving">{{adminSeasonSaving?'확인 중…':desktopFacilitySidebarActive?'← 로비':'행정센터 둘러보기'}} <span v-if="!desktopFacilitySidebarActive" aria-hidden="true">›</span></button>
     </Teleport>
    </article>
    <article v-else class="admin-staff-space admin-counter-scene" :class="{'admin-choice-list':!adminDialogue}" :style="{'--admin-scene-image':'url('+adminSceneArt+')'}">
     <img class="admin-counter-art" :src="adminSceneArt" alt="행정센터 업무 공간" width="1536" height="1024" />
     <div class="admin-encounter-content bank-encounter-dialog">
     <Teleport defer :to="desktopFacilityMenuTarget||'body'" :disabled="!desktopFacilitySidebarActive||!desktopFacilityMenuTarget"><header class="admin-staff-heading"><button type="button" class="admin-lobby-back" :disabled="adminPresenceBusy" @click="returnAdminLobby">← 로비</button><h2>{{selectedAdminArea.name}}</h2></header></Teleport>
     <p v-if="adminPresenceError" class="game-notice" role="alert">{{adminPresenceError}}</p>
     <p v-if="adminStaffLoading" class="game-empty" role="status">직원 확인 중…</p>
     <p v-else-if="adminStaffError" class="game-notice" role="alert">{{adminStaffError}} <button type="button" @click="loadAdminStaff">다시 시도</button></p>
     <template v-else-if="adminArea==='civil'&&adminCounterPerson">
      <div class="admin-counter-dialog"><strong class="bank-speaker">{{adminCounterPerson.npc.name}}</strong><small>{{adminCounterPerson.variant.role}}</small><button type="button" class="bank-dialogue-copy" :aria-label="adminDialogue" @click="finishAdminDialogue"><span aria-hidden="true">{{adminDialogueVisible}}</span></button></div>
      <template v-if="adminCounterPerson.variant.slot===1">
       <button v-if="!adminRenameOpen" type="button" class="admin-season-next" @click="openAdminRename">이름 변경</button>
       <form v-else class="admin-name-form" @submit.prevent="submitAdminRename">
        <p v-if="adminRenameError" class="game-notice" role="alert">{{adminRenameError}}</p>
        <p v-if="adminRenameDone" class="game-notice" role="status">이름이 변경되었습니다.</p>
        <p v-if="adminRenameBusy&&!adminRenameStatus" class="game-empty">이름 변경 정보 확인 중…</p>
        <template v-if="adminRenameStatus">
         <label>현재 이름 <strong>{{adminRenameStatus.name}}</strong></label>
         <p v-if="adminNameRemaining===null" class="mission-info">시간 확인 중…</p>
         <p v-else-if="adminNameRemaining>0" class="mission-info">이름 변경까지 {{duration(adminNameRemaining)}} 남았습니다.</p>
         <template v-else><label for="admin-new-name">새 이름</label><input id="admin-new-name" v-model="adminRenameName" maxlength="24" autocomplete="off" required placeholder="변경할 이름"></template>
         <button type="submit" class="mission-login" :disabled="adminRenameBusy||adminNameRemaining!==0||!adminNameValid">{{adminRenameBusy?'처리 중…':'변경 신청'}}</button>
        </template>
        <button v-if="!adminRenameStatus&&!adminRenameBusy" type="button" class="admin-lobby-back" @click="loadAdminRename">다시 확인</button>
        <button type="button" class="admin-lobby-back" :disabled="adminRenameBusy" @click="adminRenameOpen=false">닫기</button>
       </form>
      </template>
      <button v-if="!desktopFacilitySidebarActive" type="button" class="admin-lobby-back" :disabled="adminRenameBusy" @click="adminCounterNpcId=''">← 민원 업무 선택</button>
     </template>
     <template v-else-if="adminArea==='civil'&&!desktopFacilitySidebarActive">
      <div class="admin-staff-roster" aria-label="민원 업무 선택">
       <button v-for="person in adminStaffDisplay" :key="person.npc.npcId" type="button" class="admin-staff-card" @click="selectAdminCounter(person)">
        <img :src="adminProfile(person)" :alt="person.npc.name" width="512" height="512" /><div><strong>{{person.variant.role}}</strong><small>{{person.npc.name}}</small></div><span aria-hidden="true">›</span>
       </button>
      </div>
     </template>

     </div>
    </article>
   </section>
   <section v-else-if="panelTab==='home'&&arrivedFacility?.id==='home'" id="facility-action-menu" class="game-section" aria-label="원룸"><h2>원룸</h2><div v-if="character?.residence" class="bank-account-card"><strong>{{residenceName}}</strong><small>{{character.residence.areaM2}}㎡</small></div><p v-else class="game-empty">거주지 정보 확인 중…</p></section>
  <p v-if="!state&&panelTab==='character'" class="game-notice" role="status">게임 데이터 불러오는 중…</p>
   <section v-if="panelTab==='npc'" class="game-section" aria-label="NPC 이름 생성기"><NpcNameGenerator ref="npcGenerator" :initial-view="npcGeneratorView" :assignment-role="storyNpcReady&&!storyNpc?STORY_ENTRY.npc.label:''" :assigning="storyNpcBusy" :assignment-error="storyNpcError" @confirm="confirmStoryNpc" /></section>
    <section class="game-section" aria-label="스토리" v-show="panelTab==='story'">
     <article v-if="storyZeroMissionAvailable" class="story-entry-card story-zero-card" aria-label="스토리0 임무판 안내">
      <div class="story-entry-heading"><div class="story-entry-title"><span class="dev-tag">{{STORY_ZERO_MISSIONS.stageLabel}}</span><h3>{{STORY_ZERO_MISSIONS.title}}</h3></div><button type="button" class="story-entry-toggle" :aria-expanded="storyZeroMissionExpanded" aria-controls="story-zero-mission-details" @click="storyZeroMissionExpanded=!storyZeroMissionExpanded">{{storyZeroMissionExpanded?'닫기':'다시 보기'}}</button></div>
      <div id="story-zero-mission-details" class="story-entry-details" v-show="storyZeroMissionExpanded">
       <div class="story-entry-npc"><strong>{{storyNpc.name}}</strong><span>{{STORY_ENTRY.npc.label}}</span></div>
       <p>{{STORY_ZERO_MISSIONS.dialogue}}</p>
       <p v-if="storyZeroMissionError" class="game-notice" role="alert">{{storyZeroMissionError}}</p>
       <button v-if="!storyZeroMissionCompleted" type="button" class="mission-login" :disabled="storyZeroBusy" @click="completeStoryZeroMission">{{storyZeroBusy?'진행 중…':'진행하기'}}</button>
       <p v-else class="mission-info" role="status">임무판 개방 완료</p>
      </div>
     </article>
     <article v-if="storyZeroAvailable" class="story-entry-card story-zero-card" aria-label="스토리0">
      <div class="story-entry-heading"><div class="story-entry-title"><span class="dev-tag">{{STORY_ZERO.stageLabel}}</span><h3>{{STORY_ZERO.title}}</h3></div><button type="button" class="story-entry-toggle story-zero-toggle" :aria-expanded="storyZeroExpanded" aria-controls="story-zero-details" @click="storyZeroExpanded=!storyZeroExpanded">{{storyZeroExpanded?'닫기':'다시 보기'}}</button></div>
      <div id="story-zero-details" class="story-entry-details" v-show="storyZeroExpanded">
       <div class="story-entry-npc"><strong>{{storyNpc.name}}</strong><span>{{STORY_ENTRY.npc.label}}</span></div>
       <p>{{STORY_ZERO.dialogue}}</p>
       <p v-if="storyZeroError" class="game-notice" role="alert">{{storyZeroError}}</p>
       <button v-if="!storyZeroCompleted" type="button" class="mission-login" :disabled="storyZeroBusy" @click="completeStoryZero">{{storyZeroBusy?'진행 중…':'진행하기'}}</button>
       <p v-else class="mission-info" role="status">캐릭터 메뉴 개방 완료</p>
      </div>
     </article>
     <article class="story-entry-card" aria-label="첫 진입 스토리">
      <div class="story-entry-heading"><div class="story-entry-title"><span class="dev-tag">{{STORY_ENTRY.stageLabel}}</span><h3>{{STORY_ENTRY.title}}</h3></div><button type="button" class="story-entry-toggle" :aria-expanded="storyEntryExpanded" aria-controls="story-entry-details" @click="storyEntryExpanded=!storyEntryExpanded">{{storyEntryExpanded?'닫기':'다시 보기'}}</button></div>
      <div id="story-entry-details" class="story-entry-details" v-show="storyEntryExpanded">
      <p>{{STORY_ENTRY.intro}}</p>
      <div class="story-entry-npc"><strong>{{storyNpc?.name||STORY_ENTRY.npc.id}}</strong><span>{{STORY_ENTRY.npc.label}}</span></div>
      <p v-if="storyNpc">{{STORY_ENTRY.dialogue}}</p>
      <p v-else-if="storyNpcReady">{{STORY_ENTRY.pending}}</p>
      <p v-else class="game-empty">NPC 정보 확인 중…</p>
      <p v-if="storyNpcError" class="game-notice" role="alert">{{storyNpcError}} <button type="button" :disabled="storyNpcBusy" @click="loadStoryNpc">다시 확인</button></p>
      <button v-if="storyNpcReady&&!storyNpc" type="button" class="mission-login" :disabled="storyNpcBusy" @click="beginStoryNpc">안내 담당 NPC 생성</button>
      <template v-if="storyNpc">
       <h3 class="story-character-title">캐릭터 만들기</h3>
       <p v-if="characterError&&!characterReady" class="game-notice" role="alert">{{characterError}} <button type="button" @click="loadCharacter()">다시 시도</button></p>
       <p v-else-if="!characterReady" class="game-empty" role="status">캐릭터 정보 확인 중…</p>
       <div v-else-if="characterComplete" class="story-character-complete">
        <div class="story-entry-npc"><strong>{{character.name}}</strong><span>{{character.gender==='male'?'남성':'여성'}}</span></div>
        <p class="mission-info" role="status">캐릭터 등록 완료</p>
       </div>
    <form v-else class="character-form" @submit.prevent="registerCharacter">
     <label for="character-name">캐릭터 이름</label>
     <input id="character-name" v-model="characterName" maxlength="24" required autocomplete="off" placeholder="게임에서 사용할 이름" :disabled="characterBusy||!!character">
     <fieldset :disabled="characterBusy||!!character"><legend>성별</legend>
      <label><input v-model="characterGender" type="radio" name="character-gender" value="male" required> 남성</label>
      <label><input v-model="characterGender" type="radio" name="character-gender" value="female"> 여성</label>
     </fieldset>
     
     <p class="game-empty">성별은 최초 등록 후 변경할 수 없습니다. 이름은 행정센터에서 변경할 수 있습니다.</p>
     <p v-if="characterError" class="game-notice" role="alert">{{characterError}}</p>
     <button type="submit" class="mission-login" :disabled="characterBusy||!characterName.trim()||!characterGender">{{characterBusy?'등록 중…':'캐릭터 등록'}}</button>
    </form>
      </template>
      </div>
     </article>
    </section>
    <section class="game-section" aria-label="캐릭터 정보" v-show="panelTab==='character'" data-character-section="character">
    <div class="status-heading"><h2>캐릭터 정보</h2></div>
    <p v-if="characterError&&!characterReady" class="game-notice" role="alert">{{characterError}} <button type="button" @click="loadCharacter()">다시 시도</button></p>
    <p v-else-if="!characterReady" class="game-empty" role="status">캐릭터 정보 확인 중…</p>
    <dl v-else-if="characterComplete" class="character-stats">
     <div><dt>이름</dt><dd>{{character.name}}</dd></div>
     <div><dt>성별</dt><dd>{{character.gender==='male'?'남성':'여성'}}</dd></div>
     
     <div><dt>자금</dt><dd class="mission-info">{{bankAccount?number.format(bankAccount.balanceM)+' M':bankReady?'은행 계좌 개설 필요':'계좌 확인 중'}}</dd></div>
    </dl>
    <p v-else class="game-empty">진입 스토리에서 캐릭터를 등록해 주세요.</p>
    
   </section>
  <template v-if="state&&characterComplete&&legacyCharacterExtrasEnabled">
   <section class="game-section" aria-label="개인 업그레이드" v-show="panelTab==='character'" data-character-section="upgrades">
    <div class="status-heading"><h2>개인 업그레이드</h2><span class="mission-running">동시 임무 {{missionLimit}}건</span></div>
    <p v-if="upgradeError" class="game-notice" role="alert">{{upgradeError}}</p>
    <article v-if="activeUpgrade" class="mission-card">
     <div><strong>임무 수락 한도 {{missionLimit}} → {{activeUpgrade.targetLimit}}건</strong><div class="mission-info">아래 진행 중인 임무에서 확인할 수 있습니다.</div></div>
     <span class="mission-running" role="status">진행 중</span>
    </article>
    <article v-else-if="nextUpgrade" class="mission-card">
     <div><strong>임무 수락 한도 {{missionLimit}} → {{nextUpgrade.targetLimit}}건</strong><div class="mission-info">소요 시간 {{duration(nextUpgrade.durationMs)}}</div></div>
     <button type="button" :disabled="upgradeBusy||loginBusy||!clockReady||!!(account&&error)" @click="startUpgrade">{{account?'업그레이드':'로그인'}}</button>
    </article>
    <p v-else class="game-empty">{{upgradeServerReady?'현재 최고 임무 수락 한도에 도달했습니다.':'업그레이드 상태 확인 중…'}}</p>
   </section>
   <section class="game-section" aria-label="진행 중인 임무" v-show="panelTab==='character'" data-character-section="active">
    <div class="status-heading"><h2>진행 중인 임무</h2><span class="mission-info">일반 임무 {{occupiedMissionSlots}} / {{missionLimit}}건</span></div>
    <article v-for="work in activeWork" :key="work.key" class="active-mission" :aria-label="work.kind!=='mission'?'진행 중인 개인 업그레이드':'진행 중인 임무'">
     <div class="mission-line"><strong>{{work.kind==='upgrade'?'임무 수락 한도 '+missionLimit+' → '+work.task.targetLimit+'건':work.kind==='device-upgrade'?'동시 업무 기기 한도 '+deviceLimit+' → '+work.task.targetLimit+'대':work.task.title}}</strong><span class="mission-running">{{work.task.pausedAtMs!=null?'일시 중단':'진행 중'}}</span></div>
     <div class="mission-info">{{work.kind!=='mission'?'개인 업그레이드 · 소요 시간 '+duration(work.task.durationMs):(getGameField(work.task.fieldId)?.label||'임무')+' · '+info(work.task)}}</div>
     <div v-if="work.kind==='mission'&&Number.isSafeInteger(work.task.rewardAmount)" class="mission-reward active-mission-reward">예상 보상 {{number.format(work.task.rewardAmount)}} M</div>
     <progress :value="progress(work.task).percent" max="100" :aria-label="work.kind!=='mission'?'업그레이드 진행률':'임무 진행률'"></progress>
     <div class="mission-line mission-info"><span>{{clockReady?duration(progress(work.task).remainingMs)+' 남음':'시간 확인 중'}}</span><span>{{progress(work.task).percent}}%</span></div>
    </article>
    <p v-if="!activeMissions.length&&!activeUpgrade&&!activeDeviceUpgrade" class="game-empty">{{ state.lastCompleted?state.lastCompleted.title+' 완료':'진행 중인 임무 없음' }}</p>
   </section>
  </template>
  <template v-if="state&&characterComplete&&legacyCharacterExtrasEnabled">
   <section class="game-section" aria-label="알림판" v-show="panelTab==='character'" data-character-section="notifications">
    <div class="status-heading"><h2>알림판</h2><span class="mission-info">최근 5건</span></div>
    <p v-if="!notifications.length" class="game-empty">완료된 임무와 업그레이드 알림이 여기에 표시됩니다.</p>
    <ol v-else class="notification-list" aria-live="polite">
     <li v-for="notice in notifications" :key="notice.id">
      <div class="notification-title"><span class="notification-kind">{{notice.kind!=='mission'?'업그레이드':'임무 완료'}}</span><strong>{{notificationTitle(notice)}}</strong><small v-if="notice.npcName" class="mission-info">{{notice.npcName}}: 수고하셨습니다. 업무가 완료되었습니다.</small></div>
      <time :datetime="new Date(notice.completedAtMs).toISOString()">{{notificationClock.format(notice.completedAtMs)}}</time>
     </li>
    </ol>
   </section>
   <section class="game-section" aria-label="전체 운영 현황" v-show="panelTab==='character'" data-character-section="operations">
    <div class="status-heading"><h2>운영 현황</h2><span class="dev-tag">개발 중</span></div>
    <p v-if="!ranking.length" class="game-empty">임무를 완료하면 분야별 실적이 표시됩니다.</p>
    <ol v-else class="activity-ranking">
      <li v-for="(item,index) in ranking" :key="item.id">
        <span class="rank-index">{{ index+1 }}</span><strong>{{item.label}}</strong>
        <span class="rank-count">{{number.format(item.count)}} / {{LEVEL_ZERO_FIELD_GOAL}}건</span>
        <small v-if="item.count>=LEVEL_ZERO_FIELD_GOAL" class="rank-stage">다음 단계 미개발</small>
      </li>
    </ol>
   </section>

  </template>
   
   <section class="game-section" aria-label="임무판" v-show="panelTab==='missions'">
    <div class="status-heading mission-board-heading">
     <h2>임무판 <small>0단계</small></h2>
    </div>
    
    <small v-if="!characterComplete" class="mission-auth-hint">캐릭터 등록 후 스토리0을 진행해 주세요.</small>
    <p v-else-if="bankReady&&!bankAccount" class="game-empty">보상을 받을 은행 계좌를 개설하면 임무 수락이 가능합니다.</p>
    <p v-if="boardError" class="game-notice" role="alert">{{boardError}} <button type="button" :disabled="boardBusy" @click="loadBoard(true)">다시 시도</button></p>
    <p v-if="acceptError" class="game-notice" role="alert">{{acceptError}}</p>
    <p v-if="error" class="game-notice" role="alert">{{ error }} <button type="button" @click="update()">다시 시도</button></p>
    <p v-if="boardBusy&&!offers.length" class="game-empty">임무 확인 중…</p>
    <p v-else-if="!offers.length&&!boardError" class="game-empty">현재 제공되는 임무가 없습니다.</p>
    <article v-for="mission in sortedOffers" :key="mission.id" class="mission-card shared-mission-card" :class="{'npc-picked-card':mission.npcPicked}">
      <div class="mission-field">
       <span v-if="categoryLabel(mission.fieldId)" class="mission-category">{{categoryLabel(mission.fieldId)}}</span>
       <span v-if="groupLabel(mission.fieldId)">{{groupLabel(mission.fieldId)}}</span>
       <span class="mission-leaf">{{getGameField(mission.fieldId)?.label||'임무'}}</span>
      </div>
      <strong class="mission-title">{{mission.title}}</strong>
      <div class="mission-details"><span class="mission-info">{{info(mission)}}</span><span v-if="Number.isSafeInteger(mission.rewardAmount)" class="mission-reward">예상 보상 {{number.format(mission.rewardAmount)}} M</span></div>
      <span v-if="mission.npcPicked" class="npc-picked-label" role="status">NPC 수령</span>
      <span v-else-if="goalStatus(mission.fieldId)" class="npc-picked-label field-stage-label" role="status">{{goalStatus(mission.fieldId)==='complete'?'다음 단계 미개발':'100건 완료 대기'}}</span>
      <button v-else type="button" :disabled="acceptBusy||loginBusy||busy||!state||!bankAccount||boardSnapshotPending||!!(account&&occupiedMissionSlots>=missionLimit)||!!(account&&error)||!clockReady" @click="accept(mission.id)">수락</button>
    </article>
   </section>

   </div>
   </Transition>
   </Teleport>
  </div>

 </section>
</template>

<style scoped>
.basic-game { width:100%; max-width:760px; height:100%; min-height:0; margin:0 auto; display:grid; grid-template-rows:minmax(0,1fr); color:#e2f5f4; overflow:hidden; }
.game-view { position:relative; min-height:0; overflow:hidden; isolation:isolate; }
.desktop-game-sidebar,.world-desktop-marker { display:none; }
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .basic-game { max-width:none; grid-template-columns:200px minmax(0,1fr); }
 .desktop-game-sidebar { display:flex; flex-direction:column; gap:10px; padding:20px 14px; min-height:0; background:#101b29; border-right:1px solid #83d9d022; }
 .desktop-game-sidebar button { min-height:46px; width:100%; border:1px solid #83d9d033; border-radius:9px; background:#ffffff08; color:inherit; text-align:left; padding:10px 14px; cursor:pointer; font:inherit; }
 .desktop-game-sidebar button:hover,.desktop-game-sidebar button[aria-pressed="true"] { background:#83d9d01b; border-color:#83d9d066; color:#83d9d0; }
 .desktop-game-sidebar { overflow-y:auto; scrollbar-width:thin; }
 .desktop-status-menu { display:flex; flex-direction:column; gap:8px; border-top:1px solid #83d9d022; padding-top:12px; margin-top:4px; }
 .desktop-status-menu button { min-height:42px; font-size:13px; display:flex; align-items:center; justify-content:space-between; gap:4px; }
 .desktop-status-count { font-size:11px; color:#83d9d0; }
 .world-marker-wrap { display:none; }
 .world-desktop-marker { display:grid; justify-items:center; gap:8px; min-width:56px; padding:8px; }
 .game-view { min-width:0; }
}
.world-view { position:absolute; inset:0; padding:20px 16px; display:flex; flex-direction:column; background-color:#111e2b; }
.world-heading { display:flex; align-items:center; justify-content:space-between; }
.world-heading h2 { margin:0; font-size:15px; }
.region-activity-menu { width:100%; max-width:560px; margin:20px auto 0; flex:1; min-height:0; overflow:auto; display:flex; flex-direction:column; gap:10px; padding:0 0 20px; }
.region-activity-menu.region-mobile-scroll { scrollbar-width:none; }
.region-activity-menu.region-mobile-scroll::-webkit-scrollbar { display:none; }
.region-menu-group,.region-mobile-controls { border:1px solid #83d9d033; border-radius:9px; background:#152632; padding:0; }
.region-group-toggle,.region-mobile-controls>button { display:flex; align-items:center; justify-content:space-between; width:100%; border:0; background:transparent; color:#e2f5f4; text-align:left; font:inherit; font-size:14px; padding:13px 14px; cursor:pointer; }
.region-submenu { display:grid; gap:6px; padding:0 10px 10px; }
.region-submenu > button { border:1px solid #83d9d033; min-height:42px; background:#ffffff06; color:inherit; border-radius:6px; font:inherit; font-size:13px; text-align:left; padding:8px 12px; cursor:pointer; }
.region-submenu > button:disabled { opacity:.5; cursor:wait; }
.region-menu-group,.region-mobile-controls { flex-shrink:0; }
.region-inline-anchor:empty { display:none; }
.region-inline-anchor { min-width:0; }
.region-submenu > button[aria-expanded="true"] { border-color:#83d9d066; color:#83d9d0; }
.region-facility-direct { padding:0; gap:0; }
.region-facility-direct > button { min-height:48px; border:0; background:transparent; border-radius:8px; padding:13px 14px; font-size:14px; font-weight:500; }
.region-facility-direct > .region-inline-anchor { padding:0 10px; }
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .region-mobile-controls { display:none; }
 .region-activity-menu { max-width:620px; }
}

.world-region-back { border:1px solid #83d9d055; border-radius:7px; background:#152632; color:#e2f5f4; font:inherit; font-size:12px; white-space:nowrap; padding:7px 10px; cursor:pointer; }
.world-heading > .region-current-name { min-width:0; max-width:55%; font-size:11px; text-align:right; color:#b7c9d6; overflow-wrap:anywhere; }
.world-region-entry { position:absolute; top:calc(100% + 12px); left:50%; transform:translateX(-50%); display:grid; justify-items:center; gap:8px; width:max-content; max-width:min(270px,80vw); }
.world-region-name { text-align:center; color:#b7c9d6; font-size:12px; overflow-wrap:anywhere; }

.world-location { flex:1; position:relative; min-height:0; text-align:center; }
.world-player { position:absolute; display:grid; place-items:center; transform:translate(-50%,-50%); z-index:3; }
/* Mobile information panels own the foreground; do not leave the player or its contextual buttons visible through the overlay. */
.world-view[inert] .world-player { visibility:hidden; }
.world-facility-context { position:absolute; top:calc(100% + 20px); left:50%; transform:translateX(-50%); display:grid; justify-items:center; gap:6px; z-index:2; }
.world-facility-action { white-space:nowrap; border:1px solid #83d9d066; background:#152632; color:#e2f5f4; border-radius:9px; padding:7px 12px; min-height:36px; font-size:12px; font-weight:600; cursor:pointer; }
.world-facility-action:hover { background:#25404a; }
.world-facility-actions { position:relative; display:grid; gap:6px; background:#152632; border:1px solid #83d9d055; padding:10px 24px 10px 10px; border-radius:8px; white-space:nowrap; font-size:12px; color:#c5d6e0; }
.bank-encounter { position:relative; flex:1; min-height:0; isolation:isolate; overflow:hidden; display:flex; flex-direction:column; justify-content:flex-end; background:#101b29; }
.bank-encounter::before { content:''; position:absolute; inset:-20px; z-index:-1; background:var(--bank-scene-image) center/cover; filter:blur(20px) brightness(.57); }
.bank-encounter-art { position:absolute; inset:0; width:100%; height:100%; display:block; object-fit:contain; object-position:center; }
.bank-encounter-dialog { position:relative; z-index:1; width:min(780px,100%); max-height:calc(100% - 52px); align-self:center; display:flex; flex-direction:column; overflow:hidden; gap:10px; padding:16px 18px max(16px,env(safe-area-inset-bottom)); border:1px solid #83d9d044; border-radius:12px 12px 0 0; background:linear-gradient(150deg,#1d3340ed,#101b29f5); box-shadow:0 -8px 36px #0004; }
.bank-service-detail { display:grid; gap:10px; flex:0 1 auto; min-height:0; max-height:min(30vh,300px); overflow:auto; scrollbar-width:none; }
.bank-service-detail::-webkit-scrollbar { display:none; }
.bank-scene-toolbar { position:absolute; z-index:3; top:12px; left:12px; right:12px; display:flex; align-items:center; justify-content:space-between; pointer-events:none; }
.bank-scene-toolbar button,.bank-scene-toolbar span { pointer-events:auto; border:1px solid #ffffff38; border-radius:7px; padding:9px 13px; background:#101b29df; color:#fff; font:inherit; font-size:13px; }
.bank-scene-toolbar button { cursor:pointer; min-height:40px; }
.bank-scene-active { grid-template-columns:minmax(0,1fr); max-width:none; }
.bank-scene-active .desktop-game-sidebar { display:none; }
.bank-scene-active .world-view { visibility:hidden; pointer-events:none; }
.game-scroll.character-popup.bank-scene-panel { position:absolute; inset:0; width:100%; max-width:none; height:100%; min-height:0; margin:0; padding:0; border:0; border-radius:0; box-shadow:none; overflow:hidden; background:#101b29; gap:0; }
.game-section.bank-scene-body { display:flex; flex-direction:column; flex:1; min-height:0; padding:0; border:0; border-radius:0; background:transparent; }
@media all {
 .bank-encounter-art { top:clamp(40px,13%,112px); bottom:auto; height:min(66%,75vw); object-fit:cover; object-position:center 37%; }
 .bank-encounter-dialog { padding:13px 14px max(14px,env(safe-area-inset-bottom)); }
}
@media (orientation:landscape) and (max-height:480px) {
 .bank-encounter-dialog { max-height:calc(100% - 50px); overflow:auto; scrollbar-width:none; }
 .bank-encounter-art { top:0; height:100%; }
 .bank-service-detail { max-height:30vh; }
}
@media all {
 .bank-encounter.bank-work-list { justify-content:flex-start; overflow-y:auto; overflow-x:hidden; scrollbar-width:none; padding-top:54px; }
 .bank-encounter.bank-work-list::-webkit-scrollbar { display:none; }
 .bank-work-list .bank-encounter-art { position:relative; inset:auto; flex-shrink:0; width:100%; height:auto; aspect-ratio:3/2; object-fit:cover; }
 .bank-work-list .bank-encounter-dialog { flex-shrink:0; max-height:none; overflow:visible; }
 .bank-work-list .bank-service-detail { flex:none; max-height:none; overflow:visible; }
}
.bank-work-conversation { flex-shrink:0; display:grid; grid-template-columns:70px minmax(0,1fr); align-items:center; gap:12px; }
.bank-work-speaker { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; text-align:center; min-width:0; }
.bank-work-speaker .bank-speaker { overflow-wrap:anywhere; line-height:1.2; }
.bank-work-conversation .bank-dialogue-copy { min-height:0; align-self:stretch; display:flex; align-items:center; }
.bank-duty-avatar { width:58px; height:58px; object-fit:cover; border-radius:8px; border:1px solid #83d9d055; }
.bank-active-work { display:grid; gap:8px; }
.bank-active-work .active-mission { padding:8px; border:1px solid #83d9d033; border-radius:8px; background:#ffffff06; }
.bank-work-actions { flex-shrink:0; display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:8px; }
.bank-accept-reason { grid-column:1/-1; color:#edcda0; font-size:12px; }
.bank-work-actions .mission-login { min-height:44px; width:100%; }
.bank-work-back { border:0; background:transparent; color:#accad3; font:inherit; font-size:12px; cursor:pointer; padding:8px; }
.bank-speaker { color:#83d9d0; font-size:13px; }
.bank-encounter-dialog p { margin:0; font-size:14px; line-height:1.65; }
.bank-dialogue-copy { display:block; width:100%; min-height:3.3em; padding:0; border:0; background:transparent; color:#e2f5f4; text-align:left; font:inherit; font-size:14px; line-height:1.65; cursor:pointer; }
.bank-service-choices { display:flex; flex-wrap:wrap; gap:8px; }
.bank-service-choices button { flex:1 1 100px; border:1px solid #83d9d055; border-radius:7px; background:#ffffff08; color:#e2f5f4; font:inherit; font-size:13px; min-height:42px; padding:8px; cursor:pointer; }
.bank-service-choices button[aria-expanded="true"] { border-color:#83d9d0; color:#83d9d0; background:#83d9d019; }
.bank-service-choices .admin-poster-button { flex:1 1 100%; }
.bank-account-card { display:grid; gap:10px; padding:14px; border:1px solid #83d9d055; border-radius:10px; background:#ffffff06; }
.bank-balance { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.bank-balance strong { font-size:20px; color:#83d9d0; }
.bank-work-heading { font-size:15px; margin:6px 0 0; }
.bank-mission-card { display:flex; flex-direction:column; align-items:flex-start; gap:8px; }
.bank-mission-card small { color:#adc2d0; }
.bank-work-card-person { grid-area:classification; width:100%; display:flex; align-items:center; gap:10px; min-width:0; }
.bank-work-card-person .bank-duty-avatar { flex:none; }
.bank-work-card-details { display:flex; flex-direction:column; align-items:flex-start; gap:5px; min-width:0; overflow-wrap:anywhere; }
.bank-mission-card .mission-login { align-self:flex-end; }
.world-facility { position:absolute; transform:translate(-50%,-50%); display:grid; justify-items:center; align-content:center; gap:0; border:0; background:transparent; color:#e2f5f4; padding:0; width:58px; height:48px; cursor:pointer; }
.world-facility:disabled { cursor:default; }
.world-facility-symbol { font-size:19px; color:#c5d6e0; line-height:1; }
.world-facility[data-place="administration"] .world-facility-symbol { color:#aabdf4; }
.world-facility[data-place="bank"] .world-facility-symbol { color:#ebc37b; }
.world-facility-label { position:absolute; top:calc(50% + 19px); font-size:11px; white-space:nowrap; text-shadow:0 1px 4px #071018; }
.world-facility:not(:disabled):hover .world-facility-symbol { color:#fff; }
.world-move-card { position:absolute; z-index:4; right:12px; bottom:16px; display:flex; flex-wrap:wrap; align-items:center; gap:7px; max-width:min(80%,320px); padding:10px; background:#152632; border:1px solid #83d9d055; border-radius:9px; font-size:12px; }
.world-move-card button,.world-location-error button { border:1px solid #83d9d055; border-radius:5px; color:#e2f5f4; background:#ffffff0c; cursor:pointer; padding:6px 9px; }
.world-move-card button:disabled { opacity:.5; cursor:wait; }
.world-location-error { position:absolute; right:12px; top:56px; color:#f3b8af; max-width:80%; padding:8px; background:#152632; font-size:12px; z-index:4; }
.world-legend-row { display:flex; align-items:center; gap:8px; min-height:16px; }
.world-legend-symbol { display:inline-grid; width:11px; height:11px; flex:0 0 11px; place-items:center; color:#c5d6e0; font-size:13px; line-height:1; }
.world-legend-symbol[data-place="administration"] { color:#aabdf4; }
.world-legend-symbol[data-place="bank"] { color:#ebc37b; }
@media (prefers-reduced-motion:reduce){.world-player{transition:none;}}
.world-marker-wrap { position:relative; z-index:1; }
.world-location-menu { position:absolute; bottom:calc(100% + 9px); left:50%; transform:translateX(-50%); display:flex; align-items:center; gap:5px; width:max-content; padding:6px; background:#152632; border:1px solid #83d9d066; border-radius:10px; box-shadow:0 6px 22px #0006; }
.world-location-menu::after { content:''; position:absolute; width:10px; height:10px; left:calc(50% - 5px); bottom:-6px; transform:rotate(45deg); background:#152632; border-right:1px solid #83d9d066; border-bottom:1px solid #83d9d066; }
.world-location-menu button { min-height:40px; padding:7px 12px; white-space:nowrap; border:0; background:#ffffff08; color:#e2f5f4; border-radius:6px; font:inherit; font-size:13px; cursor:pointer; }
.world-location-menu button:hover { background:#83d9d01b; color:#83d9d0; }
.world-location-menu .world-menu-close { min-width:40px; padding:4px; background:transparent; font-size:22px; }
.world-menu-enter-active,.world-menu-leave-active { transition:opacity .15s ease,transform .15s ease; }
.world-menu-enter-from,.world-menu-leave-to { opacity:0; transform:translate(-50%,5px); }
.world-character-marker { display:grid; justify-items:center; gap:8px; cursor:pointer; min-width:56px; min-height:44px; color:inherit; background:transparent; border:0; padding:8px; border-radius:8px; }
.world-character-marker:hover .world-location-dot { box-shadow:0 0 0 10px #83d9d02b; }
.world-legend { position:absolute; left:16px; bottom:16px; display:flex; flex-direction:column; align-items:flex-start; gap:5px; padding:8px 10px; font-size:12px; color:#b7c9d6; background:#111e2bdd; border:1px solid #83d9d033; border-radius:7px; }
.world-legend-dot { display:inline-block; width:11px; height:11px; flex:0 0 11px; border:2px solid #83d9d0; border-radius:50%; background:#83d9d044; box-shadow:0 0 0 3px #83d9d018; }
.world-character-marker,.world-desktop-marker { align-content:center; }
.world-location-dot { display:block; width:18px; height:18px; border:3px solid #83d9d0; border-radius:50%; background:#83d9d044; box-shadow:0 0 0 8px #83d9d018; margin-bottom:0; }
.world-location small { color:#9fb8c5; font-size:12px; }
.game-scroll { position:absolute; inset:0; z-index:1; background:#111e2b; min-height:0; overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:none; display:flex; flex-direction:column; gap:14px; padding:20px 16px 24px; }
.game-scroll.character-popup { inset: max(12px,6%) 10px; max-width:540px; margin:0 auto; border:1px solid #83d9d055; border-radius:15px; box-shadow:0 0 0 100vmax #07101899,0 16px 44px #0008; padding:0 12px 16px; background:#111e2b; }
.game-scroll.character-popup.region-inline-panel { position:static; inset:auto; width:100%; max-width:none; margin:0; padding:10px 0 0; border:0; border-radius:0; box-shadow:none; overflow:visible; background:transparent; gap:10px; }
.region-inline-panel .character-popup-toolbar { display:none; }
.character-popup-toolbar { position:sticky; top:0; z-index:2; display:flex; justify-content:flex-end; background:#111e2b; padding:6px 0 0; }
.character-popup-toolbar button { min-width:44px; min-height:44px; border:0; background:transparent; color:#e2f5f4; font-size:28px; cursor:pointer; border-radius:8px; }
.game-panel-enter-active,.game-panel-leave-active { transition:transform .24s ease,opacity .2s ease; }
.character-popup.game-panel-enter-from,.character-popup.game-panel-leave-to { transform:scale(.97); opacity:0; }
.game-panel-enter-from,.game-panel-leave-to { transform:translateY(100%); }
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .game-view { --desktop-info-width:min(440px,45%); }
 .game-view .world-view { left:0; transition:left .24s ease; }
 .game-view.desktop-panel-open .world-view { left:var(--desktop-info-width); }
 .character-popup:not([data-desktop-section="character"]) > [data-character-section="character"] { display:none; }
 .character-popup:not([data-desktop-section="upgrades"]) > [data-character-section="upgrades"] { display:none; }
 .character-popup:not([data-desktop-section="active"]) > [data-character-section="active"] { display:none; }
 .character-popup:not([data-desktop-section="notifications"]) > [data-character-section="notifications"] { display:none; }
 .character-popup:not([data-desktop-section="operations"]) > [data-character-section="operations"] { display:none; }
 .game-scroll.character-popup { inset:0 auto 0 0; width:var(--desktop-info-width); max-width:none; margin:0; border:0; border-right:1px solid #83d9d033; border-radius:0; box-shadow:none; }
 .character-popup.game-panel-enter-from,.character-popup.game-panel-leave-to { transform:translateX(-100%); opacity:0; }
}
@media (prefers-reduced-motion:reduce) { .game-view .world-view { transition:none; } }
@media (prefers-reduced-motion:reduce) { .game-panel-enter-active,.game-panel-leave-active,.world-menu-enter-active,.world-menu-leave-active { transition:none; } }
.game-scroll::-webkit-scrollbar { display:none; }
.game-scroll > * { flex-shrink:0; }

.status-heading,.mission-line { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.status-heading h2 { margin:0 0 10px; }
.character-form { display:grid; gap:10px; }
.character-form > label,.character-form legend { color:#b9c9d4; font-size:13px; font-weight:600; }
.character-form > input { border:1px solid #8daebc66; border-radius:7px; min-height:42px; padding:8px 10px; font:inherit; color:inherit; background:#111e2b; min-width:0; }
.character-form fieldset { display:flex; gap:22px; border:1px solid #8daebc40; border-radius:7px; padding:10px; margin:0; }
.character-form input[type=radio] { accent-color:#83d9d0; }
.character-stats { margin:0; }
.character-stats div { display:flex; align-items:center; justify-content:space-between; padding:12px 0; border-bottom:1px solid #ffffff12; }
.character-stats div:last-child { border:0; }
.character-stats dt { font-size:13px; color:#b9c9d4; }
.character-account { display:grid; gap:8px; margin-top:14px; padding-top:14px; border-top:1px solid #83d9d033; }
.character-account span { font-size:13px; color:#b7c9d6; overflow-wrap:anywhere; }
.character-logout { min-height:40px; border:1px solid #83d9d055; border-radius:7px; background:#ffffff08; color:#e2f5f4; font:inherit; cursor:pointer; }
.character-stats dd { margin:0; font-weight:650; overflow-wrap:anywhere; text-align:right; }
.home-info dd { display:flex; align-items:baseline; justify-content:flex-end; gap:6px; }
.home-retry { margin-left:4px; border:1px solid #83d9d077; border-radius:5px; padding:5px 8px; background:transparent; color:#83d9d0; cursor:pointer; }
.home-info small { font-size:12px; color:#b9c9d4; font-weight:400; }
.region-facility-button .region-facility-tag { float:right; margin-left:8px; }
.property-service-choices button:disabled { opacity:.6; cursor:not-allowed; }
.property-consult-region { display:flex; gap:8px; align-items:center; justify-content:space-between; font-size:12px; color:#b7c9d6; flex-wrap:wrap; }
.property-consult-roles { display:grid; grid-template-columns:minmax(0,1fr); gap:6px; }
.property-consult-roles button { display:flex; justify-content:space-between; align-items:center; gap:8px; min-height:38px; padding:6px 10px; text-align:left; border:1px solid #83d9d055; color:#e2f5f4; background:#ffffff08; border-radius:7px; font:inherit; font-size:13px; cursor:pointer; }
.property-consult-roles button:disabled { cursor:not-allowed; opacity:.65; }
.dev-tag { font-size:11px; line-height:1; padding:5px 8px; border:1px solid #e7bb6e66; color:#f6cf8a; border-radius:5px; white-space:nowrap; }
.game-section { border:1px solid #ffffff19; background:#152632; border-radius:10px; padding:14px; }
.game-section h2 { font-size:15px; margin:0 0 10px; }
.game-section h2 small { font-size:11px; color:#9fb8c5; font-weight:400; margin-left:5px; }
.mission-info { font-size:12px; color:#b9c9d4; line-height:1.5; }
.notification-list { list-style:none; padding:0; margin:0; }
.notification-list li { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:9px 0; border-bottom:1px solid #ffffff12; }
.notification-list li:last-child { border-bottom:0; }
.notification-title { min-width:0; display:flex; flex-direction:column; gap:3px; }
.notification-title strong { font-size:13px; font-weight:550; overflow-wrap:anywhere; }
.notification-kind { color:#83d9d0; font-size:11px; }
.notification-list time { color:#9fb8c5; font-size:11px; white-space:nowrap; font-variant-numeric:tabular-nums; }
.activity-ranking { list-style:none; margin:4px 0 0; padding:0; }
.activity-ranking li { display:grid; grid-template-columns:24px minmax(0,1fr) auto; align-items:center; gap:8px; padding:8px 0; border-bottom:1px solid #ffffff12; font-size:13px; }
.activity-ranking li:last-child { border:0; }
.rank-index { color:#9fb8c5; font-variant-numeric:tabular-nums; }
.rank-count { text-align:right; white-space:nowrap; }
.rank-count { font-weight:600; color:#83d9d0; }
.rank-stage { grid-column:2/-1; color:#f6cf8a; font-size:11px; }
.field-stage-label { color:#f6cf8a; font-size:11px; }
.game-empty,.game-notice { font-size:13px; color:#b9c9d4; margin:8px 0; }
.mission-card,.active-mission { border:1px solid #8daebc40; background:#192c39; padding:12px; border-radius:8px; }
.mission-card { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:7px; }
.mission-card strong,.active-mission strong { font-size:14px; font-weight:650; }
.mission-info { margin-top:4px; font-variant-numeric:tabular-nums; }
.mission-running { font-size:12px; color:#83d9d0; }
.active-mission + .active-mission { margin-top:8px; }
.active-mission progress { display:block; width:100%; height:8px; margin:10px 0; accent-color:#83d9d0; }
.mission-card button,.game-notice button { border:1px solid #83d9d077; border-radius:7px; min-height:38px; background:#83d9d0; color:#0e252c; padding:7px 13px; font:inherit; font-weight:650; flex-shrink:0; cursor:pointer; }
.mission-card button:disabled { opacity:.45; cursor:not-allowed; }
.mission-board-heading { align-items:center; margin-bottom:8px; }
.mission-board-heading h2 { margin:0; }
.mission-region { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:5px 10px; margin-bottom:8px; padding:7px 0; border-bottom:1px solid #ffffff12; font-size:12px; color:#b9c9d4; }
.mission-region > span { color:#83d9d0; }
.mission-movement-notice { margin:0; padding:10px 12px; border:1px solid #83d9d033; border-radius:8px; color:#b9c9d4; background:#83d9d00a; font-size:12px; line-height:1.5; }
.mission-auth-hint { display:block; color:#b9c9d4; font-size:12px; margin-bottom:8px; }
.mission-login { min-height:38px; padding:7px 12px; border-radius:7px; border:1px solid #83d9d0; background:#83d9d0; color:#0e252c; font:inherit; font-weight:650; cursor:pointer; flex-shrink:0; white-space:nowrap; }
.mission-login:disabled { opacity:.5; cursor:not-allowed; }
.mission-login-status { font-size:12px; color:#83d9d0; white-space:nowrap; flex-shrink:0; }
.npc-picked-card { border-color:#8daebc25; background:#192c39a0; }
.npc-picked-label { display:grid; place-items:center; min-height:38px; padding:7px 9px; border:1px solid #8daebc40; color:#9fb8c5; font-size:12px; font-weight:650; border-radius:7px; white-space:nowrap; flex-shrink:0; }
.shared-mission-card { display:grid; grid-template-columns:minmax(0,1fr) auto; grid-template-areas:"classification classification" "title action" "details details"; gap:5px 10px; padding:10px; }
.shared-mission-card > .mission-field { grid-area:classification; display:flex; align-items:center; flex-wrap:wrap; gap:4px 6px; font-size:11px; color:#9fb8c5; }
.mission-leaf { color:#d3e1e6; }
.mission-leaf::before { content:"·"; margin-right:6px; color:#7f9bab; }
.shared-mission-card > .mission-title { grid-area:title; min-width:0; color:#e2f5f4; line-height:1.4; overflow-wrap:anywhere; }
.shared-mission-card > button,.shared-mission-card > .npc-picked-label { grid-area:action; min-height:30px; padding:4px 9px; font-size:12px; }
.mission-details { grid-area:details; display:flex; align-items:center; justify-content:space-between; gap:4px 10px; flex-wrap:wrap; }
.mission-details .mission-info { margin:0; }
.mission-reward { color:#f6cf8a; font-size:12px; font-weight:650; white-space:nowrap; margin-left:auto; }
.mission-category { padding:2px 6px; border:1px solid #83d9d066; border-radius:4px; background:#83d9d01b; color:#a5eee6; font-weight:650; white-space:nowrap; }

/* The administration arrival is a civic season bulletin, separate from the bank encounter. */
.admin-scene-active { grid-template-columns:minmax(0,1fr); max-width:none; }
.admin-scene-active .desktop-game-sidebar { display:none; }
.admin-scene-active .world-view { visibility:hidden; pointer-events:none; }
.game-scroll.character-popup.admin-scene-panel { position:absolute; inset:0; width:100%; max-width:none; height:100%; min-height:0; margin:0; padding:0; border:0; border-radius:0; box-shadow:none; overflow:hidden; background:#172831; display:flex; flex-direction:column; gap:0; color:#f3f2eb; }
.admin-scene-toolbar { display:flex; align-items:center; justify-content:space-between; flex-shrink:0; gap:12px; padding:12px 16px; border-bottom:1px solid #ffffff1c; background:#14232f; }
.admin-scene-toolbar button { font:inherit; font-size:13px; color:#f3f2eb; background:#ffffff0b; border:1px solid #ffffff26; border-radius:6px; padding:10px 12px; cursor:pointer; }
.admin-scene-toolbar span { font-size:14px; letter-spacing:.04em; font-weight:600; }
.admin-scene-body { flex:1; min-height:0; overflow:auto; scrollbar-width:none; display:flex; flex-direction:column; align-items:center; padding:clamp(14px,3vw,32px); background:radial-gradient(ellipse at 50% 0%,#293f48,#14252e 70%); }
.admin-scene-body::-webkit-scrollbar { display:none; }
.admin-season-card { width:100%; max-width:790px; margin:auto 0; padding:0; text-align:center; display:flex; flex-direction:column; gap:clamp(10px,2vw,18px); }
.admin-season-heading span { color:#a8bfc2; font-size:12px; font-weight:650; letter-spacing:.14em; }
.admin-season-heading h2 { margin:5px 0 0; font-size:clamp(26px,4vw,42px); letter-spacing:-.04em; font-weight:700; color:#f3f2eb; }
.admin-season-poster { display:block; width:100%; height:auto; max-height:min(46vh,390px); object-fit:contain; background:#10222c; border:1px solid #9db6b658; border-radius:6px; box-shadow:0 10px 28px #0004; }
.admin-season-copy { text-align:left; max-width:640px; margin:0 auto; color:#d9e1df; font-size:clamp(14px,1.4vw,16px); line-height:1.65; }
.admin-season-copy p { margin:0 0 6px; }
.admin-season-next { width:100%; max-width:420px; align-self:center; padding:12px 18px; border:1px solid #c1d2ce; border-radius:6px; background:#d7e0da; color:#152a31; font:inherit; font-weight:650; cursor:pointer; }
.admin-season-next span { margin-left:8px; }
.admin-guide-placeholder h2 { margin:0; }
.admin-guide-placeholder p { color:#cbd8d5; }
@media all { .admin-season-poster { max-height:none; } .admin-scene-body { padding:14px; } .admin-season-heading h2 { font-size:28px; } }

.admin-lobby-card { display:flex; flex-direction:column; gap:12px; width:100%; max-width:900px; margin:auto 0; }
.admin-lobby-art { display:block; width:100%; height:auto; max-height:min(42vh,370px); object-fit:contain; background:#10222c; border:1px solid #9db6b658; border-radius:6px; }
.admin-lobby-back { align-self:center; min-height:38px; font:inherit; font-size:13px; border:none; background:transparent; color:#d7e0da; cursor:pointer; }
@media all {.admin-lobby-card{gap:9px}.admin-lobby-art{max-height:none}}

.admin-staff-space { width:100%; max-width:850px; display:flex; flex-direction:column; gap:12px; margin:auto 0; }
.admin-staff-heading { display:flex; align-items:center; justify-content:space-between; }
.admin-staff-heading h2 { margin:0; font-size:19px; font-weight:650; }
.admin-counter-art { width:100%; height:auto; display:block; object-fit:contain; max-height:min(53vh,430px); background:#14252e; border-radius:6px; }
.admin-counter-dialog { border:1px solid #a9c6ca42; background:#ffffff09; padding:13px; border-radius:7px; }
.admin-counter-dialog strong { font-size:18px; color:#f3f2eb; }
.admin-counter-dialog small { display:block; color:#b8ceca; font-size:12px; margin:4px 0; }
.admin-counter-dialog p { font-size:14px; line-height:1.5; margin:7px 0 0; }
.admin-staff-roster { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.admin-staff-card { display:grid; grid-template-columns:76px minmax(0,1fr) auto; align-items:center; gap:11px; padding:9px; text-align:left; color:#f3f2eb; font:inherit; background:#ffffff09; border:1px solid #a9c6ca42; border-radius:7px; cursor:pointer; }
.admin-staff-card img { width:76px; height:76px; border-radius:6px; object-fit:cover; }
.admin-staff-card strong { font-size:16px; }
.admin-staff-card small { display:block; color:#b8ceca; font-size:12px; margin-top:3px; }
.admin-staff-card p { font-size:12px; line-height:1.4; color:#d7e0da; margin:4px 0 0; }
@media all {.admin-staff-roster{grid-template-columns:1fr}.admin-counter-art{max-height:none}.admin-staff-space{margin:0}}
.admin-unlock-placeholder { width:100%; min-height:44px; text-align:center; background:#ffffff08; color:#e2f5f4; border-color:#83d9d055; }
.admin-name-form { display:grid; gap:10px; padding:12px; border:1px solid #a9c6ca42; border-radius:7px; background:#ffffff09; }
.admin-name-form label { color:#e5ece8; font-size:14px; }
.admin-name-form label strong { margin-left:8px; }
.admin-name-form input { border:1px solid #a9c6ca66; border-radius:6px; background:#13242e; color:#f3f2eb; padding:12px; font:inherit; font-size:16px; width:100%; }
.admin-name-form .mission-login { min-height:42px; }

 .admin-lobby-controls,.admin-encounter-content { display:flex; }
 /* Desktop facilities use the whole game scene, not a centered mobile-style card. */
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .admin-scene-toolbar { position:absolute; z-index:3; top:12px; left:12px; right:12px; padding:0; border:0; background:transparent; pointer-events:none; }
 .admin-scene-toolbar button,.admin-scene-toolbar span { pointer-events:auto; border:1px solid #ffffff38; border-radius:7px; padding:9px 13px; background:#101b29df; color:#fff; font:inherit; font-size:13px; letter-spacing:normal; }
 .admin-scene-toolbar button { min-height:40px; }
 .admin-scene-body { padding:0; align-items:stretch; }
 .admin-lobby-card,.admin-staff-space,.admin-season-card { width:100%; max-width:none; margin:0; }
 .admin-lobby-card,.admin-counter-scene { flex:1 1 auto; height:100%; min-height:0; position:relative; isolation:isolate; overflow:hidden; background:#14252e; }
 .admin-counter-scene { overflow-y:auto; scrollbar-width:none; }
 .admin-counter-scene > :not(.admin-counter-art) { flex-shrink:0; }
 .admin-lobby-card::before,.admin-counter-scene::before { content:''; position:absolute; inset:-20px; z-index:-1; background:var(--admin-scene-image) center/cover; filter:blur(20px) brightness(.57); }
 .admin-lobby-art,.admin-counter-scene .admin-counter-art { position:absolute; inset:0; width:100%; height:100%; max-height:none; object-fit:contain; object-position:center; border:0; border-radius:0; background:transparent; }
 .admin-lobby-card > :not(.admin-lobby-art),.admin-counter-scene > :not(.admin-counter-art) { position:relative; z-index:1; }
 .admin-lobby-card .admin-lobby-controls,.admin-staff-space .admin-encounter-content { display:flex; margin-top:auto; overflow:auto; scrollbar-width:none; flex-shrink:0; }
 .admin-staff-space.admin-counter-scene { padding:0; justify-content:flex-end; }
 .admin-encounter-content .admin-counter-dialog { padding:0; border:0; border-radius:0; background:transparent; }
 .admin-encounter-content .bank-speaker { color:#83d9d0; font-size:13px; }
 .admin-encounter-content .admin-counter-dialog .bank-dialogue-copy { margin-top:6px; }
 .admin-encounter-content .admin-staff-roster { grid-template-columns:minmax(0,1fr); }
 .admin-encounter-content .admin-staff-heading h2 { font-size:15px; }
 .admin-staff-space { padding:64px 16px 16px; flex:1 0 auto; }
 .admin-staff-space.admin-counter-scene { flex:1 1 auto; }
 .admin-counter-scene .admin-counter-dialog { margin-top:0; background:transparent; border-radius:0; }
 .admin-counter-scene .admin-name-form { background:#152833f2; }
 .admin-counter-scene .admin-lobby-back { background:#152833df; border-radius:6px; padding:6px 12px; }
 .admin-season-card { padding:64px 24px 16px; margin:auto 0; }
 .admin-season-poster { max-height:calc(100dvh - 280px); min-height:180px; border:0; box-shadow:none; background:transparent; }
 .admin-season-copy { max-width:none; }
 .admin-staff-roster { grid-template-columns:repeat(2,minmax(0,1fr)); }
}


/* Mobile uses the same image + dialogue layout as the bank. */
@media all {
 .admin-scene-toolbar.admin-overlay-toolbar { position:absolute; z-index:3; top:12px; left:12px; right:12px; padding:0; border:0; background:transparent; pointer-events:none; }
 .admin-overlay-toolbar button,.admin-overlay-toolbar span { pointer-events:auto; border:1px solid #ffffff38; border-radius:7px; padding:9px 13px; background:#101b29df; color:#fff; font:inherit; font-size:13px; letter-spacing:normal; }
 .admin-overlay-toolbar button { min-height:40px; }
 .admin-scene-body.admin-facility-view { padding:0; overflow:hidden; align-items:stretch; }
 .admin-facility-view .admin-lobby-card,.admin-facility-view .admin-counter-scene { flex:1 1 auto; height:100%; min-height:0; max-width:none; width:100%; margin:0; padding:0; position:relative; isolation:isolate; overflow:hidden; justify-content:flex-end; background:#101b29; }
 .admin-lobby-card::before,.admin-counter-scene::before { content:''; position:absolute; inset:-20px; z-index:-1; background:var(--admin-scene-image) center/cover; filter:blur(20px) brightness(.57); }
 .admin-facility-view .admin-lobby-art,.admin-facility-view .admin-counter-art { position:absolute; inset:0; top:clamp(40px,13%,112px); bottom:auto; height:min(66%,75vw); width:100%; max-height:none; object-fit:cover; object-position:center 37%; border:0; border-radius:0; background:transparent; }
 .admin-facility-view .admin-lobby-controls,.admin-facility-view .admin-encounter-content { display:flex; margin-top:auto; overflow:auto; scrollbar-width:none; flex-shrink:0; }
 .admin-encounter-content .admin-counter-dialog { padding:0; border:0; border-radius:0; background:transparent; }
 .admin-encounter-content .bank-speaker { color:#83d9d0; font-size:13px; }
 .admin-encounter-content .admin-staff-heading h2 { font-size:15px; }
 .admin-facility-view .admin-counter-scene.admin-choice-list { justify-content:flex-start; overflow-y:auto; overflow-x:hidden; padding-top:54px; scrollbar-width:none; }
 .admin-facility-view .admin-choice-list .admin-counter-art { position:relative; inset:auto; flex-shrink:0; width:100%; height:auto; aspect-ratio:3/2; object-fit:cover; }
 .admin-facility-view .admin-choice-list .admin-encounter-content { flex-shrink:0; margin:0; max-height:none; overflow:visible; }
}
@media (orientation:landscape) and (max-height:480px) and (pointer:coarse) {
 .admin-facility-view .admin-lobby-art,.admin-facility-view .admin-counter-art { top:0; height:100%; }
 .admin-facility-view .admin-choice-list .admin-counter-art { height:auto; }
}


/* PC region activity owns a persistent second column; facility content keeps its own form. */
.desktop-region-sidebar { display:none; }
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .basic-game.desktop-region-active { max-width:none; grid-template-columns:200px 220px minmax(0,1fr); }
 .basic-game.desktop-region-active .desktop-game-sidebar { display:flex; }
 .desktop-region-active .desktop-region-sidebar { display:flex; flex-direction:column; gap:12px; min-height:0; min-width:0; overflow-y:auto; padding:20px 14px; border-right:1px solid #83d9d022; background:#101b29; }
 .desktop-region-heading { display:flex; align-items:center; gap:10px; }
 .desktop-region-heading h2 { font-size:15px; margin:0; }
 .desktop-region-sidebar .region-current-name { font-size:11px; color:#b7c9d6; overflow-wrap:anywhere; }
 .desktop-region-menu { min-width:0; flex:1; min-height:0; display:flex; flex-direction:column; }
 .desktop-region-menu .region-activity-menu { max-width:none; width:100%; margin:0; padding:0; }
 .desktop-region-active .world-heading,.desktop-region-active .world-view .world-location-error { display:none; }
}

.desktop-facility-menu { display:flex; flex-direction:column; gap:8px; min-width:0; }
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .desktop-facility-menu-active .bank-scene-toolbar,.desktop-facility-menu-active .admin-scene-toolbar { display:none; }
 .desktop-facility-menu-active .bank-encounter-dialog:empty { display:none; }
 .desktop-staff-idle .bank-scene-body .bank-encounter-dialog { display:none; }
 .desktop-staff-consulting .bank-work-conversation .bank-duty-avatar { display:none; }


 .desktop-staff-large-art { position:absolute; inset:12px 0 22%; display:flex; align-items:center; justify-content:center; pointer-events:none; }
 .desktop-staff-large-art img { display:block; width:auto; height:min(90%,440px); max-width:90%; object-fit:contain; border:1px solid #83d9d044; border-radius:12px; box-shadow:0 10px 28px #0006; }
 .desktop-facility-menu-active .desktop-region-heading { gap:7px; }
 .desktop-facility-menu-active .desktop-region-heading h2 { font-size:13px; min-width:0; overflow-wrap:anywhere; }
 .desktop-facility-menu .bank-service-choices,.desktop-facility-menu .property-consult-roles { display:grid; grid-template-columns:minmax(0,1fr); width:100%; gap:8px; }
 .desktop-facility-menu .bank-service-choices button,.desktop-facility-menu .property-consult-roles button,.desktop-facility-menu > .mission-login,.desktop-facility-menu .admin-lobby-back { min-height:42px; width:100%; border:1px solid #83d9d055; border-radius:7px; background:#ffffff08; color:#e2f5f4; font:inherit; font-size:13px; padding:8px 12px; text-align:left; cursor:pointer; }
 .desktop-facility-menu .bank-service-choices button[aria-expanded="true"] { border-color:#83d9d0; color:#83d9d0; background:#83d9d019; }
 .desktop-facility-menu .admin-staff-heading { display:flex; flex-direction:column; align-items:stretch; gap:8px; }
 .desktop-facility-menu .admin-staff-heading h2 { font-size:13px; margin:0; }
 .desktop-facility-menu button:disabled { opacity:.5; cursor:not-allowed; }
 .desktop-staff-work-list { display:grid; gap:8px; min-width:0; }
 .desktop-staff-work-card { display:flex; flex-direction:column; align-items:flex-start; gap:5px; width:100%; min-width:0; padding:10px; border:1px solid #83d9d033; border-radius:8px; background:#ffffff08; color:#e2f5f4; font:inherit; text-align:left; cursor:pointer; overflow-wrap:anywhere; }
 .desktop-staff-work-card strong { font-size:13px; line-height:1.35; }
 .desktop-staff-work-card small { color:#adc2d0; font-size:11px; line-height:1.4; }
 .desktop-staff-work-card[aria-pressed="true"] { border-color:#83d9d0; background:#83d9d019; }
 .desktop-staff-work-card:disabled { opacity:.5; cursor:not-allowed; }
 .desktop-facility-menu-active .bank-work-actions .mission-login:last-child { grid-column:1/-1; }
}

/* A season/event notice is a single, reusable poster surface. */
.admin-poster-view .admin-season-card { width:100%; max-width:820px; margin:auto; padding:0; gap:12px; }
.admin-poster-sheet { position:relative; isolation:isolate; display:flex; flex-direction:column; justify-content:space-between; gap:clamp(30px,9vw,86px); min-height:clamp(390px,65vh,550px); overflow:hidden; padding:clamp(18px,3vw,34px); border:1px solid #b4c4be66; border-radius:6px; background:#142630; box-shadow:0 12px 36px #0005; }
.admin-poster-sheet .admin-season-poster { position:absolute; inset:0; width:100%; height:100%; min-height:0; max-height:none; object-fit:cover; object-position:center; border:0; border-radius:0; background:transparent; box-shadow:none; z-index:-2; }
.admin-poster-sheet::before { content:""; position:absolute; inset:0; z-index:-1; background:linear-gradient(180deg,#09161de8 0%,#09161d70 28%,#09161d00 44%,#09161d70 67%,#09161df4 100%); }
.admin-poster-sheet .admin-season-heading { text-align:left; text-shadow:0 2px 9px #0008; }
.admin-poster-sheet .admin-season-heading span { color:#cae1dd; letter-spacing:.16em; }
.admin-poster-sheet .admin-season-heading h2 { color:#fff9e8; line-height:1.16; font-size:clamp(26px,4vw,46px); }
.admin-poster-sheet .admin-season-copy { max-width:640px; width:100%; margin:0; color:#f2f4ef; line-height:1.55; text-shadow:0 1px 5px #000; }
.admin-poster-sheet .admin-season-copy p:last-child { margin-bottom:0; }
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .admin-scene-body.admin-poster-view { padding:16px 24px; align-items:center; }
 .admin-poster-view .admin-season-card { max-width:820px; padding:0; flex:1 1 auto; min-height:0; margin:0 auto; }
 .admin-poster-view .admin-season-next { flex:none; }
 .admin-poster-sheet { flex:1 1 auto; min-height:0; gap:18px; padding:clamp(16px,3vh,30px); }
}
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .admin-scene-body.admin-poster-view { overflow:hidden; }
}
@media all {
 .admin-poster-view .admin-season-card { margin:auto 0; }
 .admin-poster-sheet .admin-season-copy { font-size:13px; }
}


/* Keep desktop consultation over the original full-width facility scene. */
.desktop-staff-scene,.desktop-staff-scene-frame { display:contents; }
.desktop-staff-character-layer { display:none; }
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .desktop-staff-character-layer { position:absolute; inset:0; width:100%; height:100%; display:block; object-fit:contain; object-position:center; pointer-events:none; }
}
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .desktop-staff-consulting .bank-scene-body .bank-encounter-dialog { position:relative; align-self:center; width:min(780px,calc(100% - 32px)); min-width:0; max-height:45%; margin:0 0 16px; overflow:auto; border-radius:12px; padding:12px 16px; gap:8px; word-break:keep-all; overflow-wrap:anywhere; }
 .desktop-staff-consulting .bank-work-conversation { display:flex; flex-direction:column; align-items:stretch; gap:10px; }
 .desktop-staff-consulting .bank-work-speaker { align-items:flex-start; text-align:left; }
 .desktop-staff-consulting .bank-dialogue-copy { font-size:14px; line-height:1.65; min-height:0; }
 .desktop-staff-consulting .bank-service-detail { max-height:none; overflow:visible; }
 .desktop-staff-consulting .bank-mission-card { margin-top:0; gap:6px; }
 .desktop-staff-consulting .bank-work-actions { grid-template-columns:1fr; }
 .desktop-staff-active .bank-work-conversation .bank-duty-avatar { display:none; }
 .desktop-staff-active .bank-scene-body .bank-encounter-dialog { position:relative; align-self:center; width:min(780px,calc(100% - 32px)); min-width:0; max-height:45%; margin:0 0 16px; overflow:auto; border-radius:12px; padding:12px 16px; gap:8px; word-break:keep-all; overflow-wrap:anywhere; }
 .desktop-staff-active .bank-work-conversation { display:flex; flex-direction:column; align-items:stretch; gap:5px; }
 .desktop-staff-active .bank-work-speaker { align-items:flex-start; text-align:left; }
 .desktop-staff-active .bank-dialogue-copy { font-size:14px; line-height:1.65; min-height:0; }
 .desktop-staff-active .bank-service-detail { max-height:none; overflow:visible; }
}

/* PC customer property consultation: independent scene and listing workspace, not staff duty. */
.property-listings-panel { display:none; }
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .bank-encounter.property-consult-desktop { display:grid; grid-template-columns:minmax(0,1.1fr) minmax(280px,.9fr); grid-template-rows:minmax(0,1fr); gap:0; padding:0; }
 .property-consult-desktop .desktop-staff-scene { display:block; position:relative; min-width:0; min-height:0; grid-area:1/1; overflow:hidden; }
 .property-consult-desktop .desktop-staff-scene-frame { display:block; position:absolute; inset:0; }
 .property-consult-desktop .bank-encounter-art,.property-consult-desktop .property-consult-character { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center; }
 .property-consult-desktop .bank-encounter-dialog { grid-area:1/1; align-self:end; justify-self:center; width:calc(100% - 24px); max-height:42%; margin:0 12px 12px; padding:12px 14px; border-radius:10px; overflow:auto; }
 .property-consult-desktop .bank-work-conversation { display:flex; flex-direction:column; align-items:stretch; gap:6px; }
 .property-consult-desktop .bank-work-speaker { align-items:flex-start; text-align:left; }
 .property-consult-desktop .bank-duty-avatar { display:none; }
 .property-listings-panel { grid-area:1/2; z-index:2; display:flex; flex-direction:column; min-width:0; min-height:0; overflow:auto; scrollbar-width:none; gap:10px; padding:14px clamp(12px,1.5vw,20px); background:#101b29; border-left:1px solid #83d9d033; }
 .property-listings-heading { display:flex; justify-content:space-between; align-items:center; gap:8px; }
 .property-listings-heading h2,.property-listings-empty h3,.property-listings-detail h3 { margin:0; }
 .property-listings-heading h2 { font-size:20px; }
 .property-listings-heading small,.property-listings-empty p,.property-listings-detail p { color:#b7c9d6; font-size:12px; line-height:1.5; }
 .property-listings-types,.property-listings-detail { border:1px solid #83d9d033; background:#ffffff05; padding:12px; border-radius:9px; display:grid; gap:8px; }
 .property-type-tags { display:flex; gap:6px; flex-wrap:wrap; }
 .property-type-tags span,.property-type-tags button { padding:6px 9px; border:1px solid #83d9d044; border-radius:6px; font:inherit; font-size:12px; color:#dcecee; }
 .property-type-tags button { display:flex; gap:5px; align-items:center; background:#ffffff08; cursor:pointer; }
 .property-type-tags button[aria-pressed='true'] { border-color:#83d9d0; background:#83d9d020; color:#9deddf; }
 .property-type-tags button:disabled { opacity:.45; cursor:not-allowed; }
 .property-type-tags button small { font-size:10px; color:#adc2d0; }
 .property-listings-empty { flex:1; min-height:116px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; gap:8px; border:1px dashed #83d9d044; border-radius:9px; padding:16px; }
 .property-listings-empty h3,.property-listings-detail h3 { font-size:15px; }
 .property-listings-detail p,.property-listings-empty p { margin:0; }
 .property-listings-detail dl { margin:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
 .property-listings-detail dl div { display:flex; justify-content:space-between; gap:6px; font-size:12px; color:#b7c9d6; }
 .property-listings-detail dd { margin:0; color:#e2f5f4; }
}
@media not all { /* Legacy PC-only presentation intentionally disabled. */
 .property-sample-list { display:grid; align-content:start; gap:6px; min-height:0; flex:1 0 auto; }
 .property-sample-card { display:grid; grid-template-columns:clamp(72px,8vw,108px) minmax(0,1fr); gap:9px; border:1px solid #83d9d055; border-radius:9px; padding:5px; background:#ffffff08; font:inherit; color:#e2f5f4; text-align:left; cursor:pointer; }
 .property-sample-card[aria-pressed="true"] { border-color:#83d9d0; background:#83d9d012; }
 .property-sample-card img { width:100%; height:clamp(52px,9vh,70px); display:block; object-fit:cover; border-radius:6px; }
 .property-sample-card div { display:flex; flex-direction:column; justify-content:center; gap:2px; min-width:0; font-size:12px; }
 .property-sample-card small,.property-sample-card span { color:#b7c9d6; font-size:12px; }
 .property-listings-detail { flex:0 0 auto; }
 .property-detail-heading { display:flex; justify-content:space-between; align-items:center; gap:8px; }
 .property-detail-back { background:#ffffff08; color:#cde9e7; border:1px solid #83d9d055; border-radius:6px; padding:5px 9px; font:inherit; font-size:12px; cursor:pointer; }
 .property-detail-image { display:block; width:100%; height:clamp(100px,25vh,230px); object-fit:contain; border-radius:6px; background:#0b1521; }
 .property-listings-panel::-webkit-scrollbar { display:none; }
 .property-listings-detail dd { text-align:right; overflow-wrap:anywhere; }
 .property-listings-detail .property-options-detail { grid-column:1/-1; }
 .property-listings-detail .mission-login { min-height:36px; opacity:.5; cursor:not-allowed; }
 .property-sample-card:disabled { opacity:.48; cursor:not-allowed; }
 .property-contract-button { min-height:36px; color:#101b29; background:#83d9d0; border:0; border-radius:6px; font:inherit; font-weight:700; cursor:pointer; }
 .property-contract-button:disabled { opacity:.45; cursor:not-allowed; }
 .property-signature { display:grid; gap:5px; color:#cde9e7; font-size:12px; }
 .property-signature input { min-width:0; background:#101b29; border:1px solid #83d9d055; border-radius:6px; color:#e2f5f4; padding:8px; font:inherit; }
}
.basic-game { max-width:560px; grid-template-columns:minmax(0,1fr); }
.game-entry-pending .game-scroll.character-popup { inset:0; width:100%; max-width:none; border:0; border-radius:0; box-shadow:none; padding:20px 16px; }
.game-entry-pending .character-popup-toolbar:empty { display:none; }
.region-facility-button:disabled { cursor:not-allowed; opacity:.62; }
.region-personal-button:disabled { cursor:not-allowed; opacity:.62; }
.region-personal-button .region-facility-tag { float:right; margin-left:8px; }
/* The activity menu itself is the sole outer frame; preserve individual content cards. */
.region-inline-panel > .game-section { border:0; border-radius:0; background:transparent; padding:0 4px 12px; }
.game-section[aria-label="스토리"] { border:0; background:transparent; padding:0 4px 12px; }
.story-entry-card { display:grid; gap:12px; font-size:14px; line-height:1.6; }
.story-entry-card h3,.story-entry-card p { margin:0; }
.story-zero-card { border-bottom:1px solid #83d9d033; margin-bottom:12px; padding-bottom:12px; }
.story-entry-npc { display:flex; justify-content:space-between; align-items:center; border:1px solid #83d9d044; border-radius:8px; padding:10px 12px; }
.story-entry-npc span { font-size:12px; color:#a9bdc8; }
.story-entry-heading { display:flex; align-items:center; justify-content:space-between; gap:10px; }
.story-entry-title { display:flex; align-items:center; flex-wrap:wrap; gap:8px; min-width:0; }
.story-entry-toggle { flex-shrink:0; min-height:36px; border:1px solid #83d9d055; border-radius:7px; background:#ffffff08; color:inherit; font:inherit; font-size:12px; padding:6px 10px; cursor:pointer; }
.story-entry-details { display:grid; gap:12px; }
.story-character-title { font-size:14px; padding-top:6px; border-top:1px solid #83d9d033; }
.story-character-complete { display:grid; gap:8px; }
</style>
