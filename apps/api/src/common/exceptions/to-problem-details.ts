import { HttpException } from "@nestjs/common";
import { ErrorCode, type ProblemDetails } from "@repo/shared";
import { STATUS_CODES } from "node:http";
import { AppException } from "./app.exception.js";
import { ValidationException } from "./validation.exception.js";

// HttpException(Nest 내장, Express 오류)은 상태코드로 에러 코드를 정함
const CODE_BY_STATUS: Partial<Record<number, ErrorCode>> = {
  400: ErrorCode.BAD_REQUEST,
  401: ErrorCode.UNAUTHORIZED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  429: ErrorCode.RATE_LIMITED,
};

const INTERNAL_DETAIL = "서버에서 오류가 발생했습니다.";

// 어떤 예외든 RFC 9457 본문으로 변경됨. 5xx의 내부 메시지는 응답에 안넣음
export function toProblemDetails(
  exception: unknown,
  instance: string,
): ProblemDetails {
  if (exception instanceof ValidationException) {
    return {
      ...build(
        exception.getStatus(),
        exception.errorCode,
        exception.message,
        instance,
      ),
      errors: exception.errors,
    };
  }

  // 하위 클래스를 먼저 검사해야 함 (ValidationException도 AppException이라서)
  if (exception instanceof AppException) {
    return build(
      exception.getStatus(),
      exception.errorCode,
      exception.message,
      instance,
    );
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const isServerError = status >= 500;
    return build(
      status,
      CODE_BY_STATUS[status] ??
        (isServerError ? ErrorCode.INTERNAL_ERROR : ErrorCode.BAD_REQUEST),
      isServerError ? INTERNAL_DETAIL : exception.message,
      instance,
    );
  }

  return build(500, ErrorCode.INTERNAL_ERROR, INTERNAL_DETAIL, instance);
}

function build(
  status: number,
  code: ErrorCode,
  detail: string,
  instance: string,
): ProblemDetails {
  return {
    type: "about:blank",
    // about:blank일 때 title은 상태 코드의 표준 문구 (RFC 9457 4.2.1)
    title: STATUS_CODES[status] ?? "Unknown Error",
    status,
    detail,
    instance,
    code,
  };
}
