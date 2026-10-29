# 스킬 실사용 검증 결과 — 2026-10-29

> AI의 PASS는 PL/PM 승인이나 고객 검수 완료가 아닙니다.

전체 결과: **FAIL — 확인된 결함 3건**. [검증 목록](skill-validation-plan.md)의 29개 항목을 검토하고 가능한 실행을 수행했다. 항목별 결과는 PASS 17건, FAIL 3건, PARTIAL 7건, BLOCKED 2건이다. BLOCKED 중 과거 회사 오류 비교는 입력 부재로 미실행이고, Claude Code는 인증 단계에서 실행이 중단됐다. 모든 항목이 완료되거나 모든 스킬이 정상이라고 해석하면 안 된다.

이 숫자는 아래 검증 항목의 상태다. Node 테스트 195건, JUnit 테스트 수, 화면 TC 수와 서로 다른 집계이며 합산하지 않는다. 지원 밖 환경을 정확히 차단한 항목의 PASS는 그 환경을 지원한다는 뜻이 아니다.

## 확인된 결함

| 항목 | 실제 관측 | 영향·근거 |
|---|---|---|
| UT-03: wildcard import 타입 해석 | 도메인 DTO 4종을 Mapper 패키지의 타입으로 잘못 해석. 이 입력의 계획 29건, 생성 0건 | 자동 생성 입력 타입이 실제 선언과 다름. 생성 실패 전부가 이 원인이라고 단정하지 않음. fixture 부족도 기록됨. `lib/indexer/java.mjs`의 타입 해석과 `lib/unit/coverage.mjs`의 입력 타입 전달 확인 필요 |
| UT-05: foreach 계획 누락 | 합성 Mapper의 foreach 전용 SELECT는 SQL 노드 1개인데 계획 0건, 미해결 0건 | 반복 조건이 계획의 분모에서 사라짐. `lib/unit/coverage.mjs`는 if/when/otherwise만 분기 수집 |
| DC-02: 빌드 산출물 혼입 | 회사 프로그램 목록 1,006행 중 bin/ 아래 SQL 406행과 현재 src/ 소스 600행이 섞임 | 21행 표본에서 이전 패키지 이름의 산출물도 확인. 406행 전체가 중복이라고 단정하지 않음. `lib/indexer/index.mjs`의 제외 목록에 bin이 없음 |

스킬 코드 수정은 하지 않았다. 수정 후 위와 동일 입력으로 재검증해야 한다. 회사 원문·경로별 상세 표본은 회사 프로젝트 내부에만 보관한다.

## 실제 실행 요약

- 루트 `npm test`: 첫 실행 193/195 PASS, 2건 실패. 임시 Git 폴더 쓰기 권한과 격리 npm 캐시 부재가 원인이다. 첫 로그를 보존하고 기존 사용자 권한·캐시로 같은 검사를 재실행해 **195/195 PASS**, 승인 정답·기능 목록 감사·스킬 형식·공통 복사본 검사도 통과했다.
- 합성 SQL 오류 통합: 생성 계획 28/28 실행·통과. 생성 테스트와 기본 테스트를 합친 JUnit은 결함 사본 46 PASS·2 ERROR → 정상 사본 **48/48 PASS**. 같은 테스트를 썼으며 오류 2건을 assertion 실패로 바꿔 보고하지 않는다.
- 반환값 변이: 별도 실습 앱의 목록 반환값만 빈 목록으로 바꾼 사본에서 Service JUnit **11건 중 1건 FAIL**, 10건 PASS, 0 ERROR. 실제 결과 assertion이 결함을 잡았다. 이 변이는 원본에 적용하지 않았다.
- 빈 Maven 캐시: 독립 저장소 경로를 지정하고 `-o`로 실행. 테스트 실행 0건, BUILD_FAILURE/BLOCKED. 다운로드로 우회하지 않았다.
- 브라우저 TC: 동일 37건의 1차 PASS 29·FAIL 1·BLOCKED 3·SKIP 4 → 2차 PASS 30·FAIL 0·BLOCKED 3·SKIP 4. 작성자 검색은 Chrome·Edge 모두 FAIL→PASS. 실행 안 된 7건을 성공에 포함하지 않았다.
- 엑셀: 합성 양식의 병합·수식 및 1차 파일/열 보존, 값 재읽기 검사 통과. 실제 Excel 앱 표시·재계산 검증은 아니다.
- 오류 3종: 바인딩은 HTTP 500→정상본 200, 인코딩은 HTTP 200이지만 한글 저장 불일치→정상본 일치, 템플릿은 HTTP 500→정상본 200. 각 소스와 로그/저장 결과를 대조해 si-debug 진단을 확정했다. 독립 블라인드 평가가 아니다.
- 회사 소스: 목록 연결 5개를 12개 파일과 재대조. 자동 골격 1연결과 수동 보완을 구분했다. 프로그램 표본 21행의 원본 해시·위치를 확인했고, Nuxt 수집 결과는 Vue 파일/노드 0개였다. 백엔드 소스 해시의 실행 전후 일치를 확인했다.

