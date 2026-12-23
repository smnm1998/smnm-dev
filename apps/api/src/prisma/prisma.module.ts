import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service.js";

// 기능 모듈마다 import에 적지 않아도 PrismaService를 주입받을 수 있음
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
