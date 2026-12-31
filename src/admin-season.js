// Season introduction text is editable independently of the art and facility logic.
import {ADMIN_SEASON_ID} from '../worker/src/content/administration/0/user-actions/season.js'
export const adminSeason=Object.freeze({
 id:ADMIN_SEASON_ID,
 label:'MYON | 구축 시즌',
 title:'마이온, 구축의 시작',
 desktopArt:'administration-season-hd.webp',
 mobileArt:'administration-season.webp',
 story:Object.freeze([
  '마이온은 리온과 함께 조금씩 구축되는 세계입니다. 아직 확인되지 않은 지역과 시설의 정보가 남아 있습니다.',
  '당신은 이 세계에서 자유롭게 일하고 사람을 만나며, 새로운 가능성을 발견할 수 있습니다.'
 ])
})
