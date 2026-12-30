// 완료된 항목은 목록에서 제거하고 다음 항목을 앞으로 이동한다.
// 새로운 개발 항목을 끝에 추가하여 항상 진행 예정 10개만 유지한다.
export const developmentRoadmap = [
  {
    "id": "character-foundation",
    "title": "캐릭터 정보와 개인 능력",
    "status": "다음 개발",
    "detail": "기존 개인 업그레이드 유지, 능력·실적·거주지·설정의 공통 틀 마련"
  },
  {
    "id": "world-location",
    "title": "지역 및 장소 이동",
    "status": "개발 예정",
    "detail": "전국 읍·면·동 데이터 활용, 현재 위치와 목적지·이동 시간 관리"
  },
  {
    "id": "local-missions",
    "title": "장소별 공용 임무와 NPC",
    "status": "개발 예정",
    "detail": "도착 지역의 임무만 제공, 유저·NPC 수령과 주기적 갱신을 가볍게 처리"
  },
  {
    "id": "social-missions",
    "title": "관계 임무 및 NPC 만남",
    "status": "개발 예정",
    "detail": "공용 지역 NPC와 만남·관계 성장, 관계 성사 시 공용 만남 목록에서 제외"
  },
  {
    "id": "public-administration",
    "title": "공용 행정 및 주민 등록",
    "status": "개발 예정",
    "detail": "게임 내 주민 등록과 거주 지역 관리, 실제 개인정보 없이 공용 서비스 제공"
  },
  {
    "id": "bank-and-rewards",
    "title": "공용 은행 계좌 및 임무 보상",
    "status": "개발 예정",
    "detail": "계좌 개설 후 초기 자금 0원, 임무 보상 입금·중복 지급 방지"
  },
  {
    "id": "field-stage-unlock",
    "title": "분야별 단계 해금 및 첫 금융 운영",
    "status": "개발 예정",
    "detail": "소분류 100건·개발 완료, 24시간 한 건씩 해금 및 단계 선택; 은행 1단계부터 운영 개방"
  },
  {
    "id": "housing-and-lifestyle",
    "title": "부동산 및 생활 콘텐츠",
    "status": "개발 예정",
    "detail": "지역별 매물 조회·현장 계약, 주거지와 인테리어·상품 이용"
  },
  {
    "id": "transport-network",
    "title": "교통망 및 지역 간 이동",
    "status": "개발 예정",
    "detail": "철도·항공·항만 중심, 실제 지명 기반의 예약과 이동 시간"
  },
  {
    "id": "cross-field-economy",
    "title": "분야 연계 및 생활 경제 확장",
    "status": "개발 예정",
    "detail": "각 분야 독립 단계와 지역 서비스·상품·설계 거래를 점진적으로 연결"
  }
]
