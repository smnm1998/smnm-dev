# 예외와 검증

[차례](README.md)

## 1. 예외 필터가 잡는 것과 못 잡는 것 (`01-4`)

**코드**: [problem-details.filter.ts](../../apps/api/src/common/exceptions/problem-details.filter.ts) · [errors.e2e-spec.ts](../../apps/api/test/errors.e2e-spec.ts) · 규칙: [api.md](../conventions/api.md) 5번

필터는 **마지막 그물**이다. 가드, 파이프, 핸들러, 인터셉터 어디서 던져도 필터로 온다. 라우트가 없을 때의 404와 깨진 JSON(400), 본문 초과(413)도 Nest가 예외로 바꿔 넘겨 준다. 그래서 응답 형식을 한곳에서 정한다.

```ts
sync()  { throw new Error() }                         // ① 잡힌다
async f() { await something(); throw new Error() }    // ② 잡힌다 (Nest가 await 한다)
later() { setTimeout(() => { throw new Error() }, 10); return "ok"; }  // ③ 못 잡는다
```

③의 콜백은 핸들러가 끝난 뒤 이벤트 루프의 **다른 턴**에서 실행된다. 그때 콜 스택에는 Nest의 `try`가 없다.

```
GET /lab/later → 200 "ok"        ← 응답은 이미 나감
(10ms 뒤) Error: timer boom
GET /health → 연결 실패           ← 서버 전체가 죽음
```

`await` 없이 던져 둔 Promise가 실패해도 마찬가지다. `no-floating-promises` 린트가 이 실수를 막는다.

**500 응답에는 내부 정보를 넣지 않는다.** 예상하지 못한 오류의 메시지에는 DB 주소나 테이블 이름이 섞인다. 응답에는 고정 문장만, 원인은 로그에만 남긴다.

<details><summary>Q. 500에 원인을 안 넣으면 디버깅은 어떻게 하나?</summary>

필터가 원인과 스택을 요청 ID와 함께 로그에 남긴다. 사용자가 받은 `X-Request-Id`로 해당 로그를 찾는다.
</details>

---

## 2. `Error.cause`: 감싸도 원인을 잃지 않기 (`01-4`, `01-5`)

**코드**: [app.exception.ts](../../apps/api/src/common/exceptions/app.exception.ts) · [health.controller.ts](../../apps/api/src/health/health.controller.ts)

```ts
try {
  await this.prisma.$queryRaw`SELECT 1`;
} catch (error) {
  throw new ServiceUnavailableException(undefined, { cause: error });
}
```

예외를 더 의미 있는 것으로 바꿔 던질 때, 원래 오류를 `cause`에 담는다.
- **응답**: 보여 줘도 되는 문장만 나간다.
- **로그**: `cause`를 따라가 원래 오류(`ECONNREFUSED`)를 본다.

이 프로젝트의 필터는 **5xx만** 로그에 남긴다. 4xx의 `cause`는 어디에도 기록되지 않는다.

<details><summary>Q. 예외를 다시 던질 때 `cause`를 넘기는 이유는?</summary>

사용자에게 보여 줄 메시지와 디버깅에 필요한 원인을 나누기 위해서다. `cause`가 없으면 감싸는 순간 원래 오류와 스택이 사라진다.
</details>

---

## 3. ValidationPipe: 핸들러에 들어가기 전 검문소 (`01-4`)

**코드**: [create-validation-pipe.ts](../../apps/api/src/common/validation/create-validation-pipe.ts) · [create-validation-pipe.spec.ts](../../apps/api/src/common/validation/create-validation-pipe.spec.ts)

파이프는 **핸들러 인자마다 한 번씩** 실행된다.

1. `plainToInstance`: JSON 객체를 DTO 인스턴스로 바꾼다.
2. `validate`: 데코레이터 규칙을 검사한다.
3. 실패하면 `exceptionFactory`가 만든 예외를 던진다.
4. 성공하면 인스턴스를 핸들러에 넘긴다(`transform: true`).

