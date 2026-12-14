import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { configureApp } from './configure-app';

async function bootstrap() {
  const app = configureApp(await NestFactory.create(AppModule));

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
