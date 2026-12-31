// Shared field identifiers for consultation, staff work and future regional listings.
export const PROPERTY_RECEPTION_ROLE=Object.freeze({id:'reception',name:'종합',duty:Object.freeze({fieldId:'brokerage',title:'계약 지원',minutes:180})})
export const PROPERTY_CONSULT_ROLES=Object.freeze([
 Object.freeze({id:'housing',name:'주거',types:['원룸','오피스텔','아파트','단독주택','다가구주택','빌라'],duty:Object.freeze({fieldId:'brokerage',title:'매물 상담',minutes:60})}),
 Object.freeze({id:'commercial',name:'상가',types:['상가','매장','상가건물','쇼핑몰'],duty:Object.freeze({fieldId:'commercial-property',title:'상가 매물 상담',minutes:180})}),
 Object.freeze({id:'office',name:'사무실',types:['사무실','업무용 건물','사옥'],duty:Object.freeze({fieldId:'commercial-property',title:'사무실 임대 지원',minutes:240})}),
 Object.freeze({id:'industry',name:'산업·물류',types:['공장','창고','물류센터','지식산업센터'],duty:Object.freeze({fieldId:null,title:'산업·물류 매물 조사',minutes:240,planned:true})}),
 Object.freeze({id:'land',name:'토지',types:['주거용 토지','상업용 토지','산업용 토지'],duty:Object.freeze({fieldId:'land-management',title:'토지 현황 조사',minutes:240})})
])
export const PROPERTY_WORK_ROLES=Object.freeze([PROPERTY_RECEPTION_ROLE,...PROPERTY_CONSULT_ROLES])
