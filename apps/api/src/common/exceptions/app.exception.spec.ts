import { HttpException, HttpStatus } from "@nestjs/common";
import { ErrorCode } from "@repo/shared";
import { describe, expect, it } from "vitest";
import { AppException } from "./app.exception.js";

describe("AppException", () => {
  it("상태 코드, 에러 코드, detail을 담는다", () => {
    const e = new AppException(
      HttpStatus.NOT_FOUND,
      ErrorCode.NOT_FOUND,
      "글을 찾을 수 없습니다.",
    );

    expect(e.getStatus()).toBe(404);
    expect(e.errorCode).toBe("NOT_FOUND");
    expect(e.message).toBe("글을 찾을 수 없습니다.");
  });

  it("HttpException이라서 Nest가 HTTP 예외로 다룬다", () => {
    const e = new AppException(
      HttpStatus.FORBIDDEN,
      ErrorCode.FORBIDDEN,
      "권한이 없습니다.",
    );

    expect(e).toBeInstanceOf(HttpException);
  });

  it("원인 에러를 cause로 보존한다", () => {
    const cause = new Error("db timeout");
    const e = new AppException(
      HttpStatus.NOT_FOUND,
      ErrorCode.NOT_FOUND,
      "없음",
      { cause },
    );

    expect(e.cause).toBe(cause);
  });
});
