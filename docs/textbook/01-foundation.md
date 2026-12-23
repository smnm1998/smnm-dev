# 기본기 교과서 1권: 기반 세팅

`01-1`부터 `01-5`까지 만들면서 나온 기본기를 주제별로 묶었다. 결과와 숫자는 이 프로젝트에서 직접 실행해서 얻은 값이다.

- 절마다 **관련 코드 → 설명 → 면접 질문** 순서다.
- 면접 질문의 답은 접어 두었다. 먼저 소리 내어 답해 보고 펼친다.
- 제목 옆 괄호는 그 내용을 배운 티켓이다.

## 차례

| 부 | 절 |
|---|---|
| **1부. 저장소와 도구** | 1 Turborepo · 2 workspace와 `exports` · 3 ESLint · 4 tsconfig · 5 커밋 hook · 6 종료 코드와 CI · 7 main 보호 · 8 공급망 보안 |
| **2부. 모듈과 타입** | 9 ESM · 10 `import type` · 11 `as const` · 12 클래스 필드 · 13 `instanceof` · 14 `satisfies` |
| **3부. Nest의 구조** | 15 데코레이터 · 16 DI · 17 부트스트랩 · 18 요청의 길 · 19 실행 순서 · 20 전역 등록 |
| **4부. Node 런타임** | 21 이벤트 루프 · 22 환경변수 · 23 부팅 실패 · 24 로깅 · 25 우아한 종료 |
| **5부. HTTP와 보안** | 26 출처와 CORS · 27 preflight · 28 보안 헤더 · 29 응답 증폭 |
| **6부. 예외와 검증** | 30 예외 필터 · 31 `Error.cause` · 32 ValidationPipe · 33 오류 트리와 JSON Pointer · 34 쿼리는 문자열 |
| **7부. 데이터베이스** | 35 Docker · 36 Prisma · 37 접속 주소 · 38 커넥션 풀 · 39 헬스체크 · 40 `pg_stat_activity` |
| **8부. 테스트** | 41 단위와 E2E · 42 테스트 러너와 타입 · 43 포트 0 · 44 spy와 mock · 45 변이 확인 · 46 환경 의존과 flaky |

---

# 1부. 저장소와 도구

## 1. Turborepo: 작업 그래프와 캐시 (`01-1`, `01-5`)

**코드**: [turbo.json](../../turbo.json) · [package.json](../../package.json)

Turborepo는 패키지마다 있는 같은 이름의 스크립트를 찾아 **순서를 지키며 동시에** 실행하고, 결과를 캐시한다.

| 설정 | 의미 |
|---|---|
| `"^build"` | **내가 의존하는 패키지들의** build를 먼저 끝낸다 |
| `"generate"` (`^` 없음) | **내 패키지의** generate를 먼저 끝낸다 |
| `inputs` | 이 파일들이 그대로면 다시 실행하지 않는다 |
| `outputs` | 캐시에 저장했다가 되돌릴 결과물 |
| `persistent: true` | 끝나지 않는 작업(개발 서버) |

**캐시 원리**: 소스, 설정, 의존성으로 해시를 만든다. 같은 해시가 있으면 실행하지 않고 저장된 결과를 보여 준다.

여기서 나오는 함정이 두 가지 있다.
- **해시에 안 들어간 변경은 무시된다.** 처음에 `lint`를 `{}`로 두었더니 공용 ESLint 규칙을 바꿔도 다른 패키지는 옛 캐시를 썼다. `^build`를 넣자 의존하는 패키지의 변경이 해시에 들어갔다.
- **`outputs`를 빠뜨리면** "성공했다고 나오는데 파일이 없는" 상태가 된다.

스크립트 이름을 틀리면 turbo는 그 패키지를 **조용히 건너뛴다**. `generate`를 `generated`로 적었을 때 에러가 나지 않았다.

<details><summary>Q. 공용 패키지의 규칙을 바꿨는데 CI가 통과했다. 무엇을 의심하나?</summary>

캐시다. 의존하는 패키지의 변경이 작업 해시에 들어가지 않으면 옛 결과를 그대로 쓴다. `dependsOn: ["^build"]`로 연결돼 있는지 확인한다.
</details>

---

## 2. workspace 패키지와 `exports` (`01-4`)

**코드**: [packages/shared/package.json](../../packages/shared/package.json) · [packages/shared/src/index.ts](../../packages/shared/src/index.ts) · [pnpm-workspace.yaml](../../pnpm-workspace.yaml)

`"@repo/shared": "workspace:*"`를 적고 설치하면 pnpm이 심볼릭 링크를 만든다.

```
apps/api/node_modules/@repo/shared → ../../../packages/shared
```

`import { ErrorCode } from "@repo/shared"`를 만나면 `package.json`의 `exports`를 본다.
- **Node**는 `default`를 따라 `dist/index.js`를 읽는다.
- **TypeScript**는 `types`를 따라 `dist/index.d.ts`를 읽는다.

둘 다 `dist`를 보기 때문에, 빌드하지 않으면 둘 다 실패한다.

```
$ node run.mjs
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../@repo/shared/dist/index.js'
$ tsc -p .
error TS2307: Cannot find module '@repo/shared' or its corresponding type declarations.
```

그래서 shared를 고치면 `pnpm --filter @repo/shared build`가 필요하고, turbo 작업에는 `^build`가 필요하다.

**`exports`는 입구이자 벽이다.** 적힌 경로만 밖에서 가져올 수 있다. 내부 파일을 직접 import하면 `ERR_PACKAGE_PATH_NOT_EXPORTED`가 난다. 덕분에 내부 구조를 바꿔도 쓰는 쪽이 깨지지 않는다.

