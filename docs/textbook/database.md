# 데이터베이스

[차례](README.md)

## 1. Docker: 이미지, 컨테이너, 볼륨 (`01-5`)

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

## 2. Prisma: 스키마가 원본, 코드는 결과물 (`01-5`)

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

## 3. 접속 주소도 URL이다 (`01-5`)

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

## 4. 커넥션 풀과 늦은 접속 (`01-5`)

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

그대로 두면 접속이 안 될 때 요청이 끝없이 기다린다. `connectionTimeoutMillis: 5_000`을 넣자 5.06초 뒤 오류로 끝났다. 이미 맺은 연결에는 적용되지 않는다('제한 시간' 절).

<details><summary>Q. DB가 꺼져 있으면 서버도 죽어야 하지 않나?</summary>

이 프로젝트는 띄우는 쪽을 골랐다. 시작할 때 죽게 하면 DB의 짧은 장애가 서버의 재시작 반복으로 번진다. DB 상태는 준비 확인('헬스체크' 절)이 알린다.
</details>

---

## 5. 헬스체크: 생존과 준비 (`01-3`, `01-5`)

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

## 6. `pg_stat_activity`: DB에게 직접 물어보기 (`01-5`)

**코드**: [database.e2e-spec.ts](../../apps/api/test/database.e2e-spec.ts)

Postgres가 **지금 맺어진 연결을 한 줄씩 보여 주는 시스템 뷰**다. 누가, 어떤 DB에, 무슨 쿼리로 붙어 있는지 나온다. "연결이 너무 많다"는 문제가 생기면 먼저 보는 곳이다.

```sql
SELECT count(*)::int AS count
FROM pg_stat_activity
WHERE application_name = 'shutdown_test';
```

`application_name`은 연결에 붙이는 이름표다. 접속 주소에 `?application_name=...`으로 넣는다. 같은 DB를 쓰는 다른 연결과 구분해서 셀 수 있다.

`$disconnect()`가 **호출됐는지**만 확인하면, 그 뒤 연결이 다시 열린 경우([우아한 종료](node.md))를 놓친다. DB의 실제 상태를 봐야 한다.

<details><summary>Q. 연결이 새는지(leak) 어떻게 확인하나?</summary>

`pg_stat_activity`에서 연결 수가 요청이 끝난 뒤에도 줄지 않는지 본다. `application_name`을 붙여 두면 어느 서비스의 연결인지 알 수 있다.
</details>

---

## 7. 제한 시간은 구간마다 따로다 (`01-5`)

**코드**: [prisma.service.ts](../../apps/api/src/prisma/prisma.service.ts)

외부에 요청할 때는 **상대가 영원히 답하지 않는 경우**를 정해 두어야 한다. DB 요청은 세 구간으로 나뉘고, 옵션도 따로다. `pg`의 기본값은 모두 무한 대기다.

| 옵션 | 막는 상황 | 누가 끊나 |
|---|---|---|
| `connectionTimeoutMillis` | 새로 접속이 안 됨 | 서버(Node) |
| `statement_timeout` | 쿼리가 너무 오래 걸림 | **DB** |
| `query_timeout` | 연결은 있는데 DB가 답이 없음 | 서버(Node) |

연결을 맺은 뒤 DB를 멈추거나(`docker pause`) 7초짜리 쿼리를 보낸 결과다. 제한은 3~4초로 두었다.

| 설정 | DB가 멈춤 | 느린 쿼리 | 쿼리가 DB에 남나 |
|---|---|---|---|
| 접속 제한만 | **응답 없음** | 7초 뒤 성공 | – |
| `statement_timeout` | **응답 없음** | 3초 뒤 취소 | 안 남음 |
| `query_timeout` | 3초 뒤 오류 | 3초 뒤 오류 | **계속 실행됨** |
| 둘 다 | 4초 뒤 오류 | 3초 뒤 취소 | 안 남음 |

멈춘 DB는 스스로 취소할 수 없고, 서버가 포기해도 DB는 그 사실을 모른다. 그래서 둘을 함께 쓰고, DB가 먼저 취소하도록 `query_timeout`을 더 길게 둔다.

<details><summary>Q. 접속 제한 시간을 뒀는데도 요청이 끝나지 않을 수 있나?</summary>

그렇다. 풀에 있던 연결을 재사용하면 접속 단계를 건너뛰므로 그 제한이 적용되지 않는다. 쿼리 단계의 제한 시간이 따로 필요하다.
</details>

---

## 8. raw SQL: 값은 파라미터로 보낸다 (`01-5`)

**코드**: [database.e2e-spec.ts](../../apps/api/test/database.e2e-spec.ts) · [health.controller.ts](../../apps/api/src/health/health.controller.ts)

`$queryRaw`는 함수 호출처럼 보이지 않지만 **태그 템플릿**이다. 문자열 조각과 `${값}`을 따로 받기 때문에, SQL에 값을 이어 붙이지 않고 파라미터로 보낼 수 있다.

이름이 `a`, `b`인 두 줄에서 입력값 `x' OR '1'='1`로 찾은 결과다.

```
$queryRaw 태그 템플릿             []
$queryRawUnsafe + 문자열 연결     [ { name: 'a' }, { name: 'b' } ]   ← 조건이 뚫림
```

문자열로 이어 붙이면 입력이 SQL 문법의 일부가 된다. 이것이 **SQL 인젝션**이다.

**`count(*)`는 `bigint`로 온다.** JS의 `number`보다 큰 값을 담을 수 있어서다. 그대로 응답에 실으면 `Do not know how to serialize a BigInt`로 실패하므로 `count(*)::int`로 바꾼다.

SQL 안의 이름은 타입 검사가 보지 않는다. `pg_stat_acitivity` 오타는 tsc와 ESLint를 통과하고 실제 DB에서 실패했다.

<details><summary>Q. SQL 인젝션은 어떻게 막나?</summary>

값을 SQL 문자열에 이어 붙이지 않고 파라미터로 보낸다. DB가 문장과 값을 따로 받으므로 값 안의 따옴표나 `OR`가 문법으로 해석되지 않는다.
</details>
