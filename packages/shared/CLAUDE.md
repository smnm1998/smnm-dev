# packages/shared

api(Nest)와 web(Next)이 함께 쓰는 타입과 상수. `tsc`로 `dist`까지 빌드해서 내보낸다.

## 넣는 것 / 넣지 않는 것
- 넣는다: API 요청 · 응답 타입, 에러 코드, enum 성격의 const 객체
- 넣지 않는다: 런타임 의존성(Nest, Next, React, zod, class-validator 등), Node · 브라우저 전용 API
  - 양쪽 런타임에서 모두 돌아야 하고, 의존성이 생기면 web 번들에 딸려 들어간다

## 작성 규칙
- 상대 경로 import는 `.js` 확장자를 붙인다 (`module: nodenext`)
- 타입은 `import type` (`verbatimModuleSyntax`가 강제)
- enum 대신 `as const` 객체 + 같은 이름의 유니온 타입 (`ErrorCode` 참고)
- 새 파일은 `src/index.ts`에서 다시 내보낸다

## 에러 코드
- 규칙은 `docs/conventions/api.md` 5번. 대문자 스네이크, 도메인 접두사 (`POST_NOT_FOUND`)
- 코드를 추가할 때는 `src/error-codes.ts` 한곳에만 추가한다

## 바꾼 뒤
- 앱은 `dist`를 읽는다. `pnpm dev` 중에는 다시 빌드되지 않으므로 `pnpm --filter @repo/shared build` 후 확인한다
- 쓰는 쪽 import: 값(`ErrorCode`)은 일반 import, 타입(`ProblemDetails`)은 `import type`