<details><summary>Q. 공용 패키지를 TS 소스 그대로 쓰지 않고 빌드해서 쓰는 이유는?</summary>

쓰는 쪽마다 TS를 처리하는 방식이 다르기 때문이다. Nest는 빌드된 JS를 Node가 실행하므로 `exports`의 끝에 JS가 있어야 한다. `dist`로 빌드해 두면 Node, tsc, Next 번들러가 모두 같은 JS와 `.d.ts`를 받는다.
</details>

<details><summary>Q. `exports`에서 `types`를 맨 앞에 두는 이유는?</summary>

조건은 위에서부터 처음 맞는 것을 고른다. `default`는 모든 환경에 맞으므로 앞에 있으면 TypeScript도 `.js`를 집는다.
</details>

---

## 3. ESLint: 실행하지 않고 코드를 검사하기 (`01-1`, `01-3`)

**코드**: [packages/config/eslint/base.js](../../packages/config/eslint/base.js) · [packages/config/eslint/vitest.js](../../packages/config/eslint/vitest.js)

ESLint는 코드를 **실행하지 않고** 읽기만 한다. 이것이 **정적 분석**이다. 먼저 코드를 **AST**(추상 구문 트리)로 바꾼다. `it.only("...", fn)`은 이렇게 된다.

```
CallExpression                  ← 함수 호출
├─ callee: MemberExpression     ← 점(.)으로 접근
│   ├─ object: Identifier "it"
│   └─ property: Identifier "only"
└─ arguments: [Literal "...", ArrowFunctionExpression]
```

규칙은 "이런 모양의 노드를 만나면 보고하라"는 함수다. `no-focused-tests`는 속성 이름이 `only`인 호출을 찾는다.

**타입 기반 규칙**은 AST만으로 부족하다. `no-floating-promises`는 "이 표현식이 Promise인가?"를 TypeScript에게 물어본다. 그래서 `projectService`로 tsconfig를 연결하고, 그만큼 느리다.

**flat config**는 설정이 배열이고 **뒤에 있는 것이 이긴다**. `eslint-config-prettier`는 Prettier와 충돌하는 규칙을 끄기만 하므로 맨 뒤에 둔다. 앞에 두면 뒤의 설정이 그 규칙을 다시 켤 수 있다.

**설정 오타는 조용히 무시된다.** `{ts, tsx}`처럼 쉼표 뒤에 공백을 넣었더니 확장자를 `" tsx"`로 찾아서 `.tsx` 파일을 전혀 검사하지 않았다. 설정을 바꾸면 일부러 위반한 코드로 확인한다.

<details><summary>Q. `await`를 빠뜨린 코드를 린트가 어떻게 잡나?</summary>

`no-floating-promises`가 TypeScript 타입 정보로 표현식이 Promise인지 확인한다. 처리하지 않은 Promise가 실패하면 저장이 안 된 것을 모르고 넘어가거나 프로세스가 죽을 수 있다.
</details>

---

## 4. tsconfig: 상속과 `rootDir` (`01-1`, `01-3`, `01-5`)

**코드**: [packages/config/tsconfig/base.json](../../packages/config/tsconfig/base.json) · [apps/api/tsconfig.json](../../apps/api/tsconfig.json) · [apps/api/tsconfig.build.json](../../apps/api/tsconfig.build.json)

공용 설정에는 **모두에게 같은 것만** 둔다. `module`은 공용에 없다. Nest는 Node가 직접 실행하고 Next는 번들러를 거쳐서 모듈을 찾는 방식이 다르기 때문이다.

| 옵션 | 의미 |
|---|---|
| `strict` | `null` 검사, 암묵적 `any` 금지 등을 한꺼번에 켠다 |
| `noUncheckedIndexedAccess` | `tags[0]`을 `string \| undefined`로 본다. `strict`에 포함되지 않는다 |
| `isolatedModules` | 파일을 하나씩 변환하는 도구(Next, Vitest)에서 깨지는 코드를 미리 잡는다 |
| `module: nodenext` | Node의 실제 모듈 규칙을 따른다 (9절) |
| `emitDecoratorMetadata` | 생성자 매개변수의 타입을 실행 시점까지 남긴다 (16절) |

api에는 tsconfig가 두 개 있다.
- `tsconfig.json`: 에디터, 타입 검사, ESLint가 읽는다. 폴더 전체가 대상이다.
- `tsconfig.build.json`: `nest build`만 쓴다. `src`로 좁히고 테스트를 뺀다.

**`rootDir`은 출력 폴더 구조의 기준점이다.** `src/main.ts`가 `dist/main.js`가 되는 것은 `rootDir`이 `./src`이기 때문이다. `PrismaModule`을 실수로 `apps/api/prisma/`에 만들었을 때 난 에러다.

```
error TS6059: File '.../apps/api/prisma/prisma.module.ts' is not under 'rootDir' '.../apps/api/src'
```

`src` 밖의 파일은 `dist` 안에 놓을 자리가 없다.

<details><summary>Q. `rootDir`과 `include`는 무엇이 다른가?</summary>

`include`는 어떤 파일을 컴파일할지 고르고, `rootDir`은 출력 폴더 구조의 기준을 정한다. `include`에 없는 파일도 import하면 컴파일 대상이 되므로, `include`가 `src`뿐이어도 바깥 파일을 import하면 위 에러가 난다.
</details>

---

## 5. 커밋 hook: husky와 lint-staged (`01-1`)

**코드**: [.husky/pre-commit](../../.husky/pre-commit) · [package.json](../../package.json)

