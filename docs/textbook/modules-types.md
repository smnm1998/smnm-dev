# 모듈과 타입

[차례](README.md)

## 1. ESM과 CommonJS: 왜 `.ts`인데 `.js`로 import하나 (`01-3`)

**코드**: [apps/api/package.json](../../apps/api/package.json) (`"type": "module"`) · [apps/api/src/main.ts](../../apps/api/src/main.ts)

Node가 먼저 **CommonJS**(`require`)를 만들었고, 2015년에 언어 표준으로 **ESM**(`import`)이 생겼다. 그래서 두 방식이 공존한다.

| | CommonJS | ESM |
|---|---|---|
| 불러오는 시점 | `require()`가 호출될 때 동기로 | 실행 전에 import를 정적으로 분석 |
| 경로 | 확장자와 `/index.js`를 찾아 준다 | **정확한 경로**여야 한다 |
| 내보낸 값 | `module.exports` 객체를 건네준다. 꺼내 둔 값은 나중에 바뀌어도 따라가지 않는다 | 원본에 대한 실시간 연결(live binding) |
| 최상단 `await` | 불가 | 가능 |
| `__dirname` | 있음 | 없음 (`import.meta.dirname`) |

Node는 가장 가까운 `package.json`의 `"type"`을 보고 `.js`가 어느 쪽인지 정한다. `.mjs`는 항상 ESM, `.cjs`는 항상 CommonJS다.

**TypeScript는 import 경로를 고쳐 쓰지 않는다.** 타입만 지우고 경로는 그대로 둔다. 실제 빌드 결과다.

```js
// dist/main.js
import { AppModule } from "./app.module.js";
const app = await NestFactory.create(AppModule);
```

실행되는 것은 `dist/main.js`이고 옆에 있는 파일은 `dist/app.module.js`다. 그래서 소스에서도 처음부터 `.js`로 쓴다.

<details><summary>Q. ESM 프로젝트에서 TS 파일을 import할 때 왜 `.js`를 쓰나?</summary>

TS는 경로를 고쳐 쓰지 않고, 실행되는 것은 컴파일된 `.js`다. ESM은 확장자를 찾아 주지 않으므로 실행 시점의 정확한 경로를 적어야 한다. `module: nodenext`가 이 규칙을 타입 검사에서 미리 확인한다.
</details>

---

## 2. 타입은 사라지고 값만 남는다: `import type` (`01-3`, `01-4`)

**코드**: [problem-details.filter.ts](../../apps/api/src/common/exceptions/problem-details.filter.ts) · [errors-test.controller.ts](../../apps/api/test/errors-test.controller.ts) · [apps/api/tsconfig.json](../../apps/api/tsconfig.json) (`verbatimModuleSyntax`)

이 프로젝트에서 가장 여러 번 만난 원리다. 인터페이스와 타입은 컴파일하면 사라지고, 클래스와 상수 같은 **값만** 실행 시점에 남는다. `import type`은 통째로 지워진다.

| 가져오는 것 | 방법 |
|---|---|
| 인터페이스, 타입 별칭 | `import type` |
| 상수, 함수 | 일반 import |
| **DI로 주입받는 클래스** | **일반 import** |
| **DTO 클래스** | **일반 import** |

**함정 ①: 주입받는 클래스를 `import type`으로 가져오면** Nest가 읽을 기록이 `Function`으로 바뀐다.

```
tsc, eslint, nest build → 모두 exit 0
dist: __metadata("design:paramtypes", [Function])   ← Logger가 사라짐
node main.js → UnknownDependenciesException: Nest can't resolve dependencies
```

**함정 ②: DTO를 `import type`으로 가져오면** 파이프가 규칙 없는 클래스로 검증해서, **올바른 요청까지 거절한다**.

```
{"title":"ok"} → 400 "property title should not exist"
```

둘 다 정적 검사를 모두 통과하고 실행해야 드러난다. 그래서 규칙 문서와 E2E로 막는다.

반대 방향의 실수, 즉 인터페이스를 일반 import로 가져오는 것은 `verbatimModuleSyntax`가 TS1484로 잡는다.

<details><summary>Q. `import type` 누락을 ESLint `consistent-type-imports`로 잡으면 안 되나?</summary>

`emitDecoratorMetadata`가 켜져 있으면 이 규칙은 데코레이터가 있는 파일을 검사하지 않는다. 메타데이터에 클래스 값이 필요한지 확신할 수 없어서 일부러 건너뛴다. `verbatimModuleSyntax`는 인터페이스와 타입만 잡고 클래스는 건드리지 않아서 데코레이터 파일에서도 안전하다.
</details>

---

## 3. `enum` 대신 `as const` 객체 (`01-4`)

**코드**: [error-codes.ts](../../packages/shared/src/error-codes.ts)

