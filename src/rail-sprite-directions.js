import { railSpriteForHeading } from './rail-demo-route.js'

// Source: DTS_World revision 03384f3bf5cda11f87a91e5bdb3734af9cc50121.
// Canonical car placement is stable. These entries select the reverse-driving
// graphics of that SAME vehicle, not a different vehicle or a mirrored image.
// Use physical heading 2 for unchanged orientation. DTS_temp_r swaps the
// source heading (2 -> source column 6), whereas DTS_temp keeps column 2.
export const DTS_REVERSE_SPRITES=Object.freeze({
 'ktx-eum':Object.freeze({
  0:{row:27,heading:2},54:{row:81,heading:2},162:{row:189,heading:2},243:{row:216,heading:2}
 }),
 e5:Object.freeze({
  0:{row:27,heading:6},54:{row:81,heading:6},162:{row:189,heading:6},243:{row:216,heading:6}
 }),
 // ICE3 has no separate reverse-driving switch in the original DTS definition.
 // Preserve each car's physical orientation with its canonical horizontal image.
 ice3:Object.freeze({})
})
export function directionalSprite(train,row,direction){
 const reverse=direction<0?DTS_REVERSE_SPRITES[train.id]?.[row]:null
 const selected=reverse||{row,heading:2}
 return railSpriteForHeading({...train,rows:[selected.row]},0,selected.heading)
}
