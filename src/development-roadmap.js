// No login, cloud game runtime or device synchronization. Current next ten tasks.
export const developmentRoadmap = [
  {
    "id": "device-zero",
    "title": "0단계 기기 구동 안정화",
    "status": "다음 개발",
    "detail": "월드 없이 캐릭터와 기기별 기본 임무부터 작동 검증. PC·모바일 동일 화면, 로그인·클라우드·동기화 없음"
  },
  {
    "id": "rion-data",
    "title": "리온 단계별 데이터 정리",
    "status": "개발 예정",
    "detail": "GitHub에 분야별 리온과 단계별 원본 데이터 구축, 해당 단계만 필요한 시점에 로드"
  },
  {
    "id": "minimal-state",
    "title": "개인 상태 저장 경량화",
    "status": "개발 예정",
    "detail": "리온 단계, 잔액, 임무 시각, 계약 등 개인 변화값만 기기별 저장하며 원본 데이터 중복 저장 방지"
  },
  {
    "id": "facility-zero",
    "title": "은행·행정센터·부동산 0단계 확인",
    "status": "개발 예정",
    "detail": "기존 고정 인물, 시설 업무, 원룸 계약·월세를 기기 구동 기준으로 하나씩 검증"
  },
  {
    "id": "transport-zero",
    "title": "교통 0단계 분야 구성",
    "status": "개발 예정",
    "detail": "도로·철도·항공·해운 분야 메뉴를 기준으로 택시부터 기본 시간 임무 구현"
  },
  {
    "id": "property-next",
    "title": "부동산 임대 후속 기능",
    "status": "개발 예정",
    "detail": "원룸 임대 해지·보증금 정산을 필요할 때 확장, 매매와 다른 유형은 별도 설계 후 해금"
  },
  {
    "id": "field-zero",
    "title": "다른 분야 0단계 순차 구축",
    "status": "개발 예정",
    "detail": "기존 임무를 분야별로 검토하고 필요한 기본 시설과 단순 임무만 하나씩 구현"
  },
  {
    "id": "rion-next",
    "title": "선택형 리온 후속 단계",
    "status": "개발 예정",
    "detail": "0단계가 완성된 분야만 선택적으로 확장하고 이전 단계의 자유로운 플레이 유지"
  },
  {
    "id": "relationship-stage",
    "title": "단계형 NPC 관계 검토",
    "status": "개발 예정",
    "detail": "친밀도·대화 이력 대신 연애 중 등 관계 상태와 현재 선택만 저장, 랜덤 상황과 선택으로 진행"
  },
  {
    "id": "world-story",
    "title": "리온 기반 세계관 확장",
    "status": "개발 예정",
    "detail": "시즌 이야기와 분야별 데이터의 발전을 선택형 콘텐츠로 확장, 실제 지명·공용 서버에 의존하지 않음"
  }
]
