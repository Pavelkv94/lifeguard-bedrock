import { Module } from '@nestjs/common';
import { BedrockService } from './bedrock.service';
import { BedrockController } from './bedrock.controller';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { ConfigService } from '@nestjs/config';

@Module({
  controllers: [BedrockController],
  providers: [
    {
      provide: BedrockRuntimeClient,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const region = configService.getOrThrow<string>('AWS_REGION');

        return new BedrockRuntimeClient({
          region,
          maxAttempts: 3,
        });
      },
    },
    BedrockService,
  ],
  exports: [BedrockService],
})
export class BedrockModule {}
