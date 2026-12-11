// Domestic world, city scale. 2026-07-01 grouping; stable game IDs, not official codes.
const rows = [
  [
    "seoul",
    "서울특별시",
    "seoul:서울특별시"
  ],
  [
    "busan",
    "부산광역시",
    "busan:부산광역시"
  ],
  [
    "daegu",
    "대구광역시",
    "daegu:대구광역시"
  ],
  [
    "incheon",
    "인천광역시",
    "incheon:인천광역시"
  ],
  [
    "daejeon",
    "대전광역시",
    "daejeon:대전광역시"
  ],
  [
    "ulsan",
    "울산광역시",
    "ulsan:울산광역시"
  ],
  [
    "sejong",
    "세종특별자치시",
    "sejong:세종특별자치시"
  ],
  [
    "gyeonggi",
    "경기도",
    "suwon:수원시 seongnam:성남시 uijeongbu:의정부시 anyang:안양시 bucheon:부천시 gwangmyeong:광명시 pyeongtaek:평택시 dongducheon:동두천시 ansan:안산시 goyang:고양시 gwacheon:과천시 guri:구리시 namyangju:남양주시 osan:오산시 siheung:시흥시 gunpo:군포시 uiwang:의왕시 hanam:하남시 yongin:용인시 paju:파주시 icheon:이천시 anseong:안성시 gimpo:김포시 hwaseong:화성시 gwangju:광주시 yangju:양주시 pocheon:포천시 yeoju:여주시"
  ],
  [
    "gangwon",
    "강원특별자치도",
    "chuncheon:춘천시 wonju:원주시 gangneung:강릉시 donghae:동해시 taebaek:태백시 sokcho:속초시 samcheok:삼척시"
  ],
  [
    "chungbuk",
    "충청북도",
    "cheongju:청주시 chungju:충주시 jecheon:제천시"
  ],
  [
    "chungnam",
    "충청남도",
    "cheonan:천안시 gongju:공주시 boryeong:보령시 asan:아산시 seosan:서산시 nonsan:논산시 gyeryong:계룡시 dangjin:당진시"
  ],
  [
    "jeonbuk",
    "전북특별자치도",
    "jeonju:전주시 gunsan:군산시 iksan:익산시 jeongeup:정읍시 namwon:남원시 gimje:김제시"
  ],
  [
    "jeonnam-gwangju",
    "전남광주통합특별시",
    "gwangju:광주 mokpo:목포시 yeosu:여수시 suncheon:순천시 naju:나주시 gwangyang:광양시"
  ],
  [
    "gyeongbuk",
    "경상북도",
    "pohang:포항시 gyeongju:경주시 gimcheon:김천시 andong:안동시 gumi:구미시 yeongju:영주시 yeongcheon:영천시 sangju:상주시 mungyeong:문경시 gyeongsan:경산시"
  ],
  [
    "gyeongnam",
    "경상남도",
    "changwon:창원시 jinju:진주시 tongyeong:통영시 sacheon:사천시 gimhae:김해시 miryang:밀양시 geoje:거제시 yangsan:양산시"
  ],
  [
    "jeju",
    "제주특별자치도",
    "jeju:제주시 seogwipo:서귀포시"
  ]
]
// Provisional display examples, no reward effects or industry lock.
const examples = {
  "gyeonggi/suwon": [
    "전자산업",
    "기술 연구",
    "기기 개발"
  ],
  "seoul/seoul": [
    "금융",
    "정보",
    "상업"
  ],
  "busan/busan": [
    "해운",
    "항만",
    "물류"
  ],
  "ulsan/ulsan": [
    "자동차",
    "조선",
    "중공업"
  ],
  "daejeon/daejeon": [
    "과학",
    "연구개발"
  ]
}
const byName = (a,b) => a.name.localeCompare(b.name, 'ko')
export const regions = Object.freeze(rows.map(([id,name,entries]) => {
  const cities = entries.split(' ').map(entry => {
    const [slug,name] = entry.split(':')
    const cityId = id + '/' + slug
    return Object.freeze({id:cityId,name,regionId:id,country:'KR',specialties:Object.freeze(examples[cityId]??[]),startFacility:'행정복지센터'})
  }).sort(byName)
  return Object.freeze({id,name,cities:Object.freeze(cities)})
}).sort(byName))
export const cities = Object.freeze(regions.flatMap(r=>r.cities))
export const findCity = id=>cities.find(c=>c.id===id)??null
export const findRegion = id=>regions.find(r=>r.id===id)??null
