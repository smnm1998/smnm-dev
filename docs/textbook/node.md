# Node 런타임

[차례](README.md)

## 1. 이벤트 루프: 스레드 하나로 여러 요청을 (`01-3`)

Node는 JS를 **스레드 하나**에서 실행한다. DB 조회나 네트워크 같은 I/O는 OS와 libuv에 맡기고, 끝나면 이어서 처리한다. 기다리는 동안 다른 요청을 처리하므로 스레드 하나로도 많은 요청을 다룬다.

반대로 **CPU를 오래 쓰는 동기 작업**(큰 JSON 파싱, 동기 해시 계산)을 하면 그동안 **모든 요청이 멈춘다**. Nest를 써도 똑같다.

여기서 이 책의 여러 내용이 이어진다.
- 로그 쓰기도 메인 스레드의 시간을 쓴다 ('로깅' 절).
- 여러 요청의 로그가 뒤섞이므로 요청 ID가 필요하다 ('로깅' 절).
- 요청 흐름 밖에서 난 오류는 필터가 못 잡는다 ([예외 필터](errors-validation.md)).
- 열린 소켓이나 타이머가 남으면 프로세스가 끝나지 않는다 ([포트 0](testing.md)).

<details><summary>Q. Node는 싱글 스레드인데 어떻게 많은 요청을 동시에 처리하나?</summary>

JS 실행만 스레드 하나다. I/O는 OS와 libuv가 처리하고, 기다리는 동안 이벤트 루프가 다른 요청을 진행한다. 그래서 I/O가 많은 서버에 유리하고, CPU 계산이 많은 작업은 워커 스레드나 별도 프로세스로 빼야 한다.
</details>

---

## 2. 환경변수: 경계에서 한 번 검증한다 (`01-3`, `01-5`)

**코드**: [env.schema.ts](../../apps/api/src/config/env.schema.ts) · [env.schema.spec.ts](../../apps/api/src/config/env.schema.spec.ts)

환경변수는 OS가 프로세스에 넘기는 **문자열 목록**이다.
- `PORT=4000`은 문자열 `"4000"`이다.
- `DEBUG=false`는 문자열 `"false"`이고, `if (process.env.DEBUG)`는 **참**이다.
- 키 이름을 틀리면 조용히 `undefined`가 된다.

프로그램 바깥에서 오는 값은 TS 타입이 보장하지 못한다. 그래서 **들어오는 지점에서 한 번** 검사하고 더 정확한 타입으로 바꾼다. "Parse, don't validate"라는 원칙이다.

| zod 메서드 | 하는 일 |
|---|---|
| `default` | 값이 없으면 채운다 |
| `refine` | 값은 그대로 두고 추가로 검사한다 |
| `transform` | 값을 바꾼다. 타입도 바뀐다 |
| `pipe` | 바뀐 결과를 다음 스키마로 다시 검사한다 |

`CORS_ORIGINS`는 `transform`으로 쉼표 문자열을 배열로 나누고, `pipe`로 원소마다 출처 형식을 검사한다.

`@nestjs/config`는 zod를 import하지 않는다. zod, Valibot 등이 공통으로 구현하는 `~standard` 속성(**Standard Schema**)만 본다. 오류 메시지에서 값은 가려지므로 비밀번호가 로그에 남지 않는다.

<details><summary>Q. 앱 코드에서 `process.env`를 직접 읽지 않는 이유는?</summary>

부팅할 때 한 검증을 건너뛰게 된다. 타입이 다시 `string | undefined`로 돌아가고, 키 오타도 조용히 지나간다. `ConfigService`를 거치면 검증되고 변환된 값을 타입과 함께 받는다.
</details>

<details><summary>Q. `DATABASE_URL`에 개발용 기본값을 두면 편하지 않나?</summary>

운영에서 설정이 빠진 것을 숨긴다. 환경마다 달라야 하는 값은 필수로 둔다.
</details>

---

## 3. 부팅 실패와 설정의 우선순위 (`01-3`)

**코드**: [main.ts](../../apps/api/src/main.ts) · [vitest.e2e.config.ts](../../apps/api/vitest.e2e.config.ts)

모듈 초기화 중에 오류가 나면 Nest는 로그를 남기고 **`process.exit(1)`**로 끝낸다.

```
Config validation error: DATABASE_URL: Invalid input: expected string, received undefined
```

경고만 남기고 떠 있으면 배포 플랫폼은 정상 배포로 보고 트래픽을 보낸다. exit 1로 죽으면 배포가 실패로 표시되고, 이전 버전이 계속 서비스된다. 이것이 부팅 단계의 **빠른 실패(fail fast)**다.

