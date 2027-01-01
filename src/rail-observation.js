import { TRAINS } from './rail-demo-data.js'
import { fixedFormation,VEHICLES_BY_ID,TRAINS_BY_ID } from './rail-operations.js'
import { railSpriteForHeading } from './rail-demo-route.js'

// A line-side camera observes only the active train and a nearby train.
// The underlying route can be arbitrarily long; no map tiles are loaded here.
export const VIEW_WIDTH=640
export function observationFrame(state,primaryId,width=VIEW_WIDTH){
 const direction=state.stationIndex%2===0?1:-1
 const p=state.phaseProgress
 const station=state.kind==='dwell'?{name:state.station,x:width/2}:
  p<.22?{name:state.station,x:width/2-direction*(p/.22)*(width/2+280)}:
  p>.78?{name:state.next,x:width/2+direction*((1-p)/.22)*(width/2+280)}:null
 const candidates=TRAINS.filter(t=>t.id!==primaryId)
 const other=candidates[(state.cycle+state.stationIndex+(state.kind==='dwell'?0:1))%candidates.length]
 const start=state.kind==='dwell' ? .04 : .22,end=state.kind==='dwell' ? .96 : .78
 const visible=p>=start&&p<=end
 const traffic=visible?{name:other.name,cars:fixedFormation(other.id),direction:-direction,
  fraction:(p-start)/(end-start),kind:state.kind==='dwell'?'통과':'교행'}:null
 return {direction,station,traffic,offset:direction*state.distanceInLeg*2.1}
}
export function observerConsist(cars,direction,headX,baseline,scale){
 const step=30.5*scale
 return cars.map((id,index)=>{
  const vehicle=VEHICLES_BY_ID.get(id),train=TRAINS_BY_ID.get(vehicle.trainId)
  const sprite=railSpriteForHeading({...train,rows:[vehicle.row]},0,direction===1?2:6)
  // Horizontal sprites share a common centre instead of using direction-specific
  // left/right offsets, keeping couplers visually close across train families.
  return {trainId:vehicle.trainId,sprite,x:headX-direction*index*step-sprite.w*scale/2,y:baseline+sprite.oy*scale,scale}
 })
}
export function fitConsist(cars,width=VIEW_WIDTH,preferred=1.75){
 return Math.min(preferred,(width-88)/(32*cars.length))
}
export function centredHead(cars,direction,scale,width=VIEW_WIDTH){
 return width/2+direction*(cars.length-1)*30.5*scale/2
}
export function passingHead(traffic,scale,width=VIEW_WIDTH){
 const length=traffic.cars.length*30.5*scale
 return traffic.direction===1?-30+traffic.fraction*(width+length+60):width+30-traffic.fraction*(width+length+60)
}