| 옵션 | 효과 |
|---|---|
| `whitelist` | 규칙이 없는 키를 지운다 |
| `forbidNonWhitelisted` | 지우는 대신 400으로 거절한다 |

**중첩 DTO에는 `@ValidateNested`와 `@Type`을 짝으로 붙인다.** `@Type`이 없으면 안쪽이 평범한 객체로 남아 규칙이 없고, 모든 키가 거절된다.

```
@Type 있음: "name must be a string"
@Type 없음: "property name should not exist"
```

<details><summary>Q. 모르는 키를 조용히 지우지 않고 왜 거절하나?</summary>

지우면 프론트의 필드명 오타(`titel`)가 "값이 저장 안 됨"으로만 나타나서 원인을 찾기 어렵다. `isAdmin` 같은 끼워 넣기 시도도 흔적 없이 사라진다. 거절하면 바로 드러난다.
</details>

---

## 4. 오류 트리를 JSON Pointer 목록으로 (`01-4`)

**코드**: [to-validation-error-items.ts](../../apps/api/src/common/validation/to-validation-error-items.ts) · [to-validation-error-items.spec.ts](../../apps/api/src/common/validation/to-validation-error-items.spec.ts)

class-validator의 오류는 **틀린 곳만 가지가 생기는 트리**다. 메시지는 잎에 있고, 배열 인덱스도 `"1"` 같은 문자열 키다.

```
toValidationErrorItems([title, tags], "#")
├─ title → "#/title"
└─ tags  → (메시지 없음)
     └─ "1" → (메시지 없음)
          └─ name → "#/tags/1/name"
```

트리는 **재귀**로 푸는 것이 자연스럽다. "내 메시지 + 자식에게 같은 함수 호출"이면 깊이와 상관없이 끝까지 내려간다. `flatMap`이 결과를 한 줄로 편다.

**이스케이프 순서**: JSON Pointer(RFC 6901)는 `/`로 경로를 나눈다. 키 안의 `~`는 `~0`, `/`는 `~1`로 바꾼다. **`~`를 먼저** 바꿔야 한다.

```
"a/b~c"
~ 먼저: "a/b~0c" → "a~1b~0c"   ✅
/ 먼저: "a~1b~c" → "a~01b~0c"  ❌ 방금 만든 ~1의 ~가 또 바뀜
```

<details><summary>Q. 재귀가 너무 깊어질 위험은 없나?</summary>

깊이는 DTO의 중첩 깊이를 넘지 못하고, 본문 크기도 제한돼 있다. 깊이를 믿을 수 없는 입력이라면 스택 배열을 쓰는 반복문으로 바꾼다.
</details>

---

## 5. 쿼리 파라미터는 항상 문자열이다 (`01-4`)

**코드**: 규칙 [apps/api/CLAUDE.md](../../apps/api/CLAUDE.md) "예외 · 검증"

URL의 `?page=2`는 텍스트다. 숫자로 저절로 바뀌지 않는다.

```
@IsInt()                         ?page=2       → 400 "page must be an integer number"
@Type(() => Number) @IsInt()     ?page=2       → { page: 2 }
@Type(() => Boolean)             ?draft=false  → { draft: true }    ← 함정
@Transform(v === "true")         ?draft=false  → { draft: false }
```

`Boolean("false")`는 `true`다. 비어 있지 않은 문자열은 모두 truthy이기 때문이다. 불리언은 문자열을 직접 비교한다. [환경변수](node.md)의 `DEBUG=false`와 같은 함정이다.

<details><summary>Q. 쿼리의 불리언을 `@Type(() => Boolean)`으로 바꾸면 안 되는 이유는?</summary>

내부에서 `Boolean("false")`를 호출해 `true`가 된다. `?draft=false`로 요청해도 초안이 나오는 버그가 생긴다.
</details>
