# API 공통 규칙

> 확정: 2026-12-11. 원칙은 **표준이나 업계 관례가 있으면 그것을 따른다.** 바꿀 때는 `decisions.md`에 "변경" 행을 추가한다.

## 1. URL · 메서드

- 리소스 이름은 복수 명사로 쓰고, 경로는 kebab-case로 쓴다.
  - 예: `/posts`, `/posts/:id/comments`, `/auth/refresh-token`
- 메서드 의미는 RFC 9110을 따른다.

  | 메서드 | 용도 |
  |---|---|
  | GET | 조회 |
  | POST | 생성 |
  | PATCH | 부분 수정 |
  | PUT | 전체 교체 (거의 안 씀) |
  | DELETE | 삭제 |

- 공개 글은 slug로 조회한다: `GET /posts/slug/:slug`. 관리자 API는 id로 조회한다.
- 버전 접두사(`/v1`)는 붙이지 않는다. 클라이언트가 우리 프론트 하나뿐이라서다. 필요해지면 Nest URI versioning으로 추가한다.

## 2. 데이터 형식

- JSON 키는 camelCase로 쓴다.
- 날짜는 ISO 8601 / RFC 3339 UTC 문자열로 쓴다.
  - 예: `"2026-12-11T04:00:00.000Z"`
- 값이 없으면 키를 빼지 않고 `null`로 내려준다.

## 3. 성공 응답: 감싸지 않음

- 단건 응답은 리소스를 그대로 반환한다. `{ success, data }` 같은 겉봉투는 쓰지 않는다.
  - 성공과 실패는 HTTP 상태 코드로 구분한다.
- 상태 코드는 아래처럼 쓴다.

  | 상황 | 상태 코드 |
  |---|---|
  | 조회 | `200` |
  | 생성 | `201` (`Location` 헤더 포함) |
  | 본문이 없는 성공(삭제, 좋아요 취소 등) | `204` |

- 목록 응답만 아래 형식으로 통일한다(4번).

## 4. 페이지네이션

| 대상 | 방식 | 요청 | 응답 |
|---|---|---|---|
| 글 목록, 태그/시리즈별 목록, 검색, 관리자 목록 | **offset** (페이지 번호) | `?page=1&limit=10` | `{ items, page, limit, total }` |
| 댓글 | **cursor** (무한 스크롤) | `?cursor=<id>&limit=20` | `{ items, nextCursor }`, 마지막이면 `nextCursor: null` |

- `page`는 1부터 시작한다.
- `limit`에는 서버가 최댓값을 둔다(예: 50).
- cursor 값은 클라이언트가 해석하지 않는 문자열로 취급한다.

## 5. 에러 응답: RFC 9457 Problem Details

- `Content-Type: application/problem+json`
- 표준 필드에 확장 필드 `code`(앱 에러 코드)와 `errors`(검증 실패 목록)를 더한다.

```json
{
  "type": "about:blank",
  "title": "Not Found",
  "status": 404,
  "detail": "글을 찾을 수 없습니다.",
  "instance": "/posts/slug/hello-world",
  "code": "POST_NOT_FOUND"
}
```

검증 실패(400)일 때만 `errors`가 붙는다. 형식은 RFC 9457 본문의 예시를 따른다.

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "요청 값이 올바르지 않습니다.",
  "code": "VALIDATION_FAILED",
  "errors": [{ "pointer": "#/title", "detail": "제목은 필수입니다." }]
}
```

| 필드 | 의미 |
|---|---|
| `type` | 문제 유형 URI. 별도 문서를 두지 않으므로 `about:blank` |
| `title` | 상태 코드의 표준 문구 (`about:blank`일 때 규칙) |
| `status` | HTTP 상태 코드 (본문에도 중복 기재) |
| `detail` | 사람이 읽는 설명. **화면에 그대로 보여줘도 되는 문장만** 넣는다 |
| `instance` | 요청 경로 |
| `code` | 앱 에러 코드. **프론트는 분기할 때 이 값만 본다** |
| `errors` | 검증 실패 항목. `pointer`는 JSON Pointer |

### 에러 코드 규칙

- 대문자 스네이크로 쓰고, 앞에 도메인 이름을 붙인다.
  - 예: `AUTH_TOKEN_EXPIRED`, `POST_NOT_FOUND`, `POST_SLUG_CONFLICT`, `COMMENT_FORBIDDEN`
- 공통 코드: `VALIDATION_FAILED`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `RATE_LIMITED`, `INTERNAL_ERROR`
- `packages/shared`의 const 객체 하나에 모아서 Nest와 Next가 함께 쓴다.
- 도메인 코드가 없는 Nest · Express 예외는 상태 코드로 코드를 정한다. 표에 없는 4xx(413 등)는 상태 코드를 유지하고 `BAD_REQUEST`, 5xx는 `INTERNAL_ERROR`.
- 500 응답에는 내부 메시지와 스택을 절대 넣지 않는다. 자세한 내용은 서버 로그(pino)에만 남긴다.

### 상태 코드 기준

| 코드 | 언제 |
|---|---|
| 400 | DTO 검증 실패(`VALIDATION_FAILED`), 잘못된 요청 형식(`BAD_REQUEST`, 깨진 JSON 등) |
| 401 | 로그인 안 됨, 토큰 만료 또는 무효 |
| 403 | 로그인했지만 권한 없음 (관리자 전용, 남의 댓글) |
| 404 | 리소스 없음 |
| 409 | 충돌 (slug 중복, 이미 누른 좋아요) |
| 422 | 쓰지 않음. 검증 실패는 400으로 통일 |
| 429 | 요청 제한 초과 (throttler) |
| 500 | 예상하지 못한 서버 오류 |
