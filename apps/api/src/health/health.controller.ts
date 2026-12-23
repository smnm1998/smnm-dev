import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";

interface HealthStatus {
  status: "ok";
}

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  // 서버 프로세스가 응답하는지만 확인 (DB가 꺼져 있어도 200)
  @Get()
  check(): HealthStatus {
    return { status: "ok" };
  }

  // 요청을 받을 준비가 됐는지 확인 (DB까지 실제로 다녀옴)
  @Get("ready")
  async ready(): Promise<HealthStatus> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      // 원인은 cause로 넘겨 로그에만 남김
      throw new ServiceUnavailableException(undefined, { cause: error });
    }

    return { status: "ok" };
  }
}
