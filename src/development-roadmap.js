// 완료된 항목은 목록에서 제거하고 다음 항목을 앞으로 이동한다.
// 새로운 개발 항목을 끝에 추가하여 항상 진행 예정 10개만 유지한다.
export const developmentRoadmap = [
  {
    "id": "account",
    "title": "계정별 캐릭터 저장",
    "status": "다음 개발",
    "detail": "로그인 계정에 캐릭터와 성장 데이터 연결"
  },
  {
    "id": "world-time",
    "title": "공용 서버 시간과 임무",
    "status": "개발 예정",
    "detail": "접속하지 않아도 서버 시간으로 완료"
  },
  {
    "id": "rail-network",
    "title": "철도 노선 데이터",
    "status": "개발 예정",
    "detail": "실제 역 순서·정차역·구간 시간 및 거리"
  },
  {
    "id": "rail-schedule",
    "title": "철도 시각표와 배차",
    "status": "개발 예정",
    "detail": "실제 출발 시각 참고, 미수락 편은 NPC 운행"
  },
  {
    "id": "fleet",
    "title": "차량·열차 편성 관리",
    "status": "개발 예정",
    "detail": "차량 구입·편성·배차 선택"
  },
  {
    "id": "settlement",
    "title": "운행 수익과 개인 성장",
    "status": "개발 예정",
    "detail": "완료 후 정산, 경험·능력 해금"
  },
  {
    "id": "traffic",
    "title": "공용 선로 운영",
    "status": "개발 예정",
    "detail": "선로 용량·회차·지연을 서버에서 처리"
  },
  {
    "id": "air",
    "title": "항공 운항 콘텐츠",
    "status": "개발 예정",
    "detail": "공항·항공편 시간표 기반 운영"
  },
  {
    "id": "sea",
    "title": "선박 운항 콘텐츠",
    "status": "개발 예정",
    "detail": "항만 입출항·화물선·크루즈 및 장거리 운항"
  },
  {
    "id": "intermodal",
    "title": "여객·화물 연계 운송",
    "status": "개발 예정",
    "detail": "철도·항공·선박 환승·환적과 연계 운송"
  }
]
