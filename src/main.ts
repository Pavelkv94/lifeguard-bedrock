import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { RequestLoggingInterceptor } from './observability/request-logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(new RequestLoggingInterceptor());

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap().catch((error: unknown) => {
  // e.g. a missing AWS_REGION / BEDROCK_KNOWLEDGE_BASE_ID or a busy port
  new Logger('Bootstrap').error(
    'Failed to start the application',
    error instanceof Error ? error.stack : String(error),
  );
  process.exit(1);
});
