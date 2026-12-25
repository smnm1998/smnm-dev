# React와 Next

[차례](README.md)

## 1. 서버 컴포넌트와 클라이언트 컴포넌트의 경계 (`01-6`)

**코드**: [layout.tsx](../../apps/web/src/app/layout.tsx), [page.tsx](../../apps/web/src/app/page.tsx), [theme-switcher.tsx](../../apps/web/src/features/theme/theme-switcher.tsx)

App Router의 컴포넌트는 기본이 **서버 컴포넌트**다. 서버에서만 실행되고, 그 코드는 브라우저로 가지 않는다. 파일 맨 위에 `"use client"`를 쓰면 그 파일과 거기서 import한 것들이 브라우저로 간다.

| | 서버 컴포넌트 | 클라이언트 컴포넌트 |
|---|---|---|
| 실행되는 곳 | 서버 | **서버(첫 HTML)와 브라우저 둘 다** |
| 할 수 있는 것 | DB나 비밀값 사용, `async` | `useState`, `onClick`, `localStorage` |
| 브라우저가 받는 JS | 없음 | 있음 |

**이름 때문에 오해하기 쉽다.** 클라이언트 컴포넌트도 첫 HTML을 만들 때 서버에서 한 번 실행된다. 그래서 렌더링 중에 `localStorage`를 읽으면 서버에서 문제가 된다.

`"use client"`는 되도록 **아래쪽 작은 컴포넌트**에 단다. 페이지 전체가 아니라 테마 버튼에만 달면, 나머지 화면은 JS 없이 HTML로만 간다. 클라이언트 컴포넌트 안에 서버 컴포넌트를 넣고 싶으면 import하지 않고 `children`으로 받는다. `layout.tsx`의 `ThemeProvider`가 그 예다.

<details><summary>Q. `"use client"`를 단 컴포넌트는 서버에서 실행되지 않나?</summary>

첫 요청에서는 HTML을 만들기 위해 서버에서도 실행된다. `"use client"`는 "브라우저에서만 실행"이 아니라 "브라우저에도 코드를 보낸다"는 경계 표시다.
</details>

---

## 2. hydration: 두 번의 첫 렌더링은 같아야 한다 (`01-6`)

**코드**: [theme-switcher.tsx](../../apps/web/src/features/theme/theme-switcher.tsx) (`useHydrated`), [layout.tsx](../../apps/web/src/app/layout.tsx)

1. 서버가 컴포넌트를 실행해 HTML을 만든다. 화면은 바로 보이지만 버튼은 아직 동작하지 않는다.
2. 브라우저가 **같은 컴포넌트를 한 번 더** 실행해서, 이미 있는 HTML에 이벤트를 연결한다. 이것이 **hydration**이다.

두 결과가 다르면 React는 어디에 연결할지 알 수 없어 경고를 내고, 그 부분을 브라우저에서 다시 그린다. `localStorage`, `window` 크기, 현재 시각, `Math.random()`이 흔한 원인이다.

**해결**: 첫 렌더링은 서버와 똑같이 하고, 연결이 끝난 뒤에 브라우저 값을 반영한다.

```ts
useSyncExternalStore(
  subscribe,
  () => true, // 브라우저의 값
  () => false, // 서버와 hydration 때의 값
);
```

테마 버튼은 이 값이 `true`가 된 뒤에 선택 표시를 한다. 서버 쪽 값을 `true`로 바꾸면 "서버 HTML에서는 아무것도 선택하지 않는다" 테스트가 실패한다.

`suppressHydrationWarning`은 **그 요소 하나의 속성 차이**만 눈감아 준다. `<html>`에 단 이유는 다음 절의 스크립트가 hydration 전에 클래스를 바꾸기 때문이다. 다른 불일치를 숨기는 데 쓰지 않는다.

<details><summary>Q. `typeof window !== "undefined"`로 나눠서 그리면 안 되나?</summary>

서버에서는 거짓, 브라우저의 첫 렌더링에서는 참이라 두 결과가 달라진다. 에러를 피하려다 hydration 불일치를 만드는 대표적인 방법이다.
</details>

---

## 3. `useEffect`는 화면이 그려진 뒤에 실행된다 (`01-6`)

**코드**: [layout.tsx](../../apps/web/src/app/layout.tsx) (`ThemeProvider`)

저장된 다크 테마를 `useEffect`에서 적용했더니 새로고침 3번 중 2번은 **흰 화면이 먼저 보였다**. effect는 JS를 받고 hydration이 끝난 뒤에야 실행되는데, 브라우저는 그 전에 HTML을 이미 그리기 때문이다.

next-themes는 HTML 안에 작은 **인라인 스크립트**를 넣는다. 브라우저는 HTML을 읽다가 이 스크립트를 만나면 실행부터 하고 다음을 그린다. 새로고침하면서 프레임마다 배경색을 기록해 보니 처음부터 끝까지 어두운 색 하나였다.

**`useEffect`가 필요한 곳은 React 바깥과 맞출 때다.**

| 하려는 일 | 쓸 곳 |
|---|---|
| props나 state로 값을 계산 | 렌더링 중에 바로 계산 |
| 클릭했을 때 저장 | 이벤트 핸들러 |
| 스크롤 감시, 타이머, 외부 라이브러리 연결 | `useEffect` (정리 함수와 함께) |

<details><summary>Q. 계산한 값을 `useEffect`에서 `setState`로 저장하면 무엇이 나쁜가?</summary>

옛 값으로 한 번 그린 뒤 다시 그린다. 렌더링이 한 번 늘고, 잠깐 틀린 화면이 보일 수 있다. 렌더링 중에 계산하면 값이 어긋날 일이 없다.
</details>
