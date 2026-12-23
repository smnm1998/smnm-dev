import { describe, expect, it } from "vitest";
import { assertTestDatabase } from "./assert-test-database.js";

describe("assertTestDatabase", () => {
  it("이름이 _test로 끝나는 DB는 주소를 그대로 돌려준다", () => {
    const url = "postgresql://blog:blog@localhost:5433/blog_test";

    expect(assertTestDatabase(url)).toBe(url);
  });

  it.each([
    ["개발 DB", "postgresql://blog:blog@localhost:5432/blog_dev"],
    [
      "이름 중간에만 _test",
      "postgresql://blog:blog@localhost:5432/blog_test_old",
    ],
    [
      "사용자 이름에만 _test",
      "postgresql://blog_test:blog@localhost:5432/blog",
    ],
    ["DB 이름 없음", "postgresql://blog:blog@localhost:5433"],
    ["주소 없음", undefined],
  ])("%s: 오류를 던진다", (_label, url) => {
    expect(() => assertTestDatabase(url)).toThrow(/테스트 DB가 아니|없음/);
  });
});