`enum`은 타입처럼 보이지만 런타임 코드를 만드는 TS 전용 문법이다. 타입만 지우는 실행 방식과 맞지 않는다. `as const` 객체는 평범한 JS 객체이고, 타입은 거기서 뽑는다.

```ts
typeof ErrorCode                            // { readonly NOT_FOUND: "NOT_FOUND"; ... }
keyof typeof ErrorCode                      // 키들의 유니온
(typeof ErrorCode)[keyof typeof ErrorCode]  // 값들의 유니온
```

값과 타입은 **이름 공간이 따로**라서 둘 다 `ErrorCode`라고 부를 수 있다.

`as const`를 빼면 `"NOT_FOUND"`라는 리터럴 타입이 `string`으로 넓어진다(widening). 그러면 오타 `"NOT_FOUN"`이 통과한다.

```
as const 있음: TS2820: Type '"NOT_FOUN"' is not assignable ... Did you mean '"NOT_FOUND"'?
as const 없음: exit 0
```

<details><summary>Q. TS `enum` 대신 `as const` 객체를 쓴 이유는?</summary>

enum은 TS 전용이고 런타임 코드를 따로 만든다. `as const` 객체는 평범한 JS 값이면서, 리터럴 유니온 타입을 뽑아 오타를 컴파일 단계에서 잡을 수 있다.
</details>

---

## 4. 클래스 필드는 선언이 아니라 대입이다: `declare` (`01-4`)

**코드**: [app.exception.ts](../../apps/api/src/common/exceptions/app.exception.ts)

부모가 넣은 `errorCode`의 타입만 좁히려고 이렇게 쓰면 값이 사라진다.

```ts
class AppException extends HttpException {
  readonly errorCode!: ErrorCode;   // 타입만 좁히려는 의도
}
```

실행 순서가 **부모 생성자 → 자식 필드 초기화 → 자식 생성자 나머지**이기 때문이다. 부모가 넣은 값을 자식 필드가 `undefined`로 덮는다. `target`이 ES2022 이상이면 기본으로 이렇게 동작한다(`useDefineForClassFields`).

```
tsc:    error TS2612: Property 'errorCode' will overwrite the base property
Vitest: AssertionError: expected undefined to be 'NOT_FOUND'
```

`declare readonly errorCode: ErrorCode`는 "타입 정보만 바꾸고 JS 코드는 만들지 마라"는 뜻이다. 부모의 값이 살아남는다.

<details><summary>Q. `ValidationException`의 `errors` 필드에는 왜 `declare`가 필요 없나?</summary>

부모에 없는 새 필드라 덮어쓸 값이 없다. 매개변수 프로퍼티(`readonly errors`)는 `super()` 다음에 `this.errors = errors`를 실행하므로 바로 채워진다.
</details>

---

## 5. `instanceof`는 프로토타입 체인을 따라 올라간다 (`01-4`)

**코드**: [to-problem-details.ts](../../apps/api/src/common/exceptions/to-problem-details.ts) · [validation.exception.ts](../../apps/api/src/common/exceptions/validation.exception.ts)

```
ValidationException 인스턴스
  → ValidationException.prototype → AppException.prototype
  → HttpException.prototype → Error.prototype → Object.prototype
```

`a instanceof B`는 이 체인 어딘가에 `B.prototype`이 있는지 묻는다. 그래서 검증 예외는 `AppException` 검사에도, `HttpException` 검사에도 `true`다.

`if` 사슬은 처음 맞는 분기만 실행한다. **자식을 먼저, 부모를 나중에** 검사해야 한다.

<details><summary>Q. `AppException` 검사를 `ValidationException` 검사보다 위에 두면?</summary>

검증 예외도 `AppException` 분기에 걸린다. 400 `VALIDATION_FAILED`는 나가지만 `errors`가 빠져서, 프론트가 어느 필드가 틀렸는지 알 수 없다.
</details>

---

## 6. `satisfies`: 타입이 `any`인 자리에서 오타 잡기 (`01-3`)

**코드**: [setup-app.ts](../../apps/api/src/setup-app.ts)

Nest의 `enableCors(options?: any)`는 인자가 `any`라서 옵션 이름이 틀려도 통과한다. cors는 모르는 옵션을 조용히 무시한다.

```
satisfies 있음: error TS2561: 'exposeHeaders' does not exist in type 'CorsOptions'. Did you mean ...
satisfies 없음: exit 0
```

`x satisfies T`는 **x가 T에 맞는지 검사만 하고, x의 타입은 그대로 둔다**. `const o: T = x`는 타입이 `T`로 넓어진다.

<details><summary>Q. 타입 표기(`: T`), 단언(`as T`), `satisfies`의 차이는?</summary>

`: T`는 검사하고 타입을 `T`로 바꾼다. `as T`는 검사를 느슨하게 하고 개발자의 말을 믿는다. `satisfies T`는 검사하되 원래의 좁은 타입을 유지한다.
</details>
