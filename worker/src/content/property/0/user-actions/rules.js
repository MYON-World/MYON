// 부동산 0단계 유저 행동: 최초 한 번 제공되는 기본 거주지.
// 임무 수행과 무관하며 1단계 거래 기능은 아직 활성화하지 않는다.
export const PROPERTY_STAGE_RULES=Object.freeze({
 starterHousing:Object.freeze({stage:0,areaM2:16,oneTime:true,saleable:false}),
 transactions:Object.freeze({stage:1,enabled:false})
})
export const STARTER_HOME_AREA_M2=PROPERTY_STAGE_RULES.starterHousing.areaM2