`.git/hooks`는 커밋되지 않는다. **husky**는 hook을 저장소에서 관리하게 해 준다. `prepare` 스크립트가 `pnpm install` 때 실행되므로, 새로 clone해도 설치만 하면 hook이 켜진다.

**lint-staged**는 전체가 아니라 **이번에 커밋할 파일만** 검사한다.

```
git commit → husky → lint-staged → ESLint 자동 수정 → Prettier → 고친 내용까지 커밋
                                  └ 못 고치는 에러가 있으면 커밋 취소
```

hook도 pnpm을 실행한다. 그래서 pnpm 설정에 오타가 있거나 Node 버전이 다르면 **커밋이 막히고**, 에러가 git에서 난 것처럼 보인다.

<details><summary>Q. 커밋 hook에 타입 검사와 테스트를 넣지 않은 이유는?</summary>

커밋이 느려지면 `--no-verify`로 건너뛰기 쉽다. 타입 오류는 고치지 않은 파일에서도 생길 수 있어서 커밋할 파일만 보는 방식과도 맞지 않는다. 전체 검사는 `pnpm check`와 CI가 맡는다.
</details>

---

## 6. 종료 코드와 CI (`01-2`, `01-3`)

**코드**: [.github/workflows/ci.yml](../../.github/workflows/ci.yml)

모든 프로세스는 끝날 때 숫자 하나를 남긴다. **0이면 성공, 0이 아니면 실패**다. 셸, CI, 컨테이너 플랫폼은 화면의 메시지가 아니라 **이 숫자만** 본다.

ESLint는 경고만 있으면 0으로 끝난다. 그래서 `.skip`을 경고로 두면 CI가 초록불로 통과하고, 테스트가 꺼진 채 머지될 수 있다. `.only`와 `.skip`을 모두 에러로 올린 이유다.

CI 설정에서 알아 둘 것들이다.

| 설정 | 이유 |
|---|---|
| `--frozen-lockfile` | 잠금 파일 그대로만 설치하고, `package.json`과 다르면 실패한다 |
| `permissions: contents: read` | 최소 권한. 외부 액션이 악성으로 바뀌어도 저장소를 고칠 수 없다 |
| `cancel-in-progress: true` | 새 push가 오면 이전 실행을 취소한다 |
| `push: branches: [main]` | main에서도 실행해서 다른 PR이 읽을 캐시를 만든다 |
| 단계 순서 | 빨리 실패하는 것부터. 포맷 검사가 먼저, 빌드가 마지막 |

실패용 커밋을 push하고 바로 되돌리는 커밋을 push했더니 실패 결과를 볼 수 없었다. `cancel-in-progress`가 앞 실행을 취소했기 때문이다.

<details><summary>Q. 로컬에서 검사했는데 왜 CI에서 또 하나?</summary>

로컬 검사는 건너뛸 수 있고, 내 컴퓨터에만 있는 파일이나 버전 덕분에 통과할 수도 있다. CI는 매번 깨끗한 환경에서 실행한다. 둘 다 `pnpm check`를 쓰면 CI의 실패를 로컬에서 같은 명령으로 재현할 수 있다.
</details>

---

## 7. main 보호와 심층 방어 (`01-2`)

**코드**: [block-main-push.sh](../../.claude/hooks/block-main-push.sh) · [protect-env.sh](../../.claude/hooks/protect-env.sh)

CI는 결과를 **알려 줄 뿐** 막지 않는다. GitHub Ruleset에 필수 검사로 등록해야 실패한 PR의 머지가 막힌다.

필수 검사는 **job 이름**(`check`)으로 연결된다. 이름만 바꾸면 GitHub는 오지 않을 `check`를 계속 기다리고, 모든 PR이 멈춘다.

보호 장치를 겹치는 것을 **심층 방어**(defense in depth)라고 한다.

| 장치 | 막는 범위 | 한계 |
|---|---|---|
| hook | Claude가 실행하는 명령 | 변수나 스크립트를 거친 push는 못 막음 |
| GitHub 보호 규칙 | 서버에 오는 모든 push | 실행한 뒤에야 거절됨 |

**fail-closed**도 함께 쓴다. 판단할 수 없으면 막는다. 반대로 만들면 hook이 고장 난 순간 모든 것이 조용히 통과한다.

규칙을 지키게 하는 힘은 방법마다 다르다. 반복되는 실수는 아래로 내린다.

| 방법 | 지켜지는 정도 |
|---|---|
| 문서 | 읽고 기억해야 지켜진다 |
| 린트, 컴파일러 | 어기면 `pnpm check`와 CI가 실패한다 |
| 테스트 | 동작이 바뀌면 실패한다 |
| hook | 실행 자체를 막는다 |

<details><summary>Q. 팀 규칙을 문서로 둘지 린트로 둘지 어떻게 고르나?</summary>

기계가 판단할 수 있는 규칙은 린트로 강제한다. 맥락 판단이 필요한 규칙은 이유와 함께 문서에 적는다. 문서로 시작했다가 같은 실수가 반복되면 린트나 테스트로 올린다.
</details>

---

## 8. 공급망 보안 (`01-3`, `01-5`)

**코드**: [pnpm-workspace.yaml](../../pnpm-workspace.yaml)

npm 공급망 공격의 전형은 유명 패키지의 관리자 계정을 탈취해 **악성 코드가 든 새 버전을 올리는 것**이다. pnpm은 두 곳에서 막는다.

