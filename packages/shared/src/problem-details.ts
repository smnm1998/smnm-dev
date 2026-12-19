import type { ErrorCode } from "./error-codes.js";

export const PROBLEM_JSON = "application/problem+json";

export interface ValidationErrorItem {
  // JSON Pointer (RFC 6901), Ex) "#/tags/0/name"
  pointer: string;
  detail: string;
}

// RFC 9457 표준 필드 + 확장 필드 code, errors
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  code: ErrorCode;
  errors?: ValidationErrorItem[];
}
