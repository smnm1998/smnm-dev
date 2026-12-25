# 기본기 교과서

블로그를 만들면서 나온 기본기를 주제별로 묶었다. 결과와 숫자는 이 프로젝트에서 직접 실행해서 얻은 값이다.

- 절마다 **관련 코드 → 설명 → 면접 질문** 순서다.
- 면접 질문의 답은 접어 두었다. 먼저 소리 내어 답해 보고 펼친다.
- 제목 옆 괄호는 그 내용을 배운 티켓이다.
- 티켓이 끝날 때 `/review`가 새 내용을 더한다.

## 차례

| 파일 | 절 |
|---|---|
| [저장소와 도구](tooling.md) | Turborepo · workspace와 `exports` · ESLint · tsconfig · 커밋 hook · 종료 코드와 CI · main 보호 · 공급망 보안 |
| [모듈과 타입](modules-types.md) | ESM · `import type` · `as const` · 클래스 필드 · `instanceof` · `satisfies` |
| [Nest의 구조](nest.md) | 데코레이터 · DI · 부트스트랩 · 요청의 길 · 실행 순서 · 전역 등록 |
| [Node 런타임](node.md) | 이벤트 루프 · 환경변수 · 부팅 실패 · 로깅 · 우아한 종료 |
| [HTTP와 보안](http-security.md) | 출처와 CORS · preflight · 보안 헤더 · 응답 증폭 |
| [예외와 검증](errors-validation.md) | 예외 필터 · `Error.cause` · ValidationPipe · 오류 트리와 JSON Pointer · 쿼리는 문자열 |
| [데이터베이스](database.md) | Docker · Prisma · 접속 주소 · 커넥션 풀 · 헬스체크 · `pg_stat_activity` · 제한 시간 · raw SQL |
| [React와 Next](react.md) | 서버와 클라이언트 컴포넌트 · hydration · `useEffect` |
| [스타일과 글꼴](css.md) | Tailwind가 클래스를 찾는 법과 `@theme` · 웹 글꼴 조각 |
| [테스트](testing.md) | 단위와 E2E · 테스트 러너와 타입 · 포트 0 · spy와 mock · 변이 확인 · 환경 의존과 flaky · 화면 테스트 |

## 여러 번 만난 원리

| 원리 | 만난 곳 |
|---|---|
| **타입은 사라지고 값만 남는다** | [`import type`](modules-types.md), [`as const`](modules-types.md), [DI](nest.md), [환경변수](node.md) |
| **빠른 실패** | [환경변수 검증](node.md), [부팅](node.md), [테스트 DB 확인](testing.md) |
| **조용한 실패가 가장 위험하다** | [스크립트 이름](tooling.md), [파일 패턴](tooling.md), [CORS 옵션](modules-types.md), [볼륨 경로](database.md), [이어 붙인 클래스와 글꼴 이름](css.md) |
| **문자열 `"false"`는 참이다** | [환경변수](node.md), [쿼리](errors-validation.md) |
| **허용 목록이 금지 목록보다 안전하다** | [hook](tooling.md), [CORS](http-security.md), [`forbidNonWhitelisted`](errors-validation.md), [테스트 DB](testing.md) |
| **캐시와 기본값은 확인하고 믿는다** | [Turborepo](tooling.md), [커넥션 풀](database.md), [제한 시간](database.md) |
| **순서가 결과를 바꾼다** | [flat config](tooling.md), [클래스 필드](modules-types.md), [`instanceof`](modules-types.md), [미들웨어](nest.md), [종료](node.md), [이스케이프](errors-validation.md), [테마 스크립트와 effect](react.md) |
| **통과했다고 동작하는 것은 아니다** | [종료 코드](tooling.md), [테스트와 빌드](testing.md), [변이 확인](testing.md), [재생된 E2E 성공](tooling.md), [jsdom과 브라우저](testing.md) |
