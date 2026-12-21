import { Body, Controller, Get, Post } from "@nestjs/common";
import { Type } from "class-transformer";
import { IsString, ValidateNested } from "class-validator";

class TagDto {
  @IsString()
  name!: string;
}

class CreatePostDto {
  @IsString()
  title!: string;

  @ValidateNested({ each: true })
  @Type(() => TagDto)
  tags!: TagDto[];
}

// E2E 전용 라우트 (createTestApp({ controllers })로만 붙고 빌드(dist)에는 들어가지 않음)
@Controller("test-errors")
export class ErrorsTestController {
  @Post("posts")
  create(@Body() dto: CreatePostDto): { title: string } {
    return { title: dto.title };
  }

  @Get("crash")
  crash(): never {
    // 응답에 나가면 안 되는 내부 정보를 일부러 담음
    throw new Error("connect ECONNREFUSED 10.0.0.5:5432");
  }
}
