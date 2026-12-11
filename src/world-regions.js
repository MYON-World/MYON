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
// Approved initial city specialties. Display only; reward and unlock mechanics are not implemented.
const initialSpecialties = {
  "gangwon/gangneung": ["식품가공","관광","바이오"],
  "gangwon/donghae": ["수산업","시멘트","금속가공"],
  "gangwon/samcheok": ["자원채굴","시멘트","에너지"],
  "gangwon/sokcho": ["수산업","식품가공","관광"],
  "gangwon/wonju": ["의료기기","바이오","연구개발"],
  "gangwon/chuncheon": ["바이오","문화콘텐츠","관광"],
  "gangwon/taebaek": ["자원채굴","에너지","관광"],
  "gyeonggi/goyang": ["문화콘텐츠","전시산업","출판"],
  "gyeonggi/gwacheon": ["연구개발","정보기술","행정"],
  "gyeonggi/gwangmyeong": ["자동차","기계부품","상업"],
  "gyeonggi/gwangju": ["가구","식품가공","건축자재"],
  "gyeonggi/guri": ["상업","농산물유통","생활서비스"],
  "gyeonggi/gunpo": ["전자부품","기계부품","정밀기기"],
  "gyeonggi/gimpo": ["금속가공","기계부품","가구"],
  "gyeonggi/namyangju": ["가구","식품가공","관광"],
  "gyeonggi/dongducheon": ["섬유","피혁","관광"],
  "gyeonggi/bucheon": ["로봇","금형","문화콘텐츠"],
  "gyeonggi/seongnam": ["소프트웨어","인공지능","게임"],
  "gyeonggi/suwon": ["전자기기","반도체","연구개발"],
  "gyeonggi/siheung": ["기계부품","금속가공","정밀기기"],
  "gyeonggi/ansan": ["전자부품","금속가공","화학"],
  "gyeonggi/anseong": ["농업","축산업","식품가공"],
  "gyeonggi/anyang": ["정보기술","전자기기","소프트웨어"],
  "gyeonggi/yangju": ["섬유","의류","가구"],
  "gyeonggi/yeoju": ["농업","도자기","식품가공"],
  "gyeonggi/osan": ["전자부품","화장품","기계부품"],
  "gyeonggi/yongin": ["반도체","연구개발","관광"],
  "gyeonggi/uiwang": ["연구개발","정밀기기","기계부품"],
  "gyeonggi/uijeongbu": ["상업","의료","문화콘텐츠"],
  "gyeonggi/icheon": ["반도체","농업","도자기"],
  "gyeonggi/paju": ["디스플레이","출판","문화콘텐츠"],
  "gyeonggi/pyeongtaek": ["반도체","자동차","기계부품"],
  "gyeonggi/pocheon": ["섬유","가구","농업"],
  "gyeonggi/hanam": ["상업","문화콘텐츠","생활서비스"],
  "gyeonggi/hwaseong": ["반도체","자동차","전자기기"],
  "gyeongnam/geoje": ["조선","기계부품","금속가공"],
  "gyeongnam/gimhae": ["금속가공","기계부품","의생명"],
  "gyeongnam/miryang": ["농업","나노소재","식품가공"],
  "gyeongnam/sacheon": ["항공기제조","우주기술","정밀기기"],
  "gyeongnam/yangsan": ["의료기기","고무제품","기계부품"],
  "gyeongnam/jinju": ["항공기제조","바이오","농업"],
  "gyeongnam/changwon": ["기계제조","로봇","금속가공"],
  "gyeongnam/tongyeong": ["수산업","수산물가공","관광"],
  "gyeongbuk/gyeongsan": ["연구개발","자동차부품","섬유"],
  "gyeongbuk/gyeongju": ["관광","문화유산","에너지"],
  "gyeongbuk/gumi": ["반도체","전자기기","디스플레이"],
  "gyeongbuk/gimcheon": ["농업","식품가공","자동차부품"],
  "gyeongbuk/mungyeong": ["관광","농업","식품가공"],
  "gyeongbuk/sangju": ["농업","축산업","식품가공"],
  "gyeongbuk/andong": ["바이오","농업","문화유산"],
  "gyeongbuk/yeongju": ["농업","첨단소재","식품가공"],
  "gyeongbuk/yeongcheon": ["자동차부품","농업","금속가공"],
  "gyeongbuk/pohang": ["철강","이차전지","연구개발"],
  "daegu/daegu": ["섬유","로봇","의료기기"],
  "daejeon/daejeon": ["연구개발","우주기술","인공지능"],
  "busan/busan": ["수산업","조선","금융"],
  "seoul/seoul": ["금융","소프트웨어","문화콘텐츠"],
  "sejong/sejong": ["행정","정보기술","연구개발"],
  "ulsan/ulsan": ["자동차","조선","석유화학"],
  "incheon/incheon": ["바이오","기계제조","금속가공"],
  "jeonnam-gwangju/gwangyang": ["철강","금속가공","이차전지"],
  "jeonnam-gwangju/gwangju": ["인공지능","자동차","광학기기"],
  "jeonnam-gwangju/naju": ["에너지","연구개발","농업"],
  "jeonnam-gwangju/mokpo": ["수산업","조선","관광"],
  "jeonnam-gwangju/suncheon": ["생태산업","농업","관광"],
  "jeonnam-gwangju/yeosu": ["석유화학","수산업","에너지"],
  "jeonbuk/gunsan": ["자동차","조선","이차전지"],
  "jeonbuk/gimje": ["농업","농업기계","식품가공"],
  "jeonbuk/namwon": ["농업","화장품","관광"],
  "jeonbuk/iksan": ["식품가공","귀금속","농업"],
  "jeonbuk/jeonju": ["탄소소재","문화콘텐츠","식품가공"],
  "jeonbuk/jeongeup": ["바이오","축산업","연구개발"],
  "jeju/seogwipo": ["농업","관광","수산업"],
  "jeju/jeju": ["관광","정보기술","식품가공"],
  "chungnam/gyeryong": ["국방기술","연구개발","행정"],
  "chungnam/gongju": ["문화유산","관광","농업"],
  "chungnam/nonsan": ["농업","식품가공","국방기술"],
  "chungnam/dangjin": ["철강","에너지","금속가공"],
  "chungnam/boryeong": ["에너지","수산업","관광"],
  "chungnam/seosan": ["석유화학","자동차부품","농업"],
  "chungnam/asan": ["디스플레이","자동차","전자부품"],
  "chungnam/cheonan": ["반도체","디스플레이","정밀기기"],
  "chungbuk/jecheon": ["바이오","한방산업","관광"],
  "chungbuk/cheongju": ["반도체","바이오","이차전지"],
  "chungbuk/chungju": ["이차전지","자동차부품","농업"]
}
const byName = (a,b) => a.name.localeCompare(b.name, 'ko')
export const regions = Object.freeze(rows.map(([id,name,entries]) => {
  const cities = entries.split(' ').map(entry => {
    const [slug,name] = entry.split(':')
    const cityId = id + '/' + slug
    return Object.freeze({id:cityId,name,regionId:id,country:'KR',specialties:Object.freeze(initialSpecialties[cityId]??[]),startFacility:'행정복지센터'})
  }).sort(byName)
  return Object.freeze({id,name,cities:Object.freeze(cities)})
}).sort(byName))
export const cities = Object.freeze(regions.flatMap(r=>r.cities))
export const findCity = id=>cities.find(c=>c.id===id)??null
export const findRegion = id=>regions.find(r=>r.id===id)??null
