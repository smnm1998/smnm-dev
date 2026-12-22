import { Type } from "class-transformer";
import { IsString, ValidateNested } from "class-validator";
import { createValidationPipe } from "./create-validation-pipe.js";
import { ValidationException } from "../exceptions/validation.exception.js";
import { describe, it, expect } from "vitest";

class TagDto {
  @IsString()
  name!: string;
}

class CreatePostDto {
  @IsString()
  title!: string;

  // 중첩 객체는 @Type이 있어야 TagDto 인스턴스로 바뀌고 안쪽 규칙이 검사됨
  @ValidateNested({ each: true })
  @Type(() => TagDto)
  tags!: TagDto[];
}

// 실제 파이프에 body를 넣어 본다 (Nest가 컨트롤러 인자마다 하는 일)
function validateBody(body: unknown): Promise<unknown> {
  return createValidationPipe().transform(body, {
    type: "body",
    metatype: CreatePostDto,
  });
}

async function catchError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("예외가 나지 않음");
}

describe("createValidationPipe", () => {
  it("중첩된 배열 안의 오류를 JSON Pointer로 알려 준다.", async () => {
    const error = await catchError(
      validateBody({ title: "글", tags: [{ name: 1 }] }),
    );

    expect(error).toBeInstanceOf(ValidationException);
    expect((error as ValidationException).errors).toEqual([
      { pointer: "#/tags/0/name", detail: "name must be a string" },
    ]);
  });

  it("DTO에 없는 키는 거절한다", async () => {
    const error = await catchError(
      validateBody({
        title: "글",
        tags: [],
        isAdmin: true,
      }),
    );

    expect((error as ValidationException).errors).toEqual([
      { pointer: "#/isAdmin", detail: "property isAdmin should not exist" },
    ]);
  });

  it("오류는 앞에서부터 20개까지만 보낸다", async () => {
    const unknownKeys = Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`k${i}`, 0]),
    );

    const error = await catchError(
      validateBody({ title: "글", tags: [], ...unknownKeys }),
    );

    const errors = (error as ValidationException).errors;
    expect(errors).toHaveLength(20);
    expect(errors[0]).toEqual({
      pointer: "#/k0",
      detail: "property k0 should not exist",
    });
  });

  it("올바른 값은 DTO 인스턴스로 바꿔서 넘긴다", async () => {
    const dto = await validateBody({ title: "글", tags: [{ name: "nest" }] });

    expect(dto).toBeInstanceOf(CreatePostDto);
    expect((dto as CreatePostDto).tags[0]).toBeInstanceOf(TagDto);
  });
});
