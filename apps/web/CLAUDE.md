# apps/web

Next.js 16 프론트엔드. App Router, React 19, Tailwind v4, Vitest. 공통 원칙은 루트 `CLAUDE.md`, 디자인 방향은 `docs/design/direction.md`.

## 명령

- `pnpm --filter web dev` / `build` / `lint` / `typecheck` / `test`
- 화면을 바꾸면 `pnpm check` 뒤에 빌드하고, 브라우저에서 콘솔과 **두 번째 페이지**까지 확인한다. 다음은 tsc와 eslint를 통과한다.
  - `<body>` 누락, 없는 토큰 이름(`text-foregrund`), 글꼴 이름 오타
  - `page.tsx`에서 가져온 전역 CSS(그 페이지에만 적용됨)

## 폴더와 import

`app` → `features/<기능>` → `components/ui` → `lib` 한 방향으로만 import한다. ESLint가 검사한다.

- `app/`: 주소, 레이아웃, 조립. 헤더와 푸터처럼 여러 기능을 모으는 화면은 `app/_components/`에 둔다.
- `features/<기능>/`: 기능 하나에 필요한 것을 모두 둔다. 하위 폴더 없이 평평하게 시작한다.
- 기능끼리는 import하지 않는다. 함께 써야 하면 `app`에서 조합한다.
- 같은 기능 안에서는 `./`, 다른 폴더는 `@/`로 가져온다.
- 폴더는 처음 쓸 때 만든다.
- ESLint는 `import` 문만 본다. 동적 `import()`로 이 방향을 우회하지 않는다.

## 서버와 클라이언트 컴포넌트

- 기본은 서버 컴포넌트다. 상태, 이벤트, 브라우저 API가 필요한 가장 작은 컴포넌트에만 `"use client"`를 단다.
- 서버와 브라우저의 첫 렌더링 결과는 같아야 한다. 브라우저에만 있는 값(`localStorage`, `matchMedia`)을 렌더링 중에 바로 읽지 않는다. 예: `features/theme/theme-switcher.tsx`의 `useHydrated`
- `useEffect`는 React 바깥(구독, 타이머, DOM API)과 맞출 때만 쓴다. props나 state로 계산되는 값은 렌더링 중에 계산하고, 클릭에 대한 반응은 이벤트 핸들러에 둔다.
- `<html>`의 `suppressHydrationWarning`은 next-themes가 클래스를 먼저 바꾸기 때문에 있다. 다른 불일치 경고를 숨기는 데 쓰지 않는다.

## 스타일

- 색은 `src/app/globals.css`의 토큰으로만 쓴다(`text-foreground`, `var(--primary)`). ESLint가 색상 코드와 기본 팔레트(`text-red-500`, `bg-white`)를 막는다.
  - ESLint가 못 잡는 것: 변수에 담은 색 객체나 조각, `color: "red"` 같은 색 이름, CSS 파일. 직접 확인한다.
  - CSS 변수를 쓸 수 없는 곳(메타데이터, OG 이미지)에서만 이유를 적고 `eslint-disable-next-line`을 쓴다.
- 새 색은 `:root`와 `.dark`에 값을 넣고 `@theme inline`에 연결한다. 대비는 글자 4.5:1, 아이콘 3:1 이상으로 맞춘다. `sun`은 아이콘 전용이다.
- 클래스는 같은 파일의 `styles` 객체에 모은다. `variant`나 `size`가 있는 부품은 `cva`, 반복되는 모양은 컴포넌트로 분리한다.
- 클래스 이름은 완성된 문자열로 쓴다. `bg-${tone}`처럼 이어 붙이면 에러 없이 CSS가 빠진다.
- 움직임에는 `motion-reduce:` 변형을 함께 단다.

## 글꼴

- 글꼴은 npm 패키지로 받아 직접 제공한다. 외부 글꼴 주소(Google Fonts, CDN)를 쓰지 않는다. 연결은 `src/app/font.css`에 있다.
- 글꼴을 추가하면 라이선스 파일을 `public/licenses/`에 넣는다.

## 접근성

- 기본 요소(`button`, `a`, `input`)를 먼저 쓴다. 키보드 동작을 직접 만들지 않아도 된다.
- 아이콘만 있는 버튼에는 `sr-only` 글자로 이름을 달고, 아이콘은 `aria-hidden`으로 둔다.
- 포커스 표시를 지우지 않는다.

## 테스트

- 원본 옆 `*.spec.tsx`. 요소는 역할과 이름(`getByRole`)으로 찾고, 클래스 이름으로 찾지 않는다.
- 라이브러리는 진짜를 쓰고, 브라우저 환경(`matchMedia` 등)만 흉내 낸다.
- jsdom은 화면을 그리지 않는다. 위치, 움직임, 색은 실제 브라우저로 확인한다.