- **게시 후 대기 기간** (`minimumReleaseAge`, 기본 1일): 악성 버전은 보통 빨리 발견돼 내려간다. 하루 늦게 받는 대신 안전을 얻는다.
- **설치 스크립트 차단** (`allowBuilds`): 패키지는 설치될 때 내 PC에서 스크립트를 실행할 수 있다. 악성 패키지가 자주 쓰는 통로라 허용할 패키지만 적는다.

`allowBuilds`에 허용 여부를 적지 않은 패키지가 있으면 설치가 exit 1로 끝난다. CI도 같이 깨진다.

버전은 `-E`로 정확히 고정한다. Prisma는 `latest`가 정식판이 아닌 8.0 RC였다. **`latest`가 항상 안정판은 아니다.**

<details><summary>Q. 잠금 파일(lockfile)을 커밋하는 이유는?</summary>

모두가 같은 버전을 설치하게 하기 위해서다. `package.json`의 직접 의존성을 고정해도 그 아래 간접 의존성은 달라질 수 있다. 잠금 파일은 전체 트리를 고정한다.
</details>

---

# 2부. 모듈과 타입

## 9. ESM과 CommonJS: 왜 `.ts`인데 `.js`로 import하나 (`01-3`)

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

## 10. 타입은 사라지고 값만 남는다: `import type` (`01-3`, `01-4`)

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

## 11. `enum` 대신 `as const` 객체 (`01-4`)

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

## 12. 클래스 필드는 선언이 아니라 대입이다: `declare` (`01-4`)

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

## 13. `instanceof`는 프로토타입 체인을 따라 올라간다 (`01-4`)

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

## 14. `satisfies`: 타입이 `any`인 자리에서 오타 잡기 (`01-3`)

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

---

# 3부. Nest의 구조

## 15. 데코레이터는 함수다 (`01-3`)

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

## 16. DI: 필요한 것을 선언만 한다 (`01-3`, `01-4`)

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

Nest는 이 배열을 읽고 "0번 자리에 `Logger` 인스턴스를 넣자"고 판단한다. **DI는 타입이 아니라 이 런타임 값으로 동작한다.** 10절의 `import type` 함정이 여기서 나온다.

**Nest DI의 규칙**
- 프로바이더는 기본이 **싱글턴**이다. 앱 전체가 인스턴스 하나를 공유한다.
- **모듈은 경계다.** 다른 모듈의 프로바이더를 쓰려면 그쪽이 `exports`하고 이쪽이 `imports`해야 한다.

<details><summary>Q. `PrismaModule`을 `@Global()`로 한 이유와 단점은?</summary>

거의 모든 기능 모듈이 DB를 써서 매번 `imports`에 적는 것이 반복이기 때문이다. 단점은 의존 관계가 코드에 드러나지 않는 것이다. 설정, 로거, DB 같은 공통 기반에만 쓴다.
</details>

---

## 17. 부트스트랩: `NestFactory.create`가 하는 일 (`01-3`)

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

## 18. 요청 하나가 Node → Express → Nest를 지나는 길 (`01-3`)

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

## 19. 실행 순서: 미들웨어부터 필터까지 (`01-3`, `01-4`)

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

## 20. 전역 등록: `APP_FILTER`, `APP_PIPE` (`01-4`)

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

---

# 4부. Node 런타임

## 21. 이벤트 루프: 스레드 하나로 여러 요청을 (`01-3`)

Node는 JS를 **스레드 하나**에서 실행한다. DB 조회나 네트워크 같은 I/O는 OS와 libuv에 맡기고, 끝나면 이어서 처리한다. 기다리는 동안 다른 요청을 처리하므로 스레드 하나로도 많은 요청을 다룬다.

반대로 **CPU를 오래 쓰는 동기 작업**(큰 JSON 파싱, 동기 해시 계산)을 하면 그동안 **모든 요청이 멈춘다**. Nest를 써도 똑같다.

여기서 이 책의 여러 내용이 이어진다.
- 로그 쓰기도 메인 스레드의 시간을 쓴다 (24절).
- 여러 요청의 로그가 뒤섞이므로 요청 ID가 필요하다 (24절).
- 요청 흐름 밖에서 난 오류는 필터가 못 잡는다 (30절).
- 열린 소켓이나 타이머가 남으면 프로세스가 끝나지 않는다 (43절).

<details><summary>Q. Node는 싱글 스레드인데 어떻게 많은 요청을 동시에 처리하나?</summary>

JS 실행만 스레드 하나다. I/O는 OS와 libuv가 처리하고, 기다리는 동안 이벤트 루프가 다른 요청을 진행한다. 그래서 I/O가 많은 서버에 유리하고, CPU 계산이 많은 작업은 워커 스레드나 별도 프로세스로 빼야 한다.
</details>

---

## 22. 환경변수: 경계에서 한 번 검증한다 (`01-3`, `01-5`)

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

## 23. 부팅 실패와 설정의 우선순위 (`01-3`)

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

## 24. 로깅: 로그 한 줄의 비용 (`01-3`)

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

## 25. 우아한 종료(graceful shutdown) (`01-5`)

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

---

# 5부. HTTP와 보안

## 26. 출처(Origin)와 CORS (`01-3`)

**코드**: [setup-app.ts](../../apps/api/src/setup-app.ts) · [http-security.e2e-spec.ts](../../apps/api/test/http-security.e2e-spec.ts)

**출처**는 `scheme + host + port`다. 셋이 모두 같아야 같은 출처다. `localhost:3000`과 `localhost:4000`은 다른 출처다.

**Same-Origin Policy**는 브라우저의 규칙이다. 다른 출처로 보낸 요청의 **응답을 JS가 읽지 못하게** 막는다. 이 규칙이 없으면 `evil.com`의 JS가 내 쿠키로 은행에 요청하고 계좌 정보를 읽을 수 있다.

