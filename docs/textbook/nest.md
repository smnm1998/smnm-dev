# Nest의 구조

[차례](README.md)

## 1. 데코레이터는 함수다 (`01-3`)

**코드**: [app.module.ts](../../apps/api/src/app.module.ts) · [health.controller.ts](../../apps/api/src/health/health.controller.ts)

빌드 결과를 보면 `@Module({})`의 정체가 드러난다.

```js
let AppModule = class AppModule {};
AppModule = __decorate([Module({})], AppModule);
```

클래스를 정의한 직후, `Module({})`이 돌려준 함수에 그 클래스를 넘겨 호출한다. **클래스가 정의될 때 한 번** 실행되고, 인스턴스를 만들 때가 아니다.

Nest의 데코레이터가 하는 일은 `Reflect.defineMetadata`로 **꼬리표를 붙이는 것뿐**이다. 꼬리표를 읽고 조립하는 일은 나중에 `NestFactory`가 한다. 선언과 실행을 나누는 방식이다.

<details><summary>Q. `@Get()`이 붙는 순간 라우트가 등록되나?</summary>

아니다. 메서드에 `path`와 `method` 메타데이터만 붙는다. 실제 등록은 부팅할 때 `RouterExplorer`가 메타데이터를 읽어 Express 라우터에 연결하면서 일어난다.
</details>

---

## 2. DI: 필요한 것을 선언만 한다 (`01-3`, `01-4`)

**코드**: [prisma.service.ts](../../apps/api/src/prisma/prisma.service.ts) · [health.controller.ts](../../apps/api/src/health/health.controller.ts)

```ts
// 직접 만들기: 만드는 방법까지 알아야 함
class PostService { private repo = new PostRepository(new PrismaClient()); }

// 주입받기: 필요하다고 선언만 함
class PostService { constructor(private readonly repo: PostRepository) {} }
```

객체를 만들고 연결하는 제어권이 내 코드에서 프레임워크로 넘어간다. 이것이 **IoC(제어의 역전)**이고, DI는 IoC를 구현하는 방법이다. 이득은 바꿔 끼우기 쉽다는 것이다. 헬스체크 E2E는 `PrismaService`를 꺼진 DB에 연결된 것으로 바꿔 끼운다.

**Nest는 타입을 어떻게 아나?** TS 타입은 실행할 때 없다. `emitDecoratorMetadata`가 생성자 매개변수의 타입을 **값으로** 남긴다.

```js
__metadata("design:paramtypes", [Logger])
```

Nest는 이 배열을 읽고 "0번 자리에 `Logger` 인스턴스를 넣자"고 판단한다. **DI는 타입이 아니라 이 런타임 값으로 동작한다.** [`import type`](modules-types.md) 절의 함정이 여기서 나온다.

**Nest DI의 규칙**
- 프로바이더는 기본이 **싱글턴**이다. 앱 전체가 인스턴스 하나를 공유한다.
- **모듈은 경계다.** 다른 모듈의 프로바이더를 쓰려면 그쪽이 `exports`하고 이쪽이 `imports`해야 한다.

<details><summary>Q. `PrismaModule`을 `@Global()`로 한 이유와 단점은?</summary>

거의 모든 기능 모듈이 DB를 써서 매번 `imports`에 적는 것이 반복이기 때문이다. 단점은 의존 관계가 코드에 드러나지 않는 것이다. 설정, 로거, DB 같은 공통 기반에만 쓴다.
</details>

---

## 3. 부트스트랩: `NestFactory.create`가 하는 일 (`01-3`)

**코드**: [main.ts](../../apps/api/src/main.ts)

1. **스캔**: `AppModule`부터 `imports`를 따라가며 모듈 그래프를 만든다.
2. **인스턴스 생성**: 프로바이더마다 `design:paramtypes`를 읽고, **의존 대상을 먼저 만든 뒤** 넣는다. 못 찾으면 "Nest can't resolve dependencies"로 멈춘다.
3. **라우트 연결**: `init()` 때 컨트롤러의 메타데이터를 읽어 Express 라우터에 등록한다.
4. **`listen()`**: 포트를 연다. 아직 `init()`을 하지 않았으면 안에서 먼저 부른다.

`forRoot`가 붙은 모듈(`ConfigModule.forRoot()`)은 옵션을 받아 모듈 정의를 실행 중에 만드는 **동적 모듈**이다. `forRoot`는 앱에서 한 번 하는 설정, `forFeature`는 모듈별 설정에 쓰는 이름 관례다.

<details><summary>Q. "Nest can't resolve dependencies"가 나면 무엇을 확인하나?</summary>

① 그 프로바이더가 `providers`에 등록됐는지 ② 다른 모듈의 것이면 `exports`와 `imports`가 이어졌는지 ③ 주입받는 클래스를 `import type`으로 가져오지 않았는지 확인한다.
</details>

---