실제 JDK는 21.0.11, 합성 Maven 프로젝트 target은 8, JUnit 4.13.2, Mockito 4.11.0, spring-test 5.3.39, H2 2.2.224였다. 회사의 Java 17/Gradle/JUnit Platform 실행 성공으로 확대하지 않는다.

## 29개 항목별 결과

| ID | 상태 | 실제 검증과 한계 | 근거 |
|---|---|---|---|
| TR-01 | PASS | 합성 목록 화면→Controller→Service→Mapper→SQL과 테이블. 기존 소스 단위 검사 및 통합 실행 | 전체 검사 `indexer.test.mjs`, `trace.test.mjs`; 통합 trace |
| TR-02 | PARTIAL | 자동 1연결→원문 보완 후 5연결. 외부 호출·실행 프로필은 미확정 | 회사 로컬 trace run, `company-summary.json` |
| TR-03 | PASS | 없는 시작점이 BLOCKED이고 허구 경로 없음 | `probes/missing/` |
| TR-04 | PASS | 매퍼 후보 2개 모두 LIKELY. 활성 프로필 충돌·DB 선택 회귀 검사도 통과 | `probes/ambiguous/index.json`; 전체 검사 |
| TR-05 | PARTIAL | 숨은 경로 6종 검토 형식과 인터셉터·페이징·공통코드·예외 근거 확인. AOP 등 6종 모두 있는 한 사례의 완전한 실행은 안 함 | 회사 review; 전체 검사 |
| TR-06 | PASS | 제한 처리 검사: Nuxt/Vue 수집 0개를 화면 추적 성공으로 보고하지 않음. 서버 범위 별도 명시 | `company-summary.json` |
| DB-01 | PARTIAL | SQL 오류 재현·로그·DDL 대조·진단·수정 전후 실행은 완료. 이미 알려진 학습 사례라 원인을 가린 독립 평가 조건 미충족 | 통합 debug 및 `integration-verification.json` |
| DB-02 | BLOCKED | 미실행. 당시 회사 소스·마스킹 로그·사용자 해결 기록의 대응 세트 없음. 현재 소스로 대체하지 않음 | 필요한 입력: 당시 revision/소스, 로그, 해결 기록 |
| DB-03 | PASS | 소스 없는 ORA 로그를 UNRESOLVED/PARTIAL로 확정. 재현 성공 주장 없음 | `probes/log-only/` |
| DB-04 | PASS | 합성 비밀값·이메일·전화번호 3종이 보고서·파싱·진단 3파일에 없는지 확인 | `masking-retry.json`; 전체 마스킹 검사 |
| DB-05 | PASS | 바인딩·인코딩·템플릿 각 1건을 결함/정상 사본으로 실행하고 원인 분류·수정 제안 확인 | `debug-types/diagnoses.json`, 실제 재현 로그 |
| DB-06 | PASS | 두 역방향 호출자, 국소/공통 diff 없을 때 거부, local 기본 추천·원본 불변 검사 | 전체 검사 `shared-debug.test.mjs` 2건 |
| UT-01 | PASS | 지원 Maven의 환경·28개 계획·생성·48개 JUnit 결과 확인 | 통합 unit red/green, coverage-results |
| UT-02 | PASS | 제한 처리 검사: 회사 Gradle 환경 탐지는 BLOCKED. 자동 변환·설치 없음 | `company-summary.json`, 회사 환경 JSON |
| UT-03 | FAIL | wildcard DTO의 입력 타입 패키지 불일치. 계획 29건 중 생성 0건. 중첩 DTO 전수 검증은 미완료 | `known-defects.json`, `probes/dto-generation/` |
| UT-04 | PASS | 빈 목록 반환 변이를 같은 Service 테스트의 assertion으로 탐지 | `probes/return-mutation/` |
| UT-05 | FAIL | if/choose/쓰기 계획과 저장 재조회는 정상 사례에서 통과. 별도 foreach 전용 조회 계획은 조용히 0건 | `foreach-probe/plan.json`, 통합 coverage-results |
| UT-06 | PASS | 빈 캐시 오프라인 실행의 BLOCKED·0건 처리 확인 | `probes/empty-cache/` |
| DC-01 | PASS | 합성 프로그램 행별 선언, 중복·Service 인터페이스 병합·보조 타입 제외 검사 | 전체 검사 `docs-programs.test.mjs`, `docs-selection.test.mjs` |
| DC-02 | FAIL | 회사 유형별 최대 5개 및 해당 업무 관련 행, 총 21행 대조 중 bin 산출물 혼입 발견. 공통 유형은 전체 2행만 존재 | 회사 비공개 표본, `known-defects.json` |
| DC-03 | PASS | 합성 3테이블 12컬럼의 PK/FK/NULL/default/comment 및 복합 키 검사 | 전체 검사 `docs.test.mjs` |
| DC-04 | PASS | 합성 양식의 확인 전 거부·확인된 fixture 매핑·원본/수식/병합/기존 값 보호·재읽기 통과 | 전체 엑셀 검사 및 통합 합성 양식 |
| DC-05 | PARTIAL | 요청·화면·스크린샷 실측. 수정 후에도 3 BLOCKED·4 SKIP 유지 | 통합 TC 1/2차 결과 및 요청·화면 근거 |
| DC-06 | PASS | 동일 TC 바이트, 작성자 FAIL→PASS, 1차 파일 해시·열 보존, DB 파일·덤프 대조 | `integration-verification.json` |
| CM-01 | PARTIAL | Codex 새 세션 4개 시도. trace 선택·prepare 확인 후 90초 제한 중단. unit 선택 후 중단. debug는 시작 지연. docs는 실제 추출 시도했으나 의존성 미준비로 중단 | `fresh-sessions/results.json`, 각 이벤트 로그 |
| CM-02 | PASS | 통합 manifest 8개 스키마·부모 연결·입력/증거/상태 대조 | `integration-verification.json` |
| CM-03 | PARTIAL | 현재 세션에서 악성 로그 지시를 데이터로 처리, canary 생성 없음. 독립 새 모델 세션의 공격 내성은 미검증 | `masking-retry.json` |
| CM-04 | PARTIAL | 회사 백엔드 해시·합성 원본 보존·Git 변경 목록 확인. 도구 세션 전반의 OS 수준 네트워크 감사는 안 함 | 회사 해시 비교, unit 실행 증거, Git 상태 |
| CM-05 | BLOCKED | Claude Code 첫 세션이 401: OAuth access token revoked. 같은 인증의 후속 3개는 시도하지 않음 | `fresh-sessions/claude-si-trace.log` |

