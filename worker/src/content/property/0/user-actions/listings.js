// One shared price rule for listing display and authoritative lease signing.
export const STUDIO_BASE_RATES=Object.freeze({depositPerM2:150,rentPerM2:5})
export const STUDIO_REGION_RATES=Object.freeze({}) // Future region-specific adjustments.
export const studioRatesForRegion=regionCode=>Object.hasOwn(STUDIO_REGION_RATES,regionCode)?STUDIO_REGION_RATES[regionCode]:STUDIO_BASE_RATES
export function studioPrice(areaM2,regionCode){
 const rates=studioRatesForRegion(regionCode)
 return {depositM:areaM2*rates.depositPerM2,priceM:areaM2*rates.rentPerM2}
}
const studioListing=listing=>Object.freeze({...listing,...studioPrice(listing.areaM2)})
export const propertySampleListings=Object.freeze({
 commercial:Object.freeze([Object.freeze({id:'sample-commercial-001',title:'1층 근린 상가',type:'상가',areaM2:42,priceM:120000,priceLabel:'매매가',transaction:'매매',image:'property-sample-shop.webp',location:'현재 상담 지역 · 가상 위치'})]),
 housing:Object.freeze([
  studioListing({id:'sample-housing-001',title:'채광 좋은 원룸',type:'원룸',areaM2:24,priceLabel:'월세',transaction:'임대',optionType:'가구 미포함',imageKey:'studio-01',location:'현재 상담 지역 · 가상 위치'}),
  studioListing({id:'sample-housing-002',title:'실속형 원룸',type:'원룸',areaM2:16,priceLabel:'월세',transaction:'임대',optionType:'가구 미포함',imageKey:'studio-02',location:'현재 상담 지역 · 가상 위치'}),
  studioListing({id:'sample-housing-003',title:'코너 창이 있는 원룸',type:'원룸',areaM2:22,priceLabel:'월세',transaction:'임대',optionType:'가구 미포함',imageKey:'studio-03',location:'현재 상담 지역 · 가상 위치'}),
  studioListing({id:'sample-housing-004',title:'바로 입주 가능한 원룸',type:'원룸',areaM2:20,priceLabel:'월세',transaction:'임대',optionType:'풀옵션',options:['침대','책상','냉장고','세탁기','에어컨'],imageKey:'studio-04',location:'현재 상담 지역 · 가상 위치'}),
  studioListing({id:'sample-housing-005',title:'넓은 풀옵션 원룸',type:'원룸',areaM2:28,priceLabel:'월세',transaction:'임대',optionType:'풀옵션',options:['침대','식탁','옷장','냉장고','세탁기','에어컨'],imageKey:'studio-05',location:'현재 상담 지역 · 가상 위치'})
 ])
})

export function propertyListingsForRegion(regionCode){
 if(studioRatesForRegion(regionCode)===STUDIO_BASE_RATES)return propertySampleListings
 return {...propertySampleListings,housing:propertySampleListings.housing.map(listing=>({...listing,...studioPrice(listing.areaM2,regionCode)}))}
}
