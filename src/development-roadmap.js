// 완료된 항목은 목록에서 제거하고 다음 항목을 앞으로 이동한다.
// 새로운 개발 항목을 끝에 추가하여 항상 진행 예정 10개만 유지한다.
export const developmentRoadmap = [
  {
    "id": "local-save",
    "title": "개인 게임 데이터 저장",
    "status": "다음 개발",
    "detail": "IndexedDB에 운영·설정·진행 기록 저장"
  },
  {
    "id": "world-time",
    "title": "서버 표준시간과 로그인",
    "status": "개발 예정",
    "detail": "접속 시 기준 시각 확인, 기존 개인 진행 유지"
  },
  {
    "id": "road-freight",
    "title": "도로 화물 운송",
    "status": "개발 예정",
    "detail": "화물 의뢰·출발지·목적지·운송시간"
  },
  {
    "id": "mission-board",
    "title": "개인 및 공용 임무",
    "status": "개발 예정",
    "detail": "개인 임무는 자유롭게, 공용 임무는 한정 예약"
  },
  {
    "id": "idle-progress",
    "title": "시간 기반 운영 및 성장",
    "status": "개발 예정",
    "detail": "경과 시간으로 진행·완료 계산, 분야별 기능 해금"
  },
  {
    "id": "finance",
    "title": "선택형 금융 시스템",
    "status": "개발 예정",
    "detail": "계좌 개설·수익·지출·거래 한도 관리"
  },
  {
    "id": "rail",
    "title": "철도 운송",
    "status": "개발 예정",
    "detail": "실제 노선·정차역·시각표 기반 운영"
  },
  {
    "id": "air",
    "title": "항공 운항",
    "status": "개발 예정",
    "detail": "공항·항공편 시간표 기반 운영"
  },
  {
    "id": "sea",
    "title": "선박 운항",
    "status": "개발 예정",
    "detail": "항만·화물선·여객선 장거리 운항"
  },
  {
    "id": "intermodal",
    "title": "여객·화물 연계 운송",
    "status": "개발 예정",
    "detail": "도로·철도·항공·선박을 연결한 운송"
  }
]
