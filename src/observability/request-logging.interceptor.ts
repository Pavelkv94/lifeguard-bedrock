import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { catchError, tap, throwError, type Observable } from 'rxjs';

export type RequestWithId = Request & {
  requestId: string;
};

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithId>();
    const response = context.switchToHttp().getResponse<Response>();

    const incomingRequestId = request.headers['x-request-id'];

    const requestId =
      typeof incomingRequestId === 'string' &&
      /^[a-zA-Z0-9._-]{1,100}$/.test(incomingRequestId)
        ? incomingRequestId
        : randomUUID();

    request.requestId = requestId;
    response.setHeader('x-request-id', requestId);

    const startedAt = Date.now();

    const logCompletion = (statusCode: number): void => {
      this.logger.log(
        JSON.stringify({
          event: 'http_request_completed',
          requestId,
          method: request.method,
          path: request.originalUrl,
          statusCode,
          durationMs: Date.now() - startedAt,
        }),
      );
    };

    return next.handle().pipe(
      tap(() => logCompletion(response.statusCode)),
      catchError((error: unknown) => {
        const statusCode =
          error instanceof HttpException ? error.getStatus() : 500;

        logCompletion(statusCode);

        return throwError(() => error);
      }),
    );
  }
}
