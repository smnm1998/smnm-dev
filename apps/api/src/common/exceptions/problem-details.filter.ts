import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
} from "@nestjs/common";
import { PROBLEM_JSON } from "@repo/shared";
import type { Request, Response } from "express";
import { Logger } from "nestjs-pino";
import { toProblemDetails } from "./to-problem-details.js";

// @Catch()에 인자가 없으면 HttpException뿐 아니라 모든 예외를 잡는다
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  constructor(private readonly logger: Logger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const body = toProblemDetails(exception, req.path);

    // 5xx는 예상하지 못한 오류라 원인(메시지, 스택)을 로그에만 남긴다
    if (body.status >= 500) {
      this.logger.error(exception, ProblemDetailsFilter.name);
    }

    res.status(body.status).type(PROBLEM_JSON).json(body);
  }
}
