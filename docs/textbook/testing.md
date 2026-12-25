# 테스트

[차례](README.md)

## 1. 단위 테스트는 부품, E2E는 조립 (`01-3`, `01-4`)

**코드**: [to-problem-details.spec.ts](../../apps/api/src/common/exceptions/to-problem-details.spec.ts) · [errors.e2e-spec.ts](../../apps/api/test/errors.e2e-spec.ts)

| | 단위 테스트 | E2E |
|---|---|---|
| 대상 | 함수나 클래스 하나 | HTTP 요청부터 응답까지 |
| 지키는 것 | 규칙이 맞는가 | 등록, 순서, 헤더가 맞는가 |
| 놓치는 것 | 등록을 빠뜨려도 통과 | 세세한 분기 (다 하면 느리고 중복) |

`AppModule`에서 `APP_FILTER` 한 줄을 지우면 **단위 테스트 29개는 모두 통과하고 E2E 3개가 실패했다**. 부품은 멀쩡하고 조립만 틀렸기 때문이다.

**실패 테스트는 성공 테스트와 짝을 맞춘다.** 모든 요청을 거절하는 망가진 파이프도 "거절한다" 테스트는 통과한다. 마찬가지로 "헤더가 없어야 한다"는 테스트는 기능이 통째로 빠져도 통과한다.

<details><summary>Q. 단위 테스트가 모두 통과하는데 E2E가 왜 필요한가?</summary>

단위 테스트는 필터가 앱에 등록됐는지, 라우트가 없을 때도 같은 형식이 나가는지는 검사하지 않는다. 단위는 부품을, E2E는 조립을 보장한다.
</details>

---

## 2. 테스트 러너는 타입을 검사하지 않는다 (`01-3`, `01-4`)

**코드**: [vitest.config.ts](../../apps/api/vitest.config.ts) · [vitest.e2e.config.ts](../../apps/api/vitest.e2e.config.ts)

Vitest는 테스트를 실행하기 직전에 TS를 JS로 바꾼다. **타입을 지우기만 하고 검사하지 않는다.** 그래서 빠르지만, 타입 오류가 있어도 테스트는 통과할 수 있다. `typecheck`를 따로 돌리는 이유다.

빌드(tsc)와 테스트(Vitest)는 **서로 다른 변환기**를 쓴다. `emitDecoratorMetadata`를 꺼도 Vitest에서는 DI가 동작했다. 빌드 결과는 부팅에서 실패한다.

| 검사 | 잡는 것 |
|---|---|
| `typecheck` | 타입 오류 |
| `test` | 동작 오류 |
| `node dist/main.js` | 빌드 결과에서만 나는 오류 |

셋은 서로를 대신하지 못한다.

<details><summary>Q. 테스트가 모두 통과했는데 배포한 서버가 뜨지 않는다. 가능한 이유는?</summary>

테스트와 빌드의 변환기가 다르기 때문이다. 데코레이터 메타데이터처럼 변환기마다 다르게 처리하는 것이 있다. 빌드 결과를 실제로 띄워 확인해야 한다.
</details>

---

## 3. 포트 0과 열린 핸들 (`01-3`)

**코드**: [create-test-app.ts](../../apps/api/test/create-test-app.ts)

`createTestApp()`은 `listen()` 없이 `init()`까지만 한다. supertest가 **포트 0**으로 서버를 연다. 포트 0은 "비어 있는 포트를 골라 달라"는 뜻이다. 개발 서버가 떠 있거나 테스트가 병렬로 돌아도 충돌하지 않는다.

이 테스트는 mock이 아니다. 실제 TCP 소켓과 HTTP 파싱, Express와 Nest를 모두 지난다.

**프로세스가 끝나는 조건**: 이벤트 루프는 할 일(열린 소켓, 타이머, 서버)이 남아 있으면 끝나지 않는다. `afterAll`에서 `app.close()`를 부르는 이유다.

supertest는 `then`이나 `await`를 만나야 요청을 보낸다. 기다리지 않고 **보내기만** 하려면 `.then((res) => res)`를 붙인다.

<details><summary>Q. 테스트가 끝났는데 프로세스가 종료되지 않는다. 무엇을 의심하나?</summary>

닫지 않은 서버, DB 연결, 정리하지 않은 타이머처럼 이벤트 루프에 남은 핸들이다.
</details>

---

## 4. spy와 mock (`01-4`, `01-5`)

**코드**: [errors.e2e-spec.ts](../../apps/api/test/errors.e2e-spec.ts) (`vi.spyOn`) · [health.e2e-spec.ts](../../apps/api/test/health.e2e-spec.ts)

- **mock(가짜)**: 원래 함수를 대체해서 정해진 값을 돌려준다.
- **spy(감시)**: `vi.spyOn`은 **원래 함수를 그대로 실행**하면서 호출만 기록한다.

500 오류가 로그에 남는지는 `logger.error`에 spy를 붙여 확인한다. 실제 동작은 바뀌지 않는다.

DB가 꺼진 상황은 mock으로 흉내 내지 않고, **아무 서버도 없는 1번 포트**에 접속하게 했다. mock은 "Prisma가 오류를 던진다"는 가정까지 내가 정하게 된다. 실제로 접속하면 그 가정도 함께 확인된다.

<details><summary>Q. mock은 언제 쓰는 것이 맞나?</summary>

