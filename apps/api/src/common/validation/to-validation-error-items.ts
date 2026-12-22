import type { ValidationErrorItem } from "@repo/shared";
import type { ValidationError } from "class-validator";

// class-validator의 오류 트리를 평평한 목록으로 정제. 위치는 JSON Pointer(RFC 6901)
export function toValidationErrorItems(
  errors: ValidationError[],
  parentPointer = "#",
): ValidationErrorItem[] {
  return errors.flatMap((error) => {
    const pointer = `${parentPointer}/${escapeToken(error.property)}`;
    const own = Object.values(error.constraints ?? {}).map((detail) => ({
      pointer,
      detail,
    }));

    return [...own, ...toValidationErrorItems(error.children ?? [], pointer)];
  });
}

// 키 안의 ~와 /를 경로 구분자로 구별되게 바꿈. ~를 먼저 바꿔야 함 (RFC 6901 4절)
function escapeToken(token: string): string {
  return token.replaceAll("~", "~0").replaceAll("/", "~1");
}
