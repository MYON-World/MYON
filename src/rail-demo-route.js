// Test route in 2D sprite space. A vertical pixel represents twice the
// horizontal distance, matching the projection of the existing DTS sprites.
export const ROUTE_POINTS=Object.freeze([
 [115,60],[525,60],[600,97.5],[600,218],[525,255.5],[115,255.5],[40,218],[40,97.5]
].map(p=>Object.freeze(p)))
export function makeRailRoute(points=ROUTE_POINTS){
 let total=0
 const segments=points.map((a,i)=>{
  const b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1]
  const length=Math.hypot(dx,dy*2)
  if(length<=0)throw new Error('Route segment must have length')
  const heading=(Math.round(Math.atan2(dx,-dy*2)/(Math.PI/4))+8)%8
  const segment={a,b,dx,dy,start:total,length,heading}
  total+=length
  return segment
 })
 return {segments,total}
}
export const TEST_ROUTE=makeRailRoute()
export function wrapDistance(distance,total=TEST_ROUTE.total){
 const remainder=distance%total
 return remainder<0?remainder+total:remainder===0?0:remainder
}
export function sampleRailRoute(distance,direction=1,route=TEST_ROUTE){
 const d=wrapDistance(distance,route.total)
 const segment=route.segments.find(s=>d<s.start+s.length)||route.segments.at(-1)
 const t=(d-segment.start)/segment.length
 return {x:segment.a[0]+segment.dx*t,y:segment.a[1]+segment.dy*t,heading:(segment.heading+(direction<0?4:0))%8,dx:segment.dx,dy:segment.dy}
}
const TEMPLATE=[
 [0,8,22,-3,-14],[13,21,18,-14,-9],[39,32,14,-16,-10],[76,21,18,-6,-10],
 [102,8,22,-3,-14],[115,21,18,-14,-9],[141,32,14,-16,-10],[178,21,18,-6,-10]
]
export function railSpriteForHeading(train,index,heading){
 const [x,w,h,ox,oy]=TEMPLATE[heading]
 // ICE's NML template differs by one pixel vertically and two for side offsets.
 const ice=train.id==='ice3'
 return {x:80+x,y:train.rows[index],w,h,ox:ox-(ice&&(heading===2||heading===6)?2:0),oy:oy-(ice?1:0)}
}
export function routeCarPositions(train,head,direction=1,spacing=40,route=TEST_ROUTE){
 return train.rows.map((_,index)=>{
  const p=sampleRailRoute(head-direction*index*spacing,direction,route)
  return {...p,...{sprite:railSpriteForHeading(train,index,p.heading)},index}
 })
}
