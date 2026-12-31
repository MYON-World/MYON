// Shared field identifiers for consultation, staff work and future regional listings.
export const PROPERTY_RECEPTION_ROLE=Object.freeze({id:'reception',slot:0,gender:'female',imageKey:'property-reception',profile:'property-reception.webp',greeting:'어서 오세요. 어떤 매물을 찾으세요?',intro:'접수된 계약 자료를 정리해 주세요.',name:'종합',duty:Object.freeze({fieldId:'brokerage',title:'계약 지원',minutes:180})})
export const PROPERTY_CONSULT_ROLES=Object.freeze([
 Object.freeze({id:'housing',slot:1,gender:'female',imageKey:'property-housing',profile:'property-housing.webp',greeting:'안녕하세요. 어떤 주거 공간을 찾고 계세요?',intro:'주거 매물의 면적과 조건을 확인해 주세요.',name:'주거',types:['원룸','오피스텔','아파트','단독주택','다가구주택','빌라'],duty:Object.freeze({fieldId:'brokerage',title:'매물 상담',minutes:60})}),
 Object.freeze({id:'commercial',slot:2,gender:'female',imageKey:'property-commercial',profile:'property-commercial.webp',greeting:'어서 오세요. 어떤 상가를 찾으시나요?',intro:'상가 매물의 위치와 이용 조건을 정리해 주세요.',name:'상가',types:['상가','매장','상가건물','쇼핑몰'],duty:Object.freeze({fieldId:'commercial-property',title:'상가 매물 상담',minutes:180})}),
 Object.freeze({id:'office',slot:3,gender:'male',imageKey:'property-office',profile:'property-office.webp',greeting:'안녕하세요. 어떤 사무실을 원하시나요?',intro:'사무실 임대 자료를 확인해 주세요.',name:'사무실',types:['사무실','업무용 건물','사옥'],duty:Object.freeze({fieldId:'commercial-property',title:'사무실 임대 지원',minutes:240})}),
 Object.freeze({id:'industry',slot:4,gender:'male',imageKey:'property-industry',profile:'property-industry.webp',greeting:'공장이나 물류 공간을 찾고 계신가요?',intro:'산업·물류 매물 정보를 조사해 주세요.',name:'산업·물류',types:['공장','창고','물류센터','지식산업센터'],duty:Object.freeze({fieldId:'industrial-property',title:'산업·물류 매물 조사',minutes:240})}),
 Object.freeze({id:'land',slot:5,gender:'male',imageKey:'property-land',profile:'property-land.webp',greeting:'안녕하세요. 어떤 토지를 알아보시나요?',intro:'토지의 현황과 이용 가능 정보를 정리해 주세요.',name:'토지',types:['주거용 토지','상업용 토지','산업용 토지'],duty:Object.freeze({fieldId:'land-management',title:'토지 현황 조사',minutes:240})})
])
export const PROPERTY_WORK_ROLES=Object.freeze([PROPERTY_RECEPTION_ROLE,...PROPERTY_CONSULT_ROLES])

export const propertyDutyFor=(mission)=>PROPERTY_WORK_ROLES.find(role=>role.duty.fieldId===mission.fieldId&&role.duty.title===mission.title)||null
