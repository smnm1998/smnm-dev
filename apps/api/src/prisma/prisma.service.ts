import { Injectable, type OnApplicationShutdown } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaPg } from "@prisma/adapter-pg";
import type { Env } from "../config/env.schema.js";
import { PrismaClient } from "../generated/prisma/client.js";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnApplicationShutdown
{
  constructor(config: ConfigService<Env, true>) {
    super({
      adapter: new PrismaPg({
        connectionString: config.get("DATABASE_URL", { infer: true }),
        // pg 기본값은 0(무한 대기). 새로 접속할 때 5초 안에 안 되면 오류로 끝냄
        connectionTimeoutMillis: 5_000,
        // 쿼리가 느릴 때: DB가 스스로 취소함
        statement_timeout: 10_000,
        // DB가 멈춰 취소도 못할 때
        query_timeout: 12_000,
      }),
    });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.$disconnect();
  }
}
