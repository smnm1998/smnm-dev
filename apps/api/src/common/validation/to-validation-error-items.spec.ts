import type { ValidationError } from "class-validator";
import { describe, expect, it } from "vitest";
import { toValidationErrorItems } from "./to-validation-error-items.js";

describe("toValidationErrorItems", () => {
  it("규칙 하나가 항목 하나가 된다", () => {
    const errors: ValidationError[] = [
      {
        property: "title",
        constraints: {
          isString: "title must be a string",
          isNotEmpty: "title should not be empty",
        },
      },
    ];

    expect(toValidationErrorItems(errors)).toEqual([
      { pointer: "#/title", detail: "title must be a string" },
      { pointer: "#/title", detail: "title should not be empty" },
    ]);
  });

  it("중첩된 오류는 부모 경로를 이어 붙인다", () => {
    const errors: ValidationError[] = [
      {
        property: "tags",
        children: [
          {
            property: "0",
            children: [
              {
                property: "name",
                constraints: { isString: "name must be a string" },
              },
            ],
          },
        ],
      },
    ];

    expect(toValidationErrorItems(errors)).toEqual([
      { pointer: "#/tags/0/name", detail: "name must be a string" },
    ]);
  });

  it("키 안의 ~와 /는 ~0, ~1로 바꾼다", () => {
    const errors: ValidationError[] = [
      { property: "a/b~c", constraints: { whitelistValidation: "x" } },
    ];

    expect(toValidationErrorItems(errors)[0]?.pointer).toBe("#/a~1b~0c");
  });
});