**CORS**는 여기에 예외를 여는 장치다. 서버가 응답 헤더로 "이 출처는 읽어도 된다"고 알린다.

| 응답 헤더 | 의미 |
|---|---|
| `Access-Control-Allow-Origin` | 이 출처의 JS는 응답을 읽어도 된다 |
| `Access-Control-Allow-Credentials` | 쿠키를 포함한 요청도 허용한다 |
| `Access-Control-Expose-Headers` | JS가 읽을 수 있는 응답 헤더를 추가로 연다 |
| `Vary: Origin` | 출처마다 응답이 다르다고 캐시에 알린다 |

**꼭 기억할 두 가지**
- **막는 주체는 브라우저다.** 허용하지 않은 출처의 GET도 서버까지 와서 처리되고 200이 나간다. curl에는 아무 효과가 없다.
- **읽기만 막는다.** 쓰기 요청은 CSRF 대책(`SameSite` 쿠키, Origin 검사)으로 따로 막는다. 그래서 GET은 상태를 바꾸면 안 된다.

`credentials: true`와 `*`는 함께 쓸 수 없다. 허용 목록은 문자열이 **정확히 같아야** 통과하므로, 끝에 `/`를 붙이면 영원히 맞지 않는다. 환경변수 스키마가 이 실수를 부팅할 때 잡는다.

<details><summary>Q. CORS를 설정하면 다른 출처의 요청을 서버가 막아 주나?</summary>

아니다. 서버는 허락 여부를 헤더로 알릴 뿐이고, 응답을 JS에 넘길지 정하는 것은 브라우저다. 인증과 권한은 서버에서 따로 검사해야 한다.
</details>

<details><summary>Q. 요청의 `Origin`을 그대로 돌려주면 간단하지 않나?</summary>

모든 사이트가 사용자의 쿠키로 요청하고 응답을 읽을 수 있게 된다. Same-Origin Policy가 무력화된다.
</details>

---

## 27. 단순 요청과 preflight (`01-3`)

**코드**: [setup-app.ts](../../apps/api/src/setup-app.ts) (`maxAge`) · [http-security.e2e-spec.ts](../../apps/api/test/http-security.e2e-spec.ts)

| | 단순 요청 | preflight가 필요한 요청 |
|---|---|---|
| 조건 | `GET`/`HEAD`/`POST` + 기본 헤더 + form 형식이나 `text/plain` | `PUT`, `DELETE`, **`application/json`**, 직접 넣은 헤더 등 |
| 흐름 | 바로 보낸다 | `OPTIONS`로 먼저 묻고, 허락받으면 보낸다 |

CORS가 생기기 전에도 `<form>`은 다른 출처로 요청을 보낼 수 있었다. 그 범위는 그대로 두고, 더 강한 요청만 먼저 묻는다. CORS를 모르는 옛 서버를 보호하기 위해서다.

허용하지 않은 출처의 preflight에도 **204**가 나간다. 브라우저는 상태 코드가 아니라 `Allow-Origin` 헤더가 있는지 보고 판단한다.

JSON API의 쓰기 요청은 거의 모두 preflight를 탄다. `maxAge: 600`은 이 결과를 10분 동안 재사용하게 한다.

<details><summary>Q. JSON으로 POST를 보냈더니 OPTIONS가 먼저 갔다. 왜 그런가?</summary>

`Content-Type: application/json`은 단순 요청의 조건을 벗어난다. 브라우저가 먼저 `OPTIONS`로 허락을 받고, 그다음 진짜 요청을 보낸다.
</details>

---

## 28. 보안 헤더: helmet (`01-3`)

**코드**: [setup-app.ts](../../apps/api/src/setup-app.ts) · [http-security.e2e-spec.ts](../../apps/api/test/http-security.e2e-spec.ts)

| 헤더 | 막는 것 |
|---|---|
| `X-Powered-By` 제거 | 서버 종류를 숨긴다 (핑거프린팅 방지) |
| `X-Content-Type-Options: nosniff` | 브라우저가 내용을 추측해 스크립트로 실행하는 것 |
| `Strict-Transport-Security` | HTTP로 끌어내리는 다운그레이드 공격 |
| `X-Frame-Options`, CSP `frame-ancestors` | 다른 사이트가 `<iframe>`에 넣는 클릭재킹 |
| `X-XSS-Protection: 0` | 옛 브라우저의 XSS 필터를 **끈다**. 필터 자체가 취약점을 만들었다 |
| `Content-Security-Policy` | 허용하지 않은 스크립트. HTML에 적용되므로 JSON API에서는 효과가 거의 없다 |

W2에서 Swagger UI(HTML)를 붙이면 CSP 때문에 화면이 깨질 수 있다. 그때 확인한다.

<details><summary>Q. JSON API에도 helmet이 필요한가?</summary>

CSP처럼 HTML용 헤더는 효과가 작지만 해도 없다. `nosniff`, HSTS, `X-Powered-By` 제거는 API에도 의미가 있다. 한 줄로 안전한 기본값을 얻는 셈이다.
</details>

---

## 29. 응답 증폭: 작은 입력, 큰 출력 (`01-4`)

**코드**: [create-validation-pipe.ts](../../apps/api/src/common/validation/create-validation-pipe.ts)

공격자의 비용은 보내는 바이트이고, 서버의 비용은 만드는 바이트와 CPU다. 모르는 키 10,316개를 보낸 결과다.

| 오류 개수 제한 | 102KB 요청의 응답 크기 |
|---|---|
| 없음 | 669,122바이트 (6.5배) |
| 20개 | 1,370바이트 |

