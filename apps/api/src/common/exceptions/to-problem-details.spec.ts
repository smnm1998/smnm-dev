import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ErrorCode } from "@repo/shared";
import { describe, expect, it } from "vitest";
import { AppException } from "./app.exception.js";
import { toProblemDetails } from "./to-problem-details.js";
import { ValidationException } from "./validation.exception.js";

describe("toProblemDetails", () => {
  it("도메인 예외는 자기 에러 코드와 detail을 그대로 쓴다", () => {
    // 400의 기본 코드는 BAD_REQUEST라서, 결과가 VALIDATION_FAILED면 예외의 코드를 쓴 것
    const e = new AppException(
      HttpStatus.BAD_REQUEST,
      ErrorCode.VALIDATION_FAILED,
      "요청 값이 올바르지 않습니다.",
    );

    expect(toProblemDetails(e, "/posts")).toEqual({
      type: "about:blank",
      title: "Bad Request",
      status: 400,
      detail: "요청 값이 올바르지 않습니다.",
      instance: "/posts",
      code: "VALIDATION_FAILED",
    });
  });

  it("Nest 내장 예외는 상태 코드로 에러 코드를 정한다", () => {
    const body = toProblemDetails(
      new NotFoundException("Cannot GET /nope"),
      "/nope",
    );

    expect(body).toMatchObject({
      status: 404,
      title: "Not Found",
      code: "NOT_FOUND",
      detail: "Cannot GET /nope",
    });
  });

  it("잘못된 JSON 같은 400은 BAD_REQUEST다", () => {
    const body = toProblemDetails(
      new BadRequestException("Unexpected token"),
      "/x",
    );

    expect(body).toMatchObject({ status: 400, code: "BAD_REQUEST" });
  });

  it("표에 없는 4xx는 상태 코드를 유지하고 BAD_REQUEST로 묶는다", () => {
    const body = toProblemDetails(new PayloadTooLargeException(), "/x");

    expect(body).toMatchObject({
      status: 413,
      title: "Payload Too Large",
      code: "BAD_REQUEST",
    });
  });

  it("일반 Error는 500이고 내부 메시지를 응답에 넣지 않는다", () => {
    const body = toProblemDetails(
      new Error("connect ECONNREFUSED 10.0.0.5:5432"),
      "/x",
    );

    expect(body).toMatchObject({
      status: 500,
      title: "Internal Server Error",
      code: "INTERNAL_ERROR",
      detail: "서버에서 오류가 발생했습니다.",
    });
    expect(JSON.stringify(body)).not.toContain("ECONNREFUSED");
  });

  it("5xx HttpException은 상태 코드를 유지하고 메시지는 숨긴다", () => {
    const internal = toProblemDetails(
      new InternalServerErrorException("secret table missing"),
      "/x",
    );
    const unavailable = toProblemDetails(
      new ServiceUnavailableException("db down"),
      "/x",
    );

    expect(internal).toMatchObject({
      status: 500,
      code: "INTERNAL_ERROR",
      detail: "서버에서 오류가 발생했습니다.",
    });
    expect(unavailable).toMatchObject({
      status: 503,
      code: "INTERNAL_ERROR",
      detail: "서버에서 오류가 발생했습니다.",
    });
  });

  it("검증 예외는 errors를 함께 싣는다", () => {
    const errors = [
      { pointer: "#/tags/0/name", detail: "name must be a string" },
    ];

    expect(toProblemDetails(new ValidationException(errors), "/posts")).toEqual(
      {
        type: "about:blank",
        title: "Bad Request",
        status: 400,
        detail: "요청 값이 올바르지 않습니다.",
        instance: "/posts",
        code: "VALIDATION_FAILED",
        errors,
      },
    );
  });

  it("Error가 아닌 값을 throw해도 500으로 바꾼다", () => {
    expect(toProblemDetails("boom", "/x")).toMatchObject({
      status: 500,
      code: "INTERNAL_ERROR",
    });
  });
});