**우선순위**: 로컬 설정 파일의 값과 이미 있던 `process.env`가 겹치면 **`process.env`가 이긴다**. 그래서 같은 빌드를 로컬에서는 파일 값으로, 배포 환경에서는 플랫폼이 넣은 값으로 실행한다. 12-Factor App의 "설정은 환경에 둔다" 원칙이다.

<details><summary>Q. E2E용 환경변수를 테스트 설정에 직접 넣은 이유는?</summary>

로컬 설정 파일에 기대면 내 PC에서는 통과하고, 그 파일이 없는 CI에서는 실패한다. 테스트 설정에 두면 어디서 돌려도 결과가 같다.
</details>

---

## 4. 로깅: 로그 한 줄의 비용 (`01-3`)

**코드**: [logger.options.ts](../../apps/api/src/logger/logger.options.ts) · [logger.options.spec.ts](../../apps/api/src/logger/logger.options.spec.ts)

로그도 I/O다. 요청마다 남기면 비용이 요청 수만큼 곱해진다.

**pino가 빠른 이유**
- 메인 스레드에서는 JSON으로 바꿔 쓰기만 한다. 작은 쓰기를 모아서 내보내 시스템 호출을 줄인다.
- 색을 입히는 일(pino-pretty)은 `transport`로 **워커 스레드**에서 한다. 개발 환경에서만 쓴다.
- 운영에서는 JSON 그대로 내보낸다. 수집 도구가 필드 단위로 검색할 수 있다.

**대가**: 모아서 쓰거나 다른 스레드로 넘기면, 프로세스가 갑자기 죽을 때 마지막 로그가 사라질 수 있다.

**요청 ID**: 이벤트 루프는 요청을 번갈아 처리하므로 로그가 뒤섞인다. 줄마다 ID가 있어야 한 요청의 로그를 묶을 수 있다. `X-Request-Id` 응답 헤더로도 돌려준다.

**가리기(redact)**: 로그는 볼 수 있는 사람이 많고 오래 남는다. 토큰이 남으면 로그를 보는 사람이 그 사용자로 행세할 수 있다. 실제 요청을 보내 출력된 바이트에 비밀값이 없는지 테스트한다.

<details><summary>Q. 요청 ID는 클라이언트가 보낸 값을 써야 하나?</summary>

여러 서비스를 거치는 추적에는 이어받는 편이 좋다. 하지만 그대로 믿으면 임의의 값으로 로그가 오염된다. 지금은 서버가 만들고, 나중에 이어받아야 하면 형식을 검증한 뒤에 받는다.
</details>

---

## 5. 우아한 종료(graceful shutdown) (`01-5`)

**코드**: [main.ts](../../apps/api/src/main.ts) (`enableShutdownHooks`) · [prisma.service.ts](../../apps/api/src/prisma/prisma.service.ts) · [database.e2e-spec.ts](../../apps/api/test/database.e2e-spec.ts)

배포로 서버를 교체할 때 플랫폼은 옛 서버에 `SIGTERM`을 보낸다. 처리 중인 요청을 마치고 자원을 정리한 뒤 꺼지는 것이 우아한 종료다.

처리 도중에 `SIGTERM`을 보낸 결과다.

| `enableShutdownHooks()` | 처리 중이던 요청 |
|---|---|
| 없음 | 응답 없이 끊김 |
| 있음 | 200으로 완료한 뒤 종료 |

**DB 연결은 언제 닫아야 하나?** Nest의 종료 순서는 이렇다.

```
onModuleDestroy → beforeApplicationShutdown → HTTP 서버 닫기 → onApplicationShutdown
                                              (요청 완료를 기다림)
```

| `$disconnect()` 위치 | 요청 | 종료 후 남은 연결 |
|---|---|---|
| `onModuleDestroy` | 성공 | **1개** |
| `onApplicationShutdown` | 성공 | **0개** |

일찍 닫으면 처리 중이던 요청의 다음 쿼리가 **연결을 다시 연다**. 그 연결은 아무도 닫지 않는다. 자원은 **그것을 쓰는 쪽이 모두 끝난 뒤** 닫는다.

<details><summary>Q. 프로세스가 죽으면 연결도 끊기는데 왜 직접 닫나?</summary>

OS가 소켓을 정리하는 것은 맞다. 하지만 훅 없이 죽으면 처리 중인 요청까지 끊긴다. 테스트처럼 앱만 닫고 프로세스는 살아 있는 경우에는 연결이 남는다.
</details>
