import { INestApplication, ValidationPipe } from '@nestjs/common';
import { RequestLoggingInterceptor } from './observability/request-logging.interceptor';

/**
 * Global pipes and interceptors, shared by main.ts and the e2e tests so the
 * tests exercise the same validation as the running app.
 */
export function configureApp<T extends INestApplication>(app: T): T {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(new RequestLoggingInterceptor());

  return app;
}
