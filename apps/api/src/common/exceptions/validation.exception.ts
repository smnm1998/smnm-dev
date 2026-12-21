import { HttpStatus } from "@nestjs/common";
import { ErrorCode, type ValidationErrorItem } from "@repo/shared";
import { AppException } from "./app.exception.js";

// DTO 검증 실패 전용 예외. 필드별 오류(errors)는 이 예외만 가진다 (docs/conventions/api.md 5번)
export class ValidationException extends AppException {
  constructor(readonly errors: ValidationErrorItem[]) {
    super(
      HttpStatus.BAD_REQUEST,
      ErrorCode.VALIDATION_FAILED,
      "요청 값이 올바르지 않습니다.",
    );
  }
}