외부 결제처럼 실제로 호출할 수 없거나 비용이 큰 것, 재현하기 어려운 상황에 쓴다. 쉽게 진짜로 만들 수 있으면 진짜를 쓴다. mock이 많아지면 테스트가 내 가정만 확인한다.
</details>

---

## 5. 변이 확인: 테스트를 테스트하기 (`01-3`~`01-5`)

**코드**: [env.schema.spec.ts](../../apps/api/src/config/env.schema.spec.ts) · [assert-test-database.spec.ts](../../apps/api/test/assert-test-database.spec.ts)

테스트가 통과한다고 해서 그 테스트가 무언가를 지키는 것은 아니다. **규칙을 일부러 지워 보고 테스트가 실패하는지** 본다.

- CORS의 `protocol` 제한을 지웠는데 테스트가 모두 통과했다. 다른 규칙이 같은 입력을 먼저 막고 있었다. 그 규칙에만 걸리는 `ftp://` 케이스를 추가했다.
- 테스트 DB 확인을 "주소 어딘가에 `_test`가 있는가"로 바꾸자, 사용자 이름이 `blog_test`인 주소와 `blog_test_old`가 통과해서 테스트 2개가 실패했다.

**기대값은 손으로 적는다.** 구현에서 상수를 가져와 비교하면, 구현이 바뀔 때 기대값도 함께 바뀌어 아무것도 확인하지 못한다.

<details><summary>Q. 커버리지가 100%면 충분한가?</summary>

아니다. 커버리지는 코드가 실행됐는지만 센다. 결과를 제대로 확인했는지는 규칙을 망가뜨려 봐야 알 수 있다.
</details>

---

## 6. 환경 의존, 빠른 실패, flaky 테스트 (`01-5`)

**코드**: [global-setup.ts](../../apps/api/test/global-setup.ts) · [assert-test-database.ts](../../apps/api/test/assert-test-database.ts) · [database.e2e-spec.ts](../../apps/api/test/database.e2e-spec.ts)

E2E는 실제 DB가 떠 있어야 한다. 실패하면 먼저 **환경 문제인지 코드 문제인지** 나눈다.

| 증상 | 의심할 곳 |
|---|---|
| DB를 쓰는 테스트만 503, `ECONNREFUSED` | 환경 (DB가 꺼짐, 포트가 다름) |
| 기대값과 응답 내용이 다름 | 코드나 테스트 |

**시작하기 전에 멈춘다.** `globalSetup`은 모든 테스트 파일보다 먼저 한 번 실행된다. 여기서 두 가지를 확인한다.

```
Error: 테스트 DB가 아니라서 멈춤: "blog_dev" (예: blog_test)
Error: 테스트 DB에 연결할 수 없음. 먼저 실행: docker compose up -d --wait
```

- 테스트는 데이터를 지우므로, 개발 DB에 붙으면 데이터를 잃는다.
- `blog_dev`를 막는 대신 `_test`로 끝나는 이름만 허용한다. **허용 목록**은 새로운 이름이 생겨도 안전하다.
- 오류 메시지에 해결 명령까지 적는다.

**가끔 실패하는 테스트(flaky)**는 시간을 짐작해서 기다릴 때 자주 생긴다. `setTimeout` 대신 **조건이 될 때까지** 확인한다.

```ts
await expect.poll(countConnections).toBe(1);
```

<details><summary>Q. 개발 DB와 테스트 DB를 왜 나누나?</summary>

테스트는 매번 같은 상태에서 시작해야 해서 데이터를 지우고 다시 넣는다. 같은 DB를 쓰면 개발 데이터가 사라지고, 개발 중에 넣은 데이터 때문에 테스트 결과도 흔들린다.
</details>

<details><summary>Q. flaky 테스트는 어떻게 줄이나?</summary>

고정된 시간 대신 조건을 반복해서 확인하고, 고정 포트 대신 빈 포트를 쓰고, 테스트끼리 데이터를 나눠 쓰지 않는다.
</details>

---

## 7. 화면 테스트: 사용자가 찾는 방법으로 찾는다 (`01-6`)

**코드**: [theme-switcher.spec.tsx](../../apps/web/src/features/theme/theme-switcher.spec.tsx)

```ts
screen.getByRole("radio", { name: "다크" });
```

클래스 이름으로 찾으면 모양만 바꿔도 테스트가 깨진다. **역할과 이름**은 사용자와 스크린 리더가 화면을 이해하는 기준이라, 동작이 같으면 바뀌지 않는다. 역할로 찾을 수 없다면 접근성에 문제가 있다는 신호이기도 하다.

**가짜는 바깥 경계에만 둔다.** 테마 라이브러리까지 가짜로 바꾸면 "함수를 불렀다"만 확인할 뿐, 화면에 적용되고 저장되는지는 알 수 없다. 여기서는 OS 설정(`matchMedia`)만 흉내 낸다.

**jsdom은 화면을 그리지 않는다.** DOM은 흉내 내지만 위치와 크기를 계산하지 않아서, 요소의 `left`는 늘 0이고 `transform`도 나오지 않는다. 위치, 움직임, 실제 색은 진짜 브라우저로 확인한다.

<details><summary>Q. 테스트가 리팩터링할 때마다 깨진다. 무엇이 문제일 수 있나?</summary>

구현(클래스 이름, 내부 state, 호출 횟수)을 확인하고 있을 가능성이 크다. 사용자가 보는 결과를 확인하도록 바꾸면 동작이 같은 한 깨지지 않는다.
</details>
