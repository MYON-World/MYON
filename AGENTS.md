# MYON 저장소 개발 규칙

## 콘텐츠 작업
모든 게임 분야의 단계별 자료는 [콘텐츠 공통 구조](worker/src/content/README.md)를 따른다.

1. 분야별 `worker/src/content/<category-id>/<stage>/user-actions/` 와 `server-missions/`를 분리한다.
2. 개인 유저 행동 완료와 공용 서버 임무 실적을 독립 관리한다.
3. 기존 분야 및 임무 ID를 보존하고, 공용 엔진을 통해 동작시킨다. 개발되지 않은 다음 단계 기능은 개방하지 않는다.
4. 게임 작업은 기존 일정 관리와 데이터 동기화를 건드리지 않는다.
5. 커밋 후 해당 웹 및 서버 GitHub Actions의 최종 결과를 검증한다.
