// UI 시연용 계층. 새 컨트롤은 트리 데이터에 추가해 확장한다.
export const SAMPLE_CONTROLS = [
  { id: 'npc', label: 'NPC', children: [
    { id: 'people', label: '주민', children: [
      { id: 'residents', label: '지역 주민' },
      { id: 'activity', label: '활동 현황' },
    ] },
    { id: 'jobs', label: '직업', children: [{ id: 'job-status', label: '직업별 현황' }] },
    { id: 'relations', label: '관계', children: [{ id: 'npc-relations', label: 'NPC 관계' }] },
  ] },
  { id: 'reon', label: '리온', children: [
    { id: 'system', label: '시스템', children: [
      { id: 'reon-status', label: '작동 상태' },
      { id: 'reon-records', label: '기록' },
    ] },
    { id: 'reon-fields', label: '분야별 리온', children: [
      { id: 'transport-reon', label: '교통 리온' },
      { id: 'industry-reon', label: '산업 리온' },
    ] },
  ] },
  { id: 'industry', label: '산업', children: [
    { id: 'company', label: '기업', children: [{ id: 'companies', label: '기업 현황' }] },
    { id: 'production', label: '생산', children: [
      { id: 'output', label: '생산 현황' },
      { id: 'equipment', label: '설비' },
    ] },
  ] },
  { id: 'technology', label: '기술', children: [
    { id: 'research', label: '연구', children: [{ id: 'research-status', label: '연구 현황' }] },
    { id: 'development', label: '개발', children: [{ id: 'dev-status', label: '개발 현황' }] },
  ] },
  { id: 'facility', label: '시설', children: [
    { id: 'public-facility', label: '공공시설' },
    { id: 'life-facility', label: '생활시설' },
  ] },
  { id: 'environment', label: '환경', children: [
    { id: 'local-environment', label: '지역 환경' },
    { id: 'environment-changes', label: '환경 변화' },
  ] },
]
