import { describe, expect, it } from "vitest";
import { envSchema } from "./env.schema.js";

const required = {
  CORS_ORIGINS: "http://localhost:3000",
  DATABASE_URL: "postgresql://blog:blog@localhost:5432/blog_dev",
};

describe("envSchema", () => {
  it("필수 값만 있으면 나머지는 기본값으로 채운다", () => {
    expect(envSchema.parse(required)).toEqual({
      NODE_ENV: "development",
      PORT: 4000,
      CORS_ORIGINS: ["http://localhost:3000"],
      DATABASE_URL: "postgresql://blog:blog@localhost:5432/blog_dev",
    });
  });

  it("문자열 값을 쓰기 좋은 타입으로 바꾼다", () => {
    const env = envSchema.parse({
      ...required,
      PORT: "8080",
      CORS_ORIGINS: "http://localhost:3000, https://smnm.dev",
    });

    expect(env.PORT).toBe(8080);
    expect(env.CORS_ORIGINS).toEqual([
      "http://localhost:3000",
      "https://smnm.dev",
    ]);
  });

  it("필수 값이 없으면 빠진 키를 알려준다", () => {
    const result = envSchema.safeParse({});

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path)).toEqual([
      ["CORS_ORIGINS"],
      ["DATABASE_URL"],
    ]);
  });

  it.each([
    ["PORT", "abc"],
    ["PORT", "70000"],
    ["NODE_ENV", "staging"],
    ["CORS_ORIGINS", "localhost:3000"],
    ["CORS_ORIGINS", "https://smnm.dev/"],
    ["CORS_ORIGINS", "ftp://smnm.dev"],
    ["DATABASE_URL", "localhost:5432/blog_dev"],
    ["DATABASE_URL", "mysql://blog:blog@localhost:3306/blog_dev"],
  ])("%s=%s 는 형식 오류로 거절한다", (key, value) => {
    const result = envSchema.safeParse({ ...required, [key]: value });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path[0]).toBe(key);
  });
});