**한계도 재 봤다.**
- 키 이름이 길면 20개로도 요청의 약 2배가 나간다. 키가 `pointer`와 `detail`에 한 번씩 들어가기 때문이다.
- 처리 시간은 줄지 않는다(약 80ms). 검증을 다 끝낸 뒤에 자른다.
- 20은 계산한 값이 아니라 **정상적인 폼의 오류가 잘리지 않을 만큼** 어림잡은 값이다. 항목이 많은 폼이 생기면 올린다.

Nest 내장 팩토리에는 메시지 길이 제한이 있었는데, `exceptionFactory`를 직접 만들면서 함께 사라졌다. **기본 동작을 갈아 끼우면, 기본 동작이 해 주던 방어도 직접 챙겨야 한다.**

<details><summary>Q. 요청 크기 제한이 있는데 응답도 제한해야 하나?</summary>

요청 제한은 입력만 막는다. 입력 하나가 오류 여러 개로 불어나는 구간은 따로 제한해야 한다. 다만 개수 제한은 최악의 증폭을 6.5배에서 약 2배로 줄인 것이지, 응답 크기를 입력과 완전히 떼어 놓은 것은 아니다.
</details>

---

# 6부. 예외와 검증

## 30. 예외 필터가 잡는 것과 못 잡는 것 (`01-4`)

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

## 31. `Error.cause`: 감싸도 원인을 잃지 않기 (`01-4`, `01-5`)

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

## 32. ValidationPipe: 핸들러에 들어가기 전 검문소 (`01-4`)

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

## 33. 오류 트리를 JSON Pointer 목록으로 (`01-4`)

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

## 34. 쿼리 파라미터는 항상 문자열이다 (`01-4`)

**코드**: 규칙 [apps/api/CLAUDE.md](../../apps/api/CLAUDE.md) "예외 · 검증"

URL의 `?page=2`는 텍스트다. 숫자로 저절로 바뀌지 않는다.

```
@IsInt()                         ?page=2       → 400 "page must be an integer number"
@Type(() => Number) @IsInt()     ?page=2       → { page: 2 }
@Type(() => Boolean)             ?draft=false  → { draft: true }    ← 함정
@Transform(v === "true")         ?draft=false  → { draft: false }
```

`Boolean("false")`는 `true`다. 비어 있지 않은 문자열은 모두 truthy이기 때문이다. 불리언은 문자열을 직접 비교한다. 22절의 `DEBUG=false`와 같은 함정이다.

<details><summary>Q. 쿼리의 불리언을 `@Type(() => Boolean)`으로 바꾸면 안 되는 이유는?</summary>

내부에서 `Boolean("false")`를 호출해 `true`가 된다. `?draft=false`로 요청해도 초안이 나오는 버그가 생긴다.
</details>

---

# 7부. 데이터베이스

## 35. Docker: 이미지, 컨테이너, 볼륨 (`01-5`)

**코드**: [docker-compose.yml](../../docker-compose.yml)

- **이미지**: 실행에 필요한 파일을 묶은 읽기 전용 틀. 클래스에 가깝다.
- **컨테이너**: 이미지를 실행한 것. 인스턴스에 가깝다. 지우면 안에 쓴 파일도 사라진다.
- **볼륨**: 컨테이너 바깥의 저장 공간. 컨테이너를 새로 만들어도 남는다.

| 명령 | 개발 DB (볼륨) | 테스트 DB (tmpfs, 메모리) |
|---|---|---|
| `docker compose stop` / `down` | 유지 | 사라짐 |
| `docker compose down -v` | **사라짐** | 사라짐 |

**알아 둘 것**
- **실행됨과 준비됨은 다르다.** `docker compose up -d --wait`는 healthcheck가 통과할 때까지 기다린다.
- **`POSTGRES_*` 변수는 데이터 폴더가 비어 있을 때만 쓰인다.** 나중에 비밀번호를 고쳐도 기존 볼륨에는 반영되지 않는다.
- **볼륨 경로를 틀려도 에러가 나지 않는다.** `postgrsql`로 적었더니 데이터가 이름 없는 볼륨으로 들어갔다.
- **`127.0.0.1:`을 붙여야** 내 PC에서만 접속된다. 빼면 같은 네트워크의 다른 기기에서도 접속된다.

<details><summary>Q. 테스트에 SQLite나 mock 대신 실제 Postgres를 쓰는 이유는?</summary>

제약 조건, 트랜잭션, 검색 같은 동작은 DB마다 다르다. 운영과 같은 메이저 버전으로 테스트해야 배포 후에만 나는 문제를 미리 찾는다.
</details>

---

## 36. Prisma: 스키마가 원본, 코드는 결과물 (`01-5`)

**코드**: [schema.prisma](../../apps/api/prisma/schema.prisma) · [prisma.config.ts](../../apps/api/prisma.config.ts) · [turbo.json](../../turbo.json)

```
schema.prisma → prisma generate → src/generated/prisma/*.ts → tsc → dist
```

모델을 추가하면 `prisma.post.findMany()`와 결과 타입이 함께 생긴다. 생성된 코드는 언제든 다시 만들 수 있어서 git에 넣지 않는다. 대신 새로 clone한 폴더에는 없으므로 **검사보다 먼저 만들어야 한다**. turbo의 `generate`가 이 일을 한다.

폴더 두 개를 구분한다.

| 폴더 | 내용 |
|---|---|
| `apps/api/prisma/` | 스키마와 마이그레이션 (Prisma CLI가 읽음) |
| `apps/api/src/prisma/` | `PrismaService`, `PrismaModule` (서버가 실행) |

