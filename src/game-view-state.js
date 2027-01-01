import {TRANSPORT_FIELDS} from './transport-fields.js'
const facilityIds=['home','bank','administration','property']
const personalIds=['story','npc','character','missions','upgrades','active','notifications','operations']
const groupIds=['','personal','living','administration','finance','property','transport']
export const adminAreaNames=Object.freeze({'종합 안내':'information','민원 창구':'civil','분야 등록':'registration','위키 자료실':'wiki','직원 업무 공간':'staff'})
export function normalizeGameView(view){
 if(!view||typeof view!=='object')return null
 const worldPage=view.worldPage==='region'?'region':'world'
 const gameTab=['world','story','npc','character','missions','facility'].includes(view.gameTab)?view.gameTab:'world'
 const panelTab=gameTab==='facility'&&facilityIds.includes(view.panelTab)?view.panelTab:gameTab==='missions'?'missions':gameTab==='story'?'story':gameTab==='npc'?'npc':'character'
 if(gameTab==='facility'&&!facilityIds.includes(view.panelTab))return null
 return {...view,worldPage,gameTab,panelTab,desktopSection:(gameTab==='facility'?(panelTab==='bank'&&view.desktopSection==='transport'?'transport':panelTab):personalIds.includes(view.desktopSection)?view.desktopSection:panelTab),regionGroup:groupIds.includes(view.regionGroup)?view.regionGroup:'',transportField:panelTab==='bank'&&view.desktopSection==='transport'&&TRANSPORT_FIELDS.some(field=>field.id===view.transportField)?view.transportField:'',adminArea:['information','registration','wiki'].includes(view.adminArea)?'civil':['civil','staff'].includes(view.adminArea)?view.adminArea:'',bankService:['account','missions'].includes(view.bankService)?view.bankService:'',propertyService:['consult','staff'].includes(view.propertyService)?view.propertyService:'',propertyConsultRoleId:view.propertyService==='consult'&&['housing','commercial','office','industry','land'].includes(view.propertyConsultRoleId)?view.propertyConsultRoleId:'',propertyWorkRoleId:view.propertyService==='staff'&&['reception','housing','commercial','office','industry','land'].includes(view.propertyWorkRoleId)?view.propertyWorkRoleId:''}
}
export function readLegacyGameView(host){
 const root=host?.querySelector('.basic-game')
 if(!root)return null
 const panel=root.querySelector('.game-scroll.character-popup')
 const section=panel?.dataset.desktopSection||'character'
 const panelOpen=!!panel&&panel.style.display!=='none'
 const facilitySection=section==='transport'?'bank':section
 const gameTab=panelOpen?(facilityIds.includes(facilitySection)?'facility':section==='missions'?'missions':section==='story'?'story':section==='npc'?'npc':'character'):'world'
 const group=root.querySelector('.region-group-toggle[aria-expanded="true"]')?.textContent||''
 const regionGroup=group.includes('생활')?'living':group.includes('행정')?'administration':group.includes('금융')?'finance':group?'personal':''
 const isBank=gameTab==='facility'&&facilitySection==='bank'
 const bankWork=isBank&&!!root.querySelector('.bank-work-conversation')
 const bankAccount=isBank&&[...root.querySelectorAll('.bank-service-choices button')].some(b=>b.getAttribute('aria-expanded')==='true'&&b.textContent.includes('계좌 확인'))
 return normalizeGameView({worldPage:root.querySelector('.region-activity-menu')?'region':'world',gameTab,panelTab:gameTab==='facility'?facilitySection:section,desktopSection:section,regionGroup,accountRequired:host.querySelector('[data-myon-signed-in]')?.dataset.myonSignedIn==='true',adminIntro:!!root.querySelector('.admin-season-poster'),adminArea:adminAreaNames[root.querySelector('.admin-guide-placeholder h2')?.textContent?.trim()]||'',bankService:bankWork?'missions':bankAccount?'account':'',bankName:isBank&&!bankWork?root.querySelector('.bank-speaker')?.textContent?.trim():'',bankImage:isBank&&!bankWork?root.querySelector('.bank-encounter-art')?.getAttribute('src')?.split('?')[0].split('/').pop():''})
}
