# 저장소와 도구

[차례](README.md)

## 1. Turborepo: 작업 그래프와 캐시 (`01-1`, `01-5`, `01-6`)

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

여기서 나오는 함정이 네 가지 있다.
- **해시에 안 들어간 변경은 무시된다.** 처음에 `lint`를 `{}`로 두었더니 공용 ESLint 규칙을 바꿔도 다른 패키지는 옛 캐시를 썼다. `^build`를 넣자 의존하는 패키지의 변경이 해시에 들어갔다.
- **`outputs`를 빠뜨리면** "성공했다고 나오는데 파일이 없는" 상태가 된다.
- **`outputs`를 넓게 잡으면** 필요 없는 파일까지 캐시에 쌓인다. `.next/**`에는 개발 서버의 결과(`.next/dev`)도 들어 있어서, 20MB짜리 파일을 넣어 보니 캐시가 5MB에서 24MB로 늘었다.
- **외부 상태는 해시에 없다.** DB를 끄고 E2E를 돌렸더니 이전 성공 14개가 8ms 만에 재생됐다. 같은 입력에 항상 같은 결과가 나오는 작업만 캐시하고, DB에 기대는 `test:e2e`는 `"cache": false`로 둔다.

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

## 3. ESLint: 실행하지 않고 코드를 검사하기 (`01-1`, `01-3`, `01-6`)

**코드**: [packages/config/eslint/base.js](../../packages/config/eslint/base.js) · [packages/config/eslint/vitest.js](../../packages/config/eslint/vitest.js) · [apps/web/eslint.config.js](../../apps/web/eslint.config.js)

ESLint는 코드를 **실행하지 않고** 읽기만 한다. 이것이 **정적 분석**이다. 먼저 코드를 **AST**(추상 구문 트리)로 바꾼다. `it.only("...", fn)`은 이렇게 된다.

```
CallExpression                  ← 함수 호출
├─ callee: MemberExpression     ← 점(.)으로 접근
│   ├─ object: Identifier "it"
│   └─ property: Identifier "only"
└─ arguments: [Literal "...", ArrowFunctionExpression]
```

규칙은 "이런 모양의 노드를 만나면 보고하라"는 함수다. `no-focused-tests`는 속성 이름이 `only`인 호출을 찾는다.

**선택자**로 노드를 고르면 플러그인 없이 규칙을 만들 수 있다(`no-restricted-syntax`). `JSXAttribute[name.name="style"] Literal[value=/#[0-9a-f]{6}/]`은 "`style` 속성 안에 있는, 색상 코드가 든 문자열"이다. 글자만 찾는 grep과 달리 **위치**를 조건으로 쓴다. `#`이 든 문자열을 모두 막았더니 `href="#add"` 같은 정상 코드가 걸렸다.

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
| `module: nodenext` | Node의 실제 모듈 규칙을 따른다 ([ESM](modules-types.md)) |
| `emitDecoratorMetadata` | 생성자 매개변수의 타입을 실행 시점까지 남긴다 ([DI](nest.md)) |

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

## 6. 종료 코드와 CI (`01-2`, `01-3`, `01-5`)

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
| `services` + 헬스체크 | 테스트용 DB를 step보다 먼저 띄우고 준비될 때까지 기다린다. job이 끝나면 정리된다 |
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
