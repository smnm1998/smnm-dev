import { HttpException, type HttpStatus } from "@nestjs/common";
import type { ErrorCode } from "@repo/shared";

/**
 * 에러 코드를 담는 도메인 예외 기반 클래스
 * detail은 응답 본문에 그대로 나가므로 화면에 보여줘도 되는 문장만 넣음
 */
export class AppException extends HttpException {
  // 부모의 errorCode(string)를 ErrorCode로 좁힌다. declare라서 필드를 새로 만들지 않음
  declare readonly errorCode: ErrorCode;

  constructor(
    status: HttpStatus,
    code: ErrorCode,
    detail: string,
    options?: { cause?: unknown },
  ) {
    super(detail, status, { cause: options?.cause, errorCode: code });
  }
}
