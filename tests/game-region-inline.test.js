import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const catalog=await readFile(new URL('../worker/src/content/property/0/user-actions/listings.js',import.meta.url),'utf8')
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('mobile regional activity renders ordinary activity panels inline, except dedicated bank and administration scenes',()=>{
 assert.match(ui,/inlineRegionPanel=computed\(\(\)=>isRegionPage\.value&&!desktopLayout\.value\)/)
 assert.match(ui,/<Teleport defer :to="regionPanelTarget" :disabled="!inlineActivityPanel">/)
 assert.match(ui,/regionPanelTarget=computed\(\(\)=>gameViewScope\+\(inlineRegionPanel\.value\?' #region-inline-'\+panelTab\.value/)
 assert.match(ui,/visitRegionFacility\(group\.place\)[^>]*>[^<]*(?:<span[^>]*>(?:개발 중|베타 서비스|잠김)<\/span>)*<\/button>\s*<div :id="'region-inline-'\+group\.place"/)
 assert.match(ui,/toggleRegionPersonal\('character'\)[^>]*>캐릭터[\s\S]*?<\/button>\s*<div id="region-inline-character"/)
 assert.match(ui,/:inert="bankSceneActive\|\|adminSceneActive\|\|propertySceneActive\|\|\(!desktopLayout&&!inlineRegionPanel&&gameTab!=='world'\)"/)
 assert.match(ui,/inlineActivityPanel=computed\(\(\)=>inlineRegionPanel\.value&&!bankSceneActive\.value&&!adminSceneActive\.value&&!propertySceneActive\.value\)/)
 assert.match(ui,/\.game-scroll\.character-popup\.region-inline-panel \{ position:static;[^}]*box-shadow:none/)
 assert.match(ui,/function toggleRegionGroup\(id\)\{if\(locationBusy\.value\)return;if\(gameTab\.value!=='world'\)closeGamePanel\(\)/)
})

test('administration arrival reads the account season record and can revisit the poster',()=>{
 assert.match(ui,/adminSceneActive=computed\(\(\)=>isRegionPage\.value&&gameTab\.value==='facility'&&panelTab\.value==='administration'\)/)
 assert.match(ui,/watch\(adminSceneActive,open=>\{if\(open\)void loadAdminSeason\(\)/)
 assert.match(ui,/adminIntroOpen\.value=!adminSeasonSeen\.value/)
 assert.match(ui,/props\.api\('\/api\/game-admin-season'/)
 assert.match(ui,/JSON\.stringify\(\{seasonId:adminSeason\.id\}\)/)
 assert.match(ui,/<article v-else-if="adminIntroOpen" class="admin-season-card">/)
 assert.match(ui,/:src="adminPosterUrl"/)
 assert.match(ui,/@click="continueAdminSeason" :disabled="adminSeasonSaving"/)
 assert.match(ui,/@click="adminIntroOpen=true">시즌 포스터/)
})

test('administration guide has two distinct destinations and can return',()=>{
 for(const id of ['civil','staff'])assert.match(ui,new RegExp("id:'"+id+"'"))
 assert.match(ui,/:src="adminLobbyUrl"/)
 assert.match(ui,/@click="chooseAdminArea\(area\)"/)
 assert.match(ui,/@click="returnAdminLobby">← 로비/)
 assert.doesNotMatch(ui,/id:'(?:information|registration|wiki)'/)
 assert.match(ui,/class="admin-poster-button" @click="adminIntroOpen=true">시즌 포스터/)
 assert.match(ui,/watch\(adminSceneActive,open=>\{if\(open\)adminArea\.value=''\}\)/)
})

test('single-facility regions are direct entries without redundant category toggles',()=>{
 assert.match(ui,/<div class="region-submenu region-facility-direct">\s*<button[^>]*@click="visitRegionFacility\(group\.place\)"/)
 assert.doesNotMatch(ui,/@click="toggleRegionGroup\(group\.id\)"/)
})

test('administration counter selection is fixed by chosen staff identity, not random',()=>{
 assert.match(ui,/function selectAdminCounter\(person\)\{adminCounterNpcId\.value=person\.npc\.npcId\}/)
 assert.match(ui,/@click="selectAdminCounter\(person\)"/)
 assert.match(ui,/adminCounterPerson=computed\(\(\)=>adminStaffDisplay\.value\.find\(x=>x\.npc\.npcId===adminCounterNpcId\.value\)/)
})

test('desktop region shares the original activity menu in a persistent second sidebar',()=>{
 assert.match(ui,/<aside v-show="desktopLayout&&isRegionPage" class="desktop-region-sidebar"/)
 assert.match(ui,/<Teleport defer :to="desktopRegionMenuTarget\|\|\'body\'" :disabled="!desktopLayout\|\|!isRegionPage\|\|!desktopRegionMenuTarget">/)
 assert.match(ui,/<div v-show="!desktopFacilitySidebarActive" ref="desktopRegionMenuTarget" class="desktop-region-menu">/)
 assert.doesNotMatch(ui,/to="#desktop-region-menu"/)
 assert.equal((ui.match(/v-for="group in regionGroups"/g)||[]).length,1)
 assert.match(ui,/\.basic-game\.desktop-region-active \{ max-width:none; grid-template-columns:200px 220px minmax\(0,1fr\);/)
 assert.match(ui,/\.basic-game\.desktop-region-active \.desktop-game-sidebar \{ display:flex;/)
 assert.match(ui,/if\(desktopLayout.value&&gameTab.value==='facility'\)\{\s*if\(panelTab.value===id\)return\s*await closeWorldPanel\(\);if\(gameTab.value!=='world'\)return/)
})

test('PC facility selection replaces the regional sidebar header and docks the original facility navigation',()=>{
 assert.match(ui,/desktopFacilitySidebarActive=computed\(\(\)=>desktopLayout.value&&isRegionPage.value&&gameTab.value==='facility'&&\['bank','administration','property'\]/)
 assert.match(ui,/v-if="desktopFacilitySidebarActive" ref="desktopFacilityBack"[^>]*@click="closeWorldPanel">← 지역 활동/)
 assert.match(ui,/desktopFacilitySidebarActive\?desktopFacilityName:'지역 활동'/)
 assert.match(ui,/<div v-show="desktopFacilitySidebarActive" ref="desktopFacilityMenuTarget" class="desktop-facility-menu">/)
 for(const [start,end,button] of [
  ['v-if="panelTab===\'bank\'','v-else-if="panelTab===\'property\'',"@click=\"toggleBankService('account')\""],
  ['v-else-if="panelTab===\'property\'','v-else-if="adminWorkSceneActive','@click="togglePropertyConsult"'],
  ['v-else-if="adminLobbySceneActive','v-else-if="panelTab===\'administration\'','@click="chooseAdminArea(area)"']
 ]){
  const scene=ui.slice(ui.indexOf(start),ui.indexOf(end,ui.indexOf(start)+1))
  assert.ok(scene.includes('desktopFacilityMenuTarget'),start)
  assert.ok(scene.includes(button),button)
 }
 assert.match(ui,/:disabled="!desktopFacilitySidebarActive\|\|!desktopFacilityMenuTarget"/)
 assert.match(ui,/\.desktop-facility-menu-active \.bank-scene-toolbar,\.desktop-facility-menu-active \.admin-scene-toolbar \{ display:none;/)
})

test('all PC employee work uses one portrait-free sidebar card list; mobile retains its original cards',()=>{
 assert.match(ui,/const desktopStaffMenu=computed\(\(\)=>\{\s*if\(!desktopFacilitySidebarActive.value\)return null/)
 for(const [prefix,offers] of [['bank','bankOffers'],['admin','adminWorkOffers'],['property','propertyWorkOffers']]){
  assert.ok(ui.includes("desktopWorkCards("+offers+".value,"+prefix+"FacilityWork.value"))
  assert.ok(ui.includes('<template v-else-if="!desktopFacilitySidebarActive"><article v-for="mission in '+offers+'"'))
 }
 const start=ui.indexOf('class="desktop-staff-work-list"')
 const menu=ui.slice(start,ui.indexOf('</div>',start))
 assert.match(menu,/v-for="mission in desktopStaffMenu.offers"/)
 assert.match(menu,/@click="desktopStaffMenu.select\(mission\)"/)
 assert.match(menu,/:aria-pressed="desktopStaffMenu.selectedId===mission.id"/)
 assert.doesNotMatch(menu,/<img|bank-duty-avatar/)
 assert.match(ui,/\.desktop-staff-work-card\[aria-pressed="true"\]/)
 assert.equal((ui.match(/v-if="!desktopFacilitySidebarActive" type="button" class="bank-work-back"/g)||[]).length,3)
})

test('active PC facility work keeps other staff cards visible but locked; reopening loads them too',()=>{
 assert.match(ui,/locked:assigned.length>0/)
 assert.match(ui,/work.npcId===m.npc\?\.npcId/)
 assert.match(ui,/:disabled="desktopStaffMenu.locked\|\|!mission.npc/)
 for(const prefix of ['bank','admin','property']){
  assert.ok(ui.includes('(desktopLayout.value||!'+prefix+'FacilityWork.value.length))void load'))
  assert.ok(ui.includes('(desktopLayout.value||!'+prefix+'FacilityWork.value.length))await load'))
 }
})

test('PC civil counter places the existing role cards in the same sidebar form, without portraits or duplicate mobile list',()=>{
 const start=ui.indexOf('class="desktop-staff-work-list" aria-label="민원 업무 선택"')
 assert.ok(start>0)
 const menu=ui.slice(start,ui.indexOf('</div>',start))
 assert.match(menu,/class="desktop-staff-work-card"/)
 assert.match(menu,/person.variant.role/)
 assert.match(menu,/person.npc.name/)
 assert.match(menu,/@click="selectAdminCounter\(person\)"/)
 assert.match(menu,/:disabled="adminRenameBusy\|\|adminStaffLoading"/)
 assert.doesNotMatch(menu,/<img/)
 assert.match(ui,/v-else-if="adminArea==='civil'&&!desktopFacilitySidebarActive"\s*>\s*<div class="admin-staff-roster"/)
 assert.match(ui,/v-else-if="adminArea==='civil'&&adminCounterPerson"/)
})

test('season poster is a single lobby choice below the two facility areas, not a civil counter action',()=>{
 const start=ui.indexOf('v-else-if="adminLobbySceneActive&&')
 const lobby=ui.slice(start,ui.indexOf('</section>',start))
 assert.match(lobby,/chooseAdminArea\(area\)[\s\S]*?class="admin-poster-button" @click="adminIntroOpen=true">시즌 포스터/)
 assert.equal((ui.match(/class="admin-poster-button"/g)||[]).length,1)
 assert.doesNotMatch(ui,/시즌 안내 다시 보기/)
 assert.match(ui,/\.bank-service-choices \.admin-poster-button \{ flex:1 1 100%;/)
 assert.match(ui,/if\(adminSeasonSeen.value\)\{adminIntroOpen.value=false;return\}/)
})

test('season poster groups title, original art and story into one responsive notice surface',()=>{
 const start=ui.indexOf('class="admin-poster-sheet"'),end=ui.indexOf('@click="continueAdminSeason"',start)
 assert.ok(start>0&&end>start)
 const sheet=ui.slice(start,end)
 assert.match(sheet,/:src="adminPosterUrl"/)
 assert.match(sheet,/adminSeason.title/)
 assert.match(sheet,/v-for="paragraph in adminSeason.story"/)
 assert.match(ui,/\.admin-poster-sheet \.admin-season-poster \{ position:absolute; inset:0;/)
 assert.match(ui,/\.admin-scene-body.admin-poster-view \{ overflow:hidden; \}/)
 assert.match(ui,/\.admin-poster-view \.admin-season-card \{[^}]*flex:1 1 auto; min-height:0;/)
})

test('PC poster return navigation uses the sidebar while mobile retains the continue button and seen record',()=>{
 const start=ui.indexOf('v-else-if="adminIntroOpen" class="admin-season-card"')
 const poster=ui.slice(start,ui.indexOf('</article>',start))
 assert.match(poster,/<Teleport defer :to="desktopFacilityMenuTarget\|\|'body'" :disabled="!desktopFacilitySidebarActive\|\|!desktopFacilityMenuTarget">/)
 assert.match(poster,/:class="desktopFacilitySidebarActive\?'admin-lobby-back':'admin-season-next'" @click="continueAdminSeason"/)
 assert.match(poster,/desktopFacilitySidebarActive\?'← 로비':'행정센터 둘러보기'/)
 assert.match(ui,/if\(adminSeasonSeen.value\)\{adminIntroOpen.value=false;return\}/)
})

test('PC staff workspace keeps the scene clear until a conversation or active work exists',()=>{
 assert.match(ui,/const desktopStaffIdle=computed\(\(\)=>\{/)
 assert.match(ui,/if\(!menu\|\|menu.selectedId\|\|menu.locked\|\|acceptError.value\)return false/)
 assert.match(ui,/'desktop-staff-idle':desktopStaffIdle/)
 assert.match(ui,/\.desktop-staff-idle \.bank-scene-body \.bank-encounter-dialog \{ display:none; \}/)
 assert.match(ui,/v-if="desktopStaffIdle&&!desktopStaffMenu.offers.length" class="game-empty" role="status"/)
})

test('desktop bank consultation uses a fixed office background and retains the assigned transparent staff layer during progress',async()=>{
 assert.match(ui,/const bankStaffOfficeLayers=Object.freeze\(\{/)
 for(const key of ['bank-female','bank-female-bob','bank-male','bank-male-glasses','bank-male-crop','bank-female-pony']){
  const filename=key+'-waist-layer.webp'
  assert.ok(ui.includes("'"+key+"':'"+filename+"'"))
  const art=await readFile(new URL('../public/assets/scenes/'+filename,import.meta.url))
  assert.equal(art.toString('ascii',0,4),'RIFF');assert.equal(art.toString('ascii',8,12),'WEBP')
  assert.equal(art.toString('ascii',12,16),'VP8X');assert.ok(art[20]&0x10,'transparent alpha flag')
 }
 assert.match(ui,/const bankStaffLayerUrl=computed/)
 assert.match(ui,/!desktopLayout.value\|\|bankService.value!=='missions'/)
 assert.match(ui,/const work=bankFacilityWork.value\[0\]\|\|bankWorkReceipt.value;const art=bankStaffVariant\(work\?\.npcImageKey\|\|selectedBankMission.value\?\.npc\?\.imageKey\)/)
 assert.match(ui,/if\(bankService.value==='missions'\)return import.meta.env.BASE_URL\+'assets\/scenes\/'\+\(desktopLayout.value\?'bank-workroom-hd.png':'bank-workroom.webp'\)/)
 assert.match(ui,/v-if="bankStaffLayerUrl" class="desktop-staff-character-layer" :src="bankStaffLayerUrl"/)
 assert.match(ui,/const adminStaffSceneUrl=computed\(\(\)=>adminWorkroomUrl.value\)/)
 assert.match(ui,/const adminStaffLayerUrl=computed/)
 for(const key of ['admin-registration','admin-civil','admin-regional','admin-records']){
  const filename=key+'-waist-layer.webp'
  assert.ok(ui.includes("'"+key+"':'"+filename+"'"))
  const art=await readFile(new URL('../public/assets/scenes/'+filename,import.meta.url))
  assert.equal(art.toString('ascii',8,12),'WEBP');assert.equal(art.toString('ascii',12,16),'VP8X');assert.ok(art[20]&0x10,'transparent alpha flag')
 }
 assert.match(ui,/v-if="adminStaffLayerUrl" class="desktop-staff-character-layer" :src="adminStaffLayerUrl"/)
 assert.match(ui,/desktopLayout.value\?adminStaffVariant\(adminFacilityWork.value\[0\]\?\.npcImageKey\|\|selectedAdminMission.value\?\.npc\?\.imageKey\)/)
 assert.match(ui,/:src="adminStaffSceneUrl"/)
 assert.match(ui,/propertyService.value==='staff'\?\(desktopLayout.value\?'property-workroom-hd.webp':'property-workroom.webp'\)/)
 assert.match(ui,/const propertyStaffLayerUrl=computed/)
 assert.match(ui,/const work=propertyFacilityWork.value\[0\]\|\|propertyWorkReceipt.value;const key=work\?\.npcImageKey/)
 assert.match(ui,/v-if="propertyStaffLayerUrl" class="desktop-staff-character-layer" :src="propertyStaffLayerUrl"/)
 assert.doesNotMatch(ui,/propertyLargeStaffProfile/)
 for(const key of ['property-reception','property-housing','property-commercial','property-office','property-industry','property-land']){
  const filename=key+'-waist-layer.webp';assert.ok(ui.includes("'"+key+"':'"+filename+"'"))
  const art=await readFile(new URL('../public/assets/scenes/'+filename,import.meta.url))
  assert.equal(art.toString('ascii',8,12),'WEBP');assert.equal(art.toString('ascii',12,16),'VP8X');assert.ok(art[20]&0x10,'transparent alpha flag')
 }
 assert.match(ui,/const desktopStaffConsulting=computed\(\(\)=>!!desktopStaffMenu.value\?\.selectedId&&!desktopStaffMenu.value.locked\)/)
 assert.match(ui,/\.desktop-staff-consulting \.bank-work-conversation \.bank-duty-avatar \{ display:none;/)
 assert.match(ui,/\.desktop-staff-active \.bank-work-conversation \.bank-duty-avatar \{ display:none;/)
 assert.match(ui,/const desktopStaffActive=computed\(\(\)=>!!desktopStaffMenu.value\?\.locked\)/)
})
test('PC staff consultation keeps the navigation sidebar intact and overlays the full scene at lower right',()=>{
 assert.doesNotMatch(ui,/desktopStaffConsultTarget/)
 assert.match(ui,/\.desktop-staff-consulting \.bank-scene-body \.bank-encounter-dialog \{ position:relative; align-self:center; width:min\(780px,calc\(100% - 32px\)\)/)
 assert.doesNotMatch(ui,/\.desktop-staff-consulting \.bank-scene-body \.bank-encounter \{ display:grid/)
 assert.match(ui,/\.desktop-staff-scene,\.desktop-staff-scene-frame \{ display:contents; \}/)
})

test('background staff board refresh keeps existing cards visually stable and still prevents overlapping work',()=>{
 assert.match(ui,/v-for="mission in desktopStaffMenu.offers" :key="mission.npc\?\.npcId\|\|mission.id"/)
 assert.match(ui,/:disabled="desktopStaffMenu.locked\|\|!mission.npc\|\|acceptBusy\|\|desktopStaffMenu.waitingForStaff"/)
 assert.doesNotMatch(ui,/:disabled="desktopStaffMenu.locked[^"]*desktopStaffMenu.loading"/)
 assert.match(ui,/adminStaffLoading.value&&!adminStaff.value.length/)
})

test('desktop property customer consultation provides its own split listing workspace without fake listings or modifying facility work',()=>{assert.ok(ui.includes("'property-consult-desktop':desktopLayout&&propertyService==='consult'&&!!selectedPropertyConsult"));assert.ok(ui.includes('const propertyConsultLayerUrl=computed'));assert.ok(ui.includes('class="property-listings-panel" aria-label="지역 매물 목록"'));assert.ok(ui.includes('등록된 매물 없음'));assert.ok(ui.includes('v-else-if="!desktopLayout" class="property-consult-roles"'));assert.ok(ui.includes('.bank-encounter.property-consult-desktop { display:grid;'));assert.ok(ui.includes('propertyStaffLayerUrl'))})

test('studio lease is enabled while commercial transactions remain locked',async()=>{assert.ok(catalog.includes("id:'sample-commercial-001'"));assert.ok(catalog.includes("id:'sample-housing-001'"));assert.ok(ui.includes('propertyListingsForRegion(character.value.startRegionCode)[selectedPropertyConsult.value?.id]'));assert.ok(ui.includes('const propertyStudioImagePool=Object.freeze'));assert.ok(ui.includes('v-for="sample in currentPropertySamples"'));assert.ok(ui.includes('class="property-sample-card"'));assert.ok(ui.includes('화면 확인용 가상 매물입니다.'));assert.ok(ui.includes('disabled>계약 준비 중'));const image=await readFile(new URL('../public/assets/scenes/property-sample-shop.webp',import.meta.url));assert.equal(image.toString('ascii',8,12),'WEBP');const housing=await readFile(new URL('../public/assets/scenes/property-sample-studio.webp',import.meta.url));assert.equal(housing.toString('ascii',8,12),'WEBP')})

test('housing filter opens only the studio category and displays a sample only after selection',()=>{assert.ok(ui.includes('const propertyTypeSelection=ref'));assert.ok(ui.includes("type!=='원룸'"));assert.ok(ui.includes('selectPropertyType(type)'));assert.ok(ui.includes("propertyTypeSelection.value==='원룸'"));assert.ok(ui.includes('매물 유형을 선택해 주세요'));assert.ok(ui.includes('잠김'))})

test('five reusable studio images support distinct empty and full-option sample listings',async()=>{for(const filename of ['property-sample-studio.webp','property-sample-studio-02.webp','property-sample-studio-03.webp','property-sample-studio-full-04.webp','property-sample-studio-full-05.webp']){assert.ok(ui.includes(filename));const art=await readFile(new URL('../public/assets/scenes/'+filename,import.meta.url));assert.equal(art.toString('ascii',8,12),'WEBP')}for(let i=1;i<=5;i++)assert.ok(catalog.includes('sample-housing-00'+i));assert.ok(catalog.includes("optionType:'가구 미포함'"));assert.ok(catalog.includes("optionType:'풀옵션'"))})


test('desktop samples open details only after clicking an item and return to the compact list',()=>{assert.ok(ui.includes('currentPropertySamples.length&&!selectedPropertySample'));assert.ok(ui.includes('v-if="selectedPropertySample" class="property-listings-detail"'));assert.ok(ui.includes('@click="propertySampleSelection=sample.id"'));assert.ok(ui.includes(`@click="propertySampleSelection=''"`));assert.ok(!ui.includes('propertySampleSelection.value=propertySampleListings.housing[0].id'));assert.ok(!ui.includes('max-height:min(42vh,360px)'));assert.ok(ui.includes('.property-detail-image'))})

test('studio lease opens an explicit signed contract and uses server receipt',()=>{assert.ok(ui.includes("propertyLeaseStep.value='contract'"));assert.ok(ui.includes('서명 및 계약 확정'));assert.ok(ui.includes("props.api('/api/game-property-lease',{method:'POST'"));assert.ok(ui.includes('await Promise.all([loadCharacter(),loadBankAccount()])'));assert.ok(ui.includes('계약 완료'))})


test('rental display uses human-readable unit number without changing property identity',()=>{assert.ok(ui.includes("label+' '+home.number+'호'"));assert.ok(ui.includes('원룸 {{propertyLeaseState.lease.unitNumber}}호'));assert.ok(!ui.includes("String(propertyLeaseState.lease.unitNumber).padStart(6,'0')"))})


test('transport is a named regional entry for the unchanged bank template, with no new facility transactions',()=>{assert.ok(ui.includes("id:'transport',label:'교통',place:'transport'"));assert.ok(ui.includes("if(id==='transport')id='bank'"));assert.ok(ui.includes("entryId==='transport'){desktopSection.value='transport'"));assert.ok(ui.includes('class="dev-tag region-facility-tag">개발 중'));assert.ok(ui.includes('class="dev-tag region-facility-tag">베타 서비스'));assert.ok(ui.includes("panelTab==='bank'&&arrivedFacility?.id==='bank'"))})


test('transport entry changes only its facility sidebar title, leaving the bank title intact',()=>{assert.ok(ui.includes("desktopSection.value==='transport'?'교통':panelTab.value==='administration'"));assert.ok(ui.includes("transport:'교통',bank:'은행 업무'"))})


test('transport category layer opens the same bank template without modifying the bank entry',()=>{assert.ok(ui.includes("desktopSection==='transport'&&!transportField"));assert.ok(ui.includes('v-for="field in transportFields"'));assert.ok(ui.includes('@click="chooseTransportField(field.id)"'));assert.ok(ui.includes('@click="returnTransportFields"'));assert.ok(ui.includes('@click="toggleBankService(\'account\')">계좌 확인'));assert.ok(ui.includes('@click="toggleBankService(\'missions\')"'))})

test('five activity facilities are locked without removing the original menus, and saved views cannot reopen them',()=>{
 assert.match(ui,/const LOCKED_ACTIVITY_PLACES=new Set\(\['transport','property','home','bank','administration','character','missions'\]\)/)
 assert.match(ui,/:disabled="isActivityLocked\(group\.place\)\|\|locationBusy\|\|desktopRegionNavigationBusy"/)
 assert.match(ui,/v-if="isActivityLocked\(group\.place\)" class="dev-tag region-facility-tag">잠김/)
 assert.match(ui,/async function visitRegionFacility\(id\)\{\s*if\(isActivityLocked\(id\)\)return/)
 assert.match(ui,/if\(view\.gameTab==='facility'&&isActivityLocked\(view\.panelTab\)\)/)
 assert.match(ui,/toggleRegionPersonal\('missions'\)/)
 assert.match(ui,/toggleRegionPersonal\('character'\)/)
})


test('open inline activity content shares one outer frame instead of nesting a section border',()=>{
 assert.ok(ui.includes('.region-inline-panel > .game-section { border:0; border-radius:0; background:transparent; padding:0 4px 12px; }'))
 assert.ok(ui.includes('.region-menu-group,.region-mobile-controls { border:1px solid'))
 assert.match(ui,/\.mission-card[^{}]*\{[^}]*border:/)
})
