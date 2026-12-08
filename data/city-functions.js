// 마이온 도시 핵심 기능의 최초 목록. 모든 항목은 등장 예정이며 아직 실제로 해금되지 않는다.
// 등장 시점·활성화 조건·연결 임무 및 NPC 직업은 향후 임무 설계에서 결정한다.
export const CITY_FUNCTION_CATALOG = Object.freeze([
  Object.freeze({ id: 'administration', name: '행정', description: '도시 운영, 정책, 구역 관리', status: 'upcoming' }),
  Object.freeze({ id: 'construction', name: '건설', description: '건축물, 기반시설 구축', status: 'upcoming' }),
  Object.freeze({ id: 'power', name: '전력', description: '발전, 송전, 에너지 공급', status: 'upcoming' }),
  Object.freeze({ id: 'water', name: '수자원', description: '상수도, 하수도, 수처리', status: 'upcoming' }),
  Object.freeze({ id: 'resources', name: '자원', description: '채광, 채굴, 원자재 확보', status: 'upcoming' }),
  Object.freeze({ id: 'industry', name: '산업', description: '가공, 제조, 생산', status: 'upcoming' }),
  Object.freeze({ id: 'transportation', name: '교통', description: '도로, 철도, 대중교통', status: 'upcoming' }),
  Object.freeze({ id: 'logistics', name: '물류', description: '운송, 창고, 유통', status: 'upcoming' }),
  Object.freeze({ id: 'communications', name: '통신', description: '통신망, 정보 전달', status: 'upcoming' }),
  Object.freeze({ id: 'housing', name: '주거', description: '주택, 생활공간', status: 'upcoming' }),
  Object.freeze({ id: 'food', name: '식량', description: '농업, 축산, 식품 공급', status: 'upcoming' }),
  Object.freeze({ id: 'healthcare', name: '의료', description: '병원, 치료, 보건', status: 'upcoming' }),
  Object.freeze({ id: 'safety', name: '안전', description: '치안, 소방, 재난 대응', status: 'upcoming' }),
  Object.freeze({ id: 'environment', name: '환경', description: '폐기물, 오염, 생태 관리', status: 'upcoming' }),
  Object.freeze({ id: 'economy', name: '경제', description: '상업, 시장, 금융', status: 'upcoming' }),
  Object.freeze({ id: 'education', name: '교육', description: '학교, 직업교육, 인재 양성', status: 'upcoming' }),
  Object.freeze({ id: 'technology', name: '기술', description: '연구, 개발, 기술 혁신', status: 'upcoming' }),
  Object.freeze({ id: 'population', name: '인구', description: '주민, 노동력, 인구 변화', status: 'upcoming' }),
  Object.freeze({ id: 'culture', name: '문화', description: '예술, 공연, 축제, 여가', status: 'upcoming' }),
  Object.freeze({ id: 'information', name: '정보', description: '데이터, 기록, 시스템 운영', status: 'upcoming' }),
])
