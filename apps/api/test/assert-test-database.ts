// 테스트 데이터를 지우므로 이름이 _test로 끝나는 DB만 허용함
export function assertTestDatabase(url: string | undefined): string {
  if (!url) {
    throw new Error("DATABASE_URL이 없음 (vitest.e2e.config.ts의 test.env)");
  }

  const name = new URL(url).pathname.slice(1);

  if (!name.endsWith("_test")) {
    throw new Error(`테스트 DB가 아니라서 멈춤: "${name}" (예: blog_test)`);
  }

  return url;
}