**드라이버 어댑터**: Prisma 7은 DB와 직접 통신하지 않고 Node의 표준 드라이버 `pg`에 맡긴다. `@prisma/adapter-pg`가 둘을 이어 준다. 연결 풀도 `pg`의 것이다.

<details><summary>Q. 생성된 클라이언트를 git에 넣지 않은 이유는?</summary>

스키마에서 똑같이 만들 수 있고, 함께 커밋하면 스키마와 어긋나거나 리뷰할 변경이 늘어난다. 대신 `generate`를 모든 검사의 선행 작업으로 두었다.
</details>

---

## 37. 접속 주소도 URL이다 (`01-5`)

**코드**: [env.schema.ts](../../apps/api/src/config/env.schema.ts)

```
postgresql://blog:blog@localhost:5432/blog_dev
프로토콜      사용자:비밀번호  호스트    포트  DB 이름
```

URL의 특수문자 규칙이 그대로 적용된다.

| 값 | 결과 | 이유 |
|---|---|---|
| `localhost:5432/x` | 거절 | `localhost:`를 프로토콜로 해석 |
| `postgresql://a:p#w@h/d` | 거절 | `#` 뒤를 fragment로 해석. `%23`으로 쓴다 |
| `postgresql://h` | **통과** | DB 이름이 없어도 URL 형식은 맞다 |

**형식이 맞는 것과 접속되는 것은 다르다.** 스키마는 형식만 보고, 접속은 `/health/ready`가 확인한다.

<details><summary>Q. 비밀번호에 특수문자가 있으면 어떻게 적나?</summary>

퍼센트 인코딩한다. `#`은 `%23`, `@`는 `%40`이다. 그대로 적으면 URL의 구분자로 해석된다.
</details>

---

## 38. 커넥션 풀과 늦은 접속 (`01-5`)

**코드**: [prisma.service.ts](../../apps/api/src/prisma/prisma.service.ts)

연결을 새로 맺으려면 TCP 연결과 인증을 매번 거친다. **풀**은 맺어 둔 연결을 재사용하고, 동시 연결 수도 제한한다.

**`$connect()`는 실제로 접속하지 않는다.** 풀만 만들고, 첫 쿼리 때 접속한다. 서버를 띄운 직후 DB 연결은 0개, 첫 쿼리 뒤 1개였다. 그래서 DB가 꺼져 있어도 서버는 뜨고, DB를 켜면 **재시작 없이** 회복된다.

```
db off: ECONNREFUSED   54ms
db on : [{"ok":1}]     58ms
```

**기본값은 버전마다 바뀐다.**

| | Prisma 6 | Prisma 7 (`pg`) |
|---|---|---|
| 접속 제한 시간 | 5초 | **무제한** |
| 풀 크기 | 물리 코어 수 × 2 + 1 | 10 |
| 쉬는 연결 정리 | 300초 | 10초 |

그대로 두면 DB가 응답하지 않을 때 요청이 끝없이 기다린다. `connectionTimeoutMillis: 5_000`을 넣자 5.06초 뒤 오류로 끝났다.

<details><summary>Q. DB가 꺼져 있으면 서버도 죽어야 하지 않나?</summary>

이 프로젝트는 띄우는 쪽을 골랐다. 시작할 때 죽게 하면 DB의 짧은 장애가 서버의 재시작 반복으로 번진다. DB 상태는 준비 확인(39절)이 알린다.
</details>

---

## 39. 헬스체크: 생존과 준비 (`01-3`, `01-5`)

**코드**: [health.controller.ts](../../apps/api/src/health/health.controller.ts) · [health.e2e-spec.ts](../../apps/api/test/health.e2e-spec.ts)

| | `/health` (liveness) | `/health/ready` (readiness) |
|---|---|---|
| 질문 | 프로세스가 살아 있나? | 지금 요청을 받아도 되나? |
| 실패하면 | 재시작 | 요청을 보내지 않고 기다림 |
| DB 확인 | 안 함 | `SELECT 1`로 다녀옴 |

`/health`에서 DB까지 확인하면, DB 장애 때 멀쩡한 서버가 계속 재시작된다. 서버를 재시작해도 DB는 고쳐지지 않는다.

```
DB 꺼짐   /health 200   /health/ready 503
DB 켬     /health 200   /health/ready 200   ← 서버 재시작 없음
```

<details><summary>Q. DB가 끊겼을 때 왜 500이 아니라 503인가?</summary>

500은 예상하지 못한 서버 오류이고, 503은 지금은 처리할 수 없지만 나중에 회복될 수 있다는 뜻이다.
</details>

---

## 40. `pg_stat_activity`: DB에게 직접 물어보기 (`01-5`)

**코드**: [database.e2e-spec.ts](../../apps/api/test/database.e2e-spec.ts)

Postgres가 **지금 맺어진 연결을 한 줄씩 보여 주는 시스템 뷰**다. 누가, 어떤 DB에, 무슨 쿼리로 붙어 있는지 나온다. "연결이 너무 많다"는 문제가 생기면 먼저 보는 곳이다.

```sql
SELECT count(*)::int AS count
FROM pg_stat_activity
WHERE application_name = 'shutdown_test';
```

`application_name`은 연결에 붙이는 이름표다. 접속 주소에 `?application_name=...`으로 넣는다. 같은 DB를 쓰는 다른 연결과 구분해서 셀 수 있다.

`$disconnect()`가 **호출됐는지**만 확인하면, 그 뒤 연결이 다시 열린 경우(25절)를 놓친다. DB의 실제 상태를 봐야 한다.

