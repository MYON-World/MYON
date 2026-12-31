// Regional display overrides can hide unavailable transport fields later.
export const TRANSPORT_FIELDS=Object.freeze([
 Object.freeze({id:'road',name:'도로'}),
 Object.freeze({id:'rail',name:'철도'}),
 Object.freeze({id:'air',name:'항공'}),
 Object.freeze({id:'sea',name:'해운'})
])
const regionalFields=Object.freeze({})
export function transportFieldsForRegion(regionCode){
 const enabled=Object.hasOwn(regionalFields,regionCode)?regionalFields[regionCode]:null
 return enabled?TRANSPORT_FIELDS.filter(field=>enabled.includes(field.id)):TRANSPORT_FIELDS
}
