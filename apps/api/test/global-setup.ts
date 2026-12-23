import { PrismaPg } from "@prisma/adapter-pg";
import type { TestProject } from "vitest/node";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { assertTestDatabase } from "./assert-test-database.js";

// E2E 전체에서 딱 한 번, 테스트 파일보다 먼저 실행됨 (여기서 오류 나면 테스트 시작 X)
export default async function setup(project: TestProject): Promise<void> {
  const connectionString = assertTestDatabase(
    project.config.env["DATABASE_URL"],
  );

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 5_000 }),
  });

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    throw new Error(
      "테스트 DB에 연결할 수 없음. 먼저 실행: docker compose up -d --wait",
      { cause: error },
    );
  } finally {
    await prisma.$disconnect();
  }
}
