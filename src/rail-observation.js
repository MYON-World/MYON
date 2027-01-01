import { TRAINS } from './rail-demo-data.js'
import { fixedFormation,VEHICLES_BY_ID,TRAINS_BY_ID } from './rail-operations.js'
import { railSpriteForHeading } from './rail-demo-route.js'
import { directionalSprite } from './rail-sprite-directions.js'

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

// Measure the original visible pixels once per sprite. Transparent margins do
// not contribute to length or the common bottom alignment of a consist.
export function opaqueSpriteBounds(rgba,width,height){
 let minX=width,minY=height,maxX=-1,maxY=-1
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(rgba[(y*width+x)*4+3]<=16)continue
  minX=Math.min(minX,x);maxX=Math.max(maxX,x)
  minY=Math.min(minY,y);maxY=Math.max(maxY,y)
 }
 return maxX<0?{left:0,top:0,width,height}:{left:minX,top:minY,width:maxX-minX+1,height:maxY-minY+1}
}
export function horizontalParts(cars,direction,metrics){
 // NML graphic selection and physical car order are separate. Reverse travel
 // changes the leading end; the canvas left-to-right consist remains unchanged.
 const physical=cars.map((id,index)=>({id,index}))
 const ordered=direction===1?physical:[...physical].reverse()
 return ordered.map(({id,index})=>{
  const vehicle=VEHICLES_BY_ID.get(id),train=TRAINS_BY_ID.get(vehicle.trainId)
  const forward=directionalSprite(train,vehicle.row,1)
  const backward=directionalSprite(train,vehicle.row,-1)
  const f=metrics.get(id+':forward')||{left:0,top:0,width:forward.w,height:forward.h}
  const r=metrics.get(id+':reverse')||{left:0,top:0,width:backward.w,height:backward.h}
  const sprite=direction===1?forward:backward,bound=direction===1?f:r
  return {id,physicalIndex:index,trainId:train.id,slotWidth:Math.max(f.width,r.width),
   crop:{x:sprite.x+bound.left,y:sprite.y+bound.top,w:bound.width,h:bound.height}}
 })
}
export function consistSpan(parts,scale){
 return parts.reduce((n,p)=>n+(p.slotWidth??p.crop.w)*scale,0)
}
export function fitActualConsist(parts,width=VIEW_WIDTH,preferred=2.1){
 return Math.min(preferred,(width-64)/consistSpan(parts,1))
}
export function alignedConsist(parts,direction,baseline,scale,headEdge=null,width=VIEW_WIDTH){
 const span=consistSpan(parts,scale)
 let cursor=headEdge??width/2+direction*span/2
 return parts.map(part=>{
  const slot=(part.slotWidth??part.crop.w)*scale,w=part.crop.w*scale,h=part.crop.h*scale
  const slotX=direction===1?cursor-slot:cursor,x=slotX+(slot-w)/2,y=baseline-h
  cursor-=direction*slot
  // Equal physical slots keep the train from shifting when direction changes.
  return {...part,x:Math.round(x),y:Math.round(y),w:Math.round(x+w)-Math.round(x),h:Math.round(baseline)-Math.round(y)}
 })
}
export function passingActualEdge(direction,fraction,span,width=VIEW_WIDTH){
 return direction===1?-16+fraction*(width+span+32):width+16-fraction*(width+span+32)
}

// Source pixels are shown at a fixed integer magnification, regardless of
// the viewing direction or number of vehicles. The editor can scroll instead.
export const FIXED_TRAIN_SCALE=2
export function formationCanvasWidth(parts,width=VIEW_WIDTH){
 return Math.max(width,Math.ceil(consistSpan(parts,FIXED_TRAIN_SCALE)+64))
}
