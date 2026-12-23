# HTTP와 보안

[차례](README.md)

## 1. 출처(Origin)와 CORS (`01-3`)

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

## 2. 단순 요청과 preflight (`01-3`)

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

## 3. 보안 헤더: helmet (`01-3`)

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

## 4. 응답 증폭: 작은 입력, 큰 출력 (`01-4`)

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