<details><summary>Q. 연결이 새는지(leak) 어떻게 확인하나?</summary>

`pg_stat_activity`에서 연결 수가 요청이 끝난 뒤에도 줄지 않는지 본다. `application_name`을 붙여 두면 어느 서비스의 연결인지 알 수 있다.
</details>

---

# 8부. 테스트

## 41. 단위 테스트는 부품, E2E는 조립 (`01-3`, `01-4`)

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

## 42. 테스트 러너는 타입을 검사하지 않는다 (`01-3`, `01-4`)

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

## 43. 포트 0과 열린 핸들 (`01-3`)

**코드**: [create-test-app.ts](../../apps/api/test/create-test-app.ts)

`createTestApp()`은 `listen()` 없이 `init()`까지만 한다. supertest가 **포트 0**으로 서버를 연다. 포트 0은 "비어 있는 포트를 골라 달라"는 뜻이다. 개발 서버가 떠 있거나 테스트가 병렬로 돌아도 충돌하지 않는다.

이 테스트는 mock이 아니다. 실제 TCP 소켓과 HTTP 파싱, Express와 Nest를 모두 지난다.

**프로세스가 끝나는 조건**: 이벤트 루프는 할 일(열린 소켓, 타이머, 서버)이 남아 있으면 끝나지 않는다. `afterAll`에서 `app.close()`를 부르는 이유다.

supertest는 `then`이나 `await`를 만나야 요청을 보낸다. 기다리지 않고 **보내기만** 하려면 `.then((res) => res)`를 붙인다.

<details><summary>Q. 테스트가 끝났는데 프로세스가 종료되지 않는다. 무엇을 의심하나?</summary>

닫지 않은 서버, DB 연결, 정리하지 않은 타이머처럼 이벤트 루프에 남은 핸들이다.
</details>

---

## 44. spy와 mock (`01-4`, `01-5`)

**코드**: [errors.e2e-spec.ts](../../apps/api/test/errors.e2e-spec.ts) (`vi.spyOn`) · [health.e2e-spec.ts](../../apps/api/test/health.e2e-spec.ts)

- **mock(가짜)**: 원래 함수를 대체해서 정해진 값을 돌려준다.
- **spy(감시)**: `vi.spyOn`은 **원래 함수를 그대로 실행**하면서 호출만 기록한다.

500 오류가 로그에 남는지는 `logger.error`에 spy를 붙여 확인한다. 실제 동작은 바뀌지 않는다.

DB가 꺼진 상황은 mock으로 흉내 내지 않고, **아무 서버도 없는 1번 포트**에 접속하게 했다. mock은 "Prisma가 오류를 던진다"는 가정까지 내가 정하게 된다. 실제로 접속하면 그 가정도 함께 확인된다.

<details><summary>Q. mock은 언제 쓰는 것이 맞나?</summary>

외부 결제처럼 실제로 호출할 수 없거나 비용이 큰 것, 재현하기 어려운 상황에 쓴다. 쉽게 진짜로 만들 수 있으면 진짜를 쓴다. mock이 많아지면 테스트가 내 가정만 확인한다.
</details>

---

## 45. 변이 확인: 테스트를 테스트하기 (`01-3`~`01-5`)

**코드**: [env.schema.spec.ts](../../apps/api/src/config/env.schema.spec.ts) · [assert-test-database.spec.ts](../../apps/api/test/assert-test-database.spec.ts)

테스트가 통과한다고 해서 그 테스트가 무언가를 지키는 것은 아니다. **규칙을 일부러 지워 보고 테스트가 실패하는지** 본다.

- CORS의 `protocol` 제한을 지웠는데 테스트가 모두 통과했다. 다른 규칙이 같은 입력을 먼저 막고 있었다. 그 규칙에만 걸리는 `ftp://` 케이스를 추가했다.
- 테스트 DB 확인을 "주소 어딘가에 `_test`가 있는가"로 바꾸자, 사용자 이름이 `blog_test`인 주소와 `blog_test_old`가 통과해서 테스트 2개가 실패했다.

**기대값은 손으로 적는다.** 구현에서 상수를 가져와 비교하면, 구현이 바뀔 때 기대값도 함께 바뀌어 아무것도 확인하지 못한다.

<details><summary>Q. 커버리지가 100%면 충분한가?</summary>

아니다. 커버리지는 코드가 실행됐는지만 센다. 결과를 제대로 확인했는지는 규칙을 망가뜨려 봐야 알 수 있다.
</details>

---

## 46. 환경 의존, 빠른 실패, flaky 테스트 (`01-5`)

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

# 부록. 여러 번 만난 원리

| 원리 | 만난 곳 |
|---|---|
| **타입은 사라지고 값만 남는다** | 10 `import type`, 11 `as const`, 16 DI, 22 환경변수 |
| **빠른 실패** | 22 환경변수 검증, 23 부팅, 46 테스트 DB 확인 |
| **조용한 실패가 가장 위험하다** | 1 스크립트 이름, 3 파일 패턴, 14 CORS 옵션, 35 볼륨 경로 |
| **문자열 `"false"`는 참이다** | 22 환경변수, 34 쿼리 |
| **허용 목록이 금지 목록보다 안전하다** | 7 hook, 26 CORS, 32 `forbidNonWhitelisted`, 46 테스트 DB |
| **순서가 결과를 바꾼다** | 3 flat config, 12 클래스 필드, 13 `instanceof`, 19 미들웨어, 25 종료, 33 이스케이프 |
| **통과했다고 동작하는 것은 아니다** | 6 종료 코드, 42 테스트와 빌드, 45 변이 확인 |