## 4. 요청 하나가 Node → Express → Nest를 지나는 길 (`01-3`)

**코드**: [health.controller.ts](../../apps/api/src/health/health.controller.ts)

**① Node**: HTTP 서버의 본질은 **요청마다 호출되는 함수 하나**다.

```js
const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") { /* 직접 JSON을 쓰고 끝냄 */ }
});
```

경로 분기, JSON 변환, 헤더 쓰기가 모두 개발자 몫이다. `res.end()`를 빠뜨리면 클라이언트가 계속 기다린다.

**② Express**: `express()`가 돌려주는 app은 **그 자체가 요청 처리 함수**(`req, res, next`)다. 라우터, 미들웨어 체인, `res.json()`을 더해 준다.

**③ Nest**: 메타데이터를 읽어 Express 라우터에 핸들러를 등록한다.

```
TCP 연결 → Node가 HTTP 파싱 → Express 라우터가 매칭
  → Nest가 감싼 핸들러 실행 → 반환값이 객체면 res.json()
```

상태 코드를 적지 않으면 POST는 201, 나머지는 200이다. 바꾸려면 `@HttpCode()`를 쓴다.

**Node는 연결과 파싱, Express는 라우팅과 미들웨어, Nest는 구조와 DI와 요청 파이프라인을 맡는다.** 그래서 어댑터만 바꾸면 Fastify로도 돌아간다.

<details><summary>Q. Nest를 쓸 줄 알면 Node를 안다고 할 수 있나?</summary>

Nest는 Node 위의 프레임워크다. "Node를 안다"는 질문은 보통 이벤트 루프, 비동기 처리, 모듈 시스템, 프로세스와 종료 신호, 스트림을 이해하는지를 묻는다. 기능은 몰라도 만들 수 있지만, 문제가 생기면 아래 층을 알아야 원인을 찾는다.
</details>

---

## 5. 실행 순서: 미들웨어부터 필터까지 (`01-3`, `01-4`)

**코드**: [setup-app.ts](../../apps/api/src/setup-app.ts) · [create-test-app.ts](../../apps/api/test/create-test-app.ts)

```
요청 → [Express 미들웨어: helmet, cors, body-parser] → [Nest 미들웨어: pino-http]
     → 가드 → 인터셉터(전) → 파이프 → 핸들러 → 인터셉터(후) → 응답
                 ↘ 어디서든 throw 하면 [예외 필터] → 응답
```

Express는 미들웨어와 라우트를 **등록한 순서대로 한 줄로 쌓고** 위에서부터 실행한다. 누가 응답을 끝내면 그 아래는 실행되지 않는다.

Nest는 `init()`에서 라우트를 등록한다. 그래서 `setupApp()`을 `init()` 뒤로 옮기면 helmet이 라우트 아래에 쌓이고, 실행될 기회가 없다. 순서만 바꿨는데 E2E 5개 중 보안 테스트 3개가 실패했다.

<details><summary>Q. helmet을 붙였는데 응답에 보안 헤더가 없다. 무엇을 의심하나?</summary>

등록 순서다. `init()`이나 `listen()` 뒤에 `app.use()`를 하면 라우트 핸들러가 먼저 응답을 끝낸다.
</details>

<details><summary>Q. 보안 설정을 `main.ts`에 바로 쓰지 않고 함수로 뺀 이유는?</summary>

E2E는 `main.ts`를 실행하지 않고 앱을 직접 만든다. 설정이 `main.ts`에만 있으면 테스트는 보안 헤더가 없는 앱을 검사한다. 한 함수로 모아 운영과 테스트가 같은 코드를 쓰게 했다.
</details>

---

## 6. 전역 등록: `APP_FILTER`, `APP_PIPE` (`01-4`)

**코드**: [app.module.ts](../../apps/api/src/app.module.ts)

`APP_FILTER`와 `APP_PIPE`는 "앱 전체에 거는 장치로 써라"라고 Nest에 알리는 특별한 토큰이다. 어느 모듈의 `providers`에 있든 **모든 라우트에** 적용된다. 테스트 모듈에 붙인 컨트롤러에도 걸린다.

| | `app.useGlobalFilters()` | `APP_FILTER` |
|---|---|---|
| 등록 위치 | `main.ts` | 모듈의 `providers` |
| DI | 직접 `new` 해서 넘김 | 주입받을 수 있음 |
| E2E | 같은 줄을 다시 써야 함 | `AppModule`을 쓰면 자동 적용 |

<details><summary>Q. 파이프를 `useGlobalPipes()`가 아니라 `APP_PIPE`로 등록한 이유는?</summary>

`useGlobalPipes()`는 `main.ts`에서만 적용된다. E2E에서 빠뜨리면 테스트 환경만 검증이 꺼진다. `APP_PIPE`는 `AppModule`을 쓰는 곳 어디서나 적용된다.
</details>
