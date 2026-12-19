import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { envSchema, type Env } from "./config/env.schema.js";
import { HealthModule } from "./health/health.module.js";
import { createPinoHttpOptions } from "./logger/logger.options.js";
import { APP_FILTER } from "@nestjs/core";
import { ProblemDetailsFilter } from "./common/exceptions/problem-details.filter.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: envSchema,
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: createPinoHttpOptions(
          config.get("NODE_ENV", { infer: true }),
        ),
      }),
    }),
    HealthModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: ProblemDetailsFilter }],
})
export class AppModule {}
