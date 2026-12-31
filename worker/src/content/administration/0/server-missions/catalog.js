// 행정 0단계 서버 임무. 기존 분류 ID, 제목, 시간을 유지한다.
export const administrationRows = [
  [
    "administration",
    "행정",
    "civil",
    "민원 행정",
    "civil-service",
    "민원 처리",
    "일반 민원 검토",
    30,
    "서류 접수 지원",
    60
  ],
  [
    "administration",
    "행정",
    "civil",
    "민원 행정",
    "records-administration",
    "문서 관리",
    "기록 문서 분류",
    120,
    "공공 기록 정리",
    240
  ],
  [
    "administration",
    "행정",
    "business-registration",
    "기업 행정",
    "business-registration-service",
    "기업 등록 지원",
    "사업 등록 자료 검토",
    120,
    "업종 변경 신청 검토",
    240
  ],
  [
    "administration",
    "행정",
    "business-registration",
    "기업 행정",
    "trademark-registration",
    "상표 등록 지원",
    "상표 신청 자료 검토",
    240,
    "상표 분류 업무",
    480
  ],
  [
    "administration",
    "행정",
    "urban-planning",
    "도시 행정",
    "urban-administration",
    "도시 계획 지원",
    "시설 현황 정리",
    480,
    "계획 자료 검토",
    1440
  ]
]

 // RION 0 workplace repeats. These refer to the existing catalog; shared mission IDs remain unchanged.
export const ADMIN_DUTIES=Object.freeze([
 {slot:0,fieldId:'business-registration-service',title:'사업 등록 자료 검토',minutes:120,intro:'접수된 사업 등록 자료를 검토하고 누락된 항목을 확인해 주세요.'},
 {slot:1,fieldId:'civil-service',title:'일반 민원 검토',minutes:30,intro:'접수된 민원 내용을 확인하고 처리에 필요한 자료를 정리해 주세요.'},
 {slot:2,fieldId:'urban-administration',title:'시설 현황 정리',minutes:480,intro:'지역 시설의 현황 자료를 확인하고 변경된 정보를 정리해 주세요.'},
 {slot:3,fieldId:'records-administration',title:'기록 문서 분류',minutes:120,intro:'행정 기록을 유형별로 분류하고 누락된 문서가 있는지 확인해 주세요.'}
])
export const adminDutyForTitle=title=>ADMIN_DUTIES.find(d=>d.title===title)||null
