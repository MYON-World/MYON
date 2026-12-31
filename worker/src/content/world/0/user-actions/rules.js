// RION 0: schematic local facilities; no geographic coordinates or real travel distances.
export const LOCAL_WORLD_PLACES=Object.freeze([
 Object.freeze({id:'home',name:'원룸',x:50,y:50,symbol:'■'}),
 Object.freeze({id:'administration',name:'행정센터',x:24,y:38,symbol:'◆'}),
 Object.freeze({id:'bank',name:'은행',x:76,y:38,symbol:'▲'}),
 Object.freeze({id:'property',name:'부동산',x:50,y:72,symbol:'●'})
])
export const LOCAL_WORLD_MOVE_MS=30000 // provisional stage-0 gameplay time, not a measured distance
export const localWorldPlace=id=>LOCAL_WORLD_PLACES.find(place=>place.id===id)
export function localWorldLocation(row,regionCode,nowMs){
 if(!row||row.regionCode!==regionCode||!localWorldPlace(row.placeId))return {regionCode,placeId:'home',movement:null,version:0}
 const valid=localWorldPlace(row.targetId)&&Number.isFinite(row.startedAtMs)&&Number.isFinite(row.arrivesAtMs)&&row.arrivesAtMs>row.startedAtMs
 if(!valid)return {regionCode,placeId:row.placeId,movement:null,version:row.version}
 if(nowMs>=row.arrivesAtMs)return {regionCode,placeId:row.targetId,movement:null,version:row.version}
 return {regionCode,placeId:row.placeId,movement:{targetId:row.targetId,startedAtMs:row.startedAtMs,arrivesAtMs:row.arrivesAtMs},version:row.version}
}
export function localWorldPosition(location,nowMs){
 const from=localWorldPlace(location?.placeId)||localWorldPlace('home')
 const to=localWorldPlace(location?.movement?.targetId)
 if(!to||!Number.isFinite(nowMs))return from
 const {startedAtMs,arrivesAtMs}=location.movement
 const progress=Math.max(0,Math.min(1,(nowMs-startedAtMs)/(arrivesAtMs-startedAtMs)))
 return {x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress}
}
export function localWorldDisplay(location,nowMs){
 if(location?.movement&&Number.isFinite(nowMs)&&nowMs>=location.movement.arrivesAtMs)
  return {...location,placeId:location.movement.targetId,movement:null}
 return location
}
