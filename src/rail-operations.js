import { TRAINS } from './rail-demo-data.js'
import { makeRailRoute, sampleRailRoute, railSpriteForHeading, wrapDistance } from './rail-demo-route.js'
import { RAIL_TEST_ROUTES } from './rail-test-routes.js'

const names={
 'ktx-eum':{0:'선두차',54:'팬터그래프차',108:'객차',162:'팬터그래프차 2',243:'후미차'},
 e5:{0:'선두차',54:'팬터그래프차',108:'객차',135:'그린차',162:'팬터그래프차 2',243:'후미차'},
 ice3:{0:'선두차',30:'팬터그래프차',60:'식당차',90:'객차',120:'팬터그래프차 2',150:'후미차'}
}
export const MAX_TEST_CARS=20
export const VEHICLE_CATALOG=TRAINS.flatMap(train=>[...new Set(train.rows)].map(row=>({
 id:train.id+':'+row,trainId:train.id,row,name:train.name+' '+(names[train.id]?.[row]||'차량')
})))
export const VEHICLES_BY_ID=new Map(VEHICLE_CATALOG.map(v=>[v.id,v]))
export const TRAINS_BY_ID=new Map(TRAINS.map(t=>[t.id,t]))
export function fixedFormation(trainId,units=1){
 const train=TRAINS_BY_ID.get(trainId)
 if(!train||![1,2].includes(units))return []
 return Array.from({length:units},()=>train.rows.map(row=>trainId+':'+row)).flat()
}
export function validFormation(cars){
 return Array.isArray(cars)&&cars.length>=1&&cars.length<=MAX_TEST_CARS&&cars.every(id=>VEHICLES_BY_ID.has(id))
}
export function compileOperationRoute(def){
 const route=makeRailRoute(def.points)
 const stops=def.stops.map(stop=>{
  const s=route.segments[stop.segment]
  return {name:stop.name,distance:s.start+s.length*stop.ratio}
 }).sort((a,b)=>a.distance-b.distance)
 const phases=[]
 let time=0
 const dwellMs=5500,speed=100 // projected route units per second; demonstration only
 for(let i=0;i<stops.length;i++){
  const station=stops[i],next=stops[(i+1)%stops.length]
  const distance=wrapDistance(next.distance-station.distance,route.total)
  phases.push({kind:'dwell',start:time,duration:dwellMs,station,next,distance:0});time+=dwellMs
  const duration=distance/speed*1000
  phases.push({kind:'move',start:time,duration,station,next,distance});time+=duration
 }
 return {...route,id:def.id,name:def.name,type:def.type,points:def.points,stops,phases,cycleMs:time}
}
export const OPERATION_ROUTES=RAIL_TEST_ROUTES.map(compileOperationRoute)
export const ROUTES_BY_ID=new Map(OPERATION_ROUTES.map(route=>[route.id,route]))
export function operationAt(route,elapsedMs){
 const elapsed=Math.max(0,elapsedMs)
 const cycle=Math.floor(elapsed/route.cycleMs)
 const t=elapsed%route.cycleMs
 const phase=route.phases.find(p=>t<p.start+p.duration)||route.phases.at(-1)
 const phaseProgress=(t-phase.start)/phase.duration
 const fraction=phase.kind==='move'?phaseProgress:0
 const head=wrapDistance(phase.station.distance+phase.distance*fraction,route.total)
 return {head,cycle,kind:phase.kind,station:phase.station.name,next:phase.next.name,
   phaseProgress,stationIndex:route.stops.indexOf(phase.station),distanceInLeg:phase.distance*fraction,
   remainingSeconds:Math.max(0,Math.ceil((phase.start+phase.duration-t)/1000)),
   progress:Math.floor(t/route.cycleMs*100)}
}
export function operationCarPositions(cars,head,route,spacing=40){
 return cars.map((id,index)=>{
  const vehicle=VEHICLES_BY_ID.get(id),train=TRAINS_BY_ID.get(vehicle.trainId)
  const pos=sampleRailRoute(head-index*spacing,1,route)
  const sprite=railSpriteForHeading({...train,rows:[vehicle.row]},0,pos.heading)
  return {...pos,sprite,trainId:vehicle.trainId,index}
 })
}
