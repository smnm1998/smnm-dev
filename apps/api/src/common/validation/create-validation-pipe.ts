import { ValidationPipe } from "@nestjs/common";
import { ValidationException } from "../exceptions/validation.exception.js";
import { toValidationErrorItems } from "./to-validation-error-items.js";

// 오류 목록은 앞에서부터 이만큼만 보냄 (모르는 키 1만 개짜리 102KB 요청 -> 669KB 응답 실측)
const MAX_VALIDATION_ERRORS = 20;

// 전역 검증 파이프 (AppModule과 단위 테스트가 같은 설정을 사용)
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    // DTO에 없는 키는 지우지 않고 400으로 거절 (조용히 버리면 오타를 못 알아봄)
    whitelist: true,
    forbidNonWhitelisted: true,
    // 핸들러가 객체 대신 DTO 인스턴스를 받음
    transform: true,
    exceptionFactory: (errors) =>
      new ValidationException(
        toValidationErrorItems(errors).slice(0, MAX_VALIDATION_ERRORS),
      ),
  });
}