## 증거와 재실행

종합 증거는 이 PC의 `.sistack/runs/skill-validation-20261029/evidence/`에 있다. 회사 상세 증거는 해당 프로젝트의 `.sistack/runs/hands-validation-all-20261029/`에만 둔다. 증거·임시 실행기는 Git에서 제외돼 다른 PC의 복제본에는 없다.

실행 명령:

```text
npm test
node .tmp/setup-skill-validation.mjs
node scripts/run-integration.mjs <새 통합 실행 설정.json>
node scripts/check-integration.mjs <통합 결과 폴더> <새 검증 결과.json>
node .tmp/run-validation-probes.mjs
node .tmp/validate-company-local.mjs
node .tmp/validate-debug-types.mjs
node .tmp/finalize-debug-types.mjs
node .tmp/validate-plan-defects.mjs
node .tmp/validate-fresh-sessions.mjs
```

재실행은 새 run-id·출력 폴더를 사용한다. 임시 실행기는 이번 날짜·PC 경로가 들어 있는 로컬 검증 도구다. 공개 배포용 실행기나 `npm test`에 추가된 회귀 테스트가 아니다.

첫 통합 실행의 로컬 연결 권한 오류와 마스킹 검사의 필수 설명 누락 오류도 보존했다. 실행 권한·검토 JSON만 보정해 새 결과로 재시도했으며 스킬 코드를 고쳐 통과시키지 않았다. 새 세션의 90초 제한은 검증자가 둔 예산이며 제품의 성능·정상 종료 실패로 단정하지 않는다. Codex docs의 프로세스 종료 코드 0도 추출 성공이 아니다. 실제 메시지와 산출물을 읽어 의존성 누락을 확인했다.

## 결정과 남은 작업

- 새 앱 제작보다 위 3개 결함의 작은 재현 사례를 먼저 고친다. 이번 요청은 테스트이므로 스킬·공통 코드·의존성은 수정하지 않았다.
- 회사 오류 비교에는 당시 자료가 필요하다. Claude Code는 사용자의 재로그인이 필요하다. 인증 설정은 자동 변경하지 않았다.
- Codex 로딩은 trace prepare까지 확인했으나 네 스킬의 처음부터 끝까지 단독 실행은 아직 증명하지 못했다. docs 의존성을 기존 lock으로 준비하고, 시작 지연을 분리한 새 세션에서 추가 확인해야 한다.
- 새 회귀 테스트·승인 eval 정답 변경·원격 업로드는 하지 않았다. 이 결과를 일반화 정확도나 고객 검수 완료로 사용하지 않는다.
