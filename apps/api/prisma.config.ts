import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // generate는 DB 주소가 없어도 되므로(CI, Docker 빌드) env() 대신 직접 읽음
    url: process.env.DATABASE_URL ?? "",
  },
});
