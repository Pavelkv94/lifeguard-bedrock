import { Module } from '@nestjs/common';
import { RagService } from './rag.service';
import { RagController } from './rag.controller';
import { BedrockAgentRuntimeClient } from '@aws-sdk/client-bedrock-agent-runtime';
import { ConfigService } from '@nestjs/config';

@Module({
  controllers: [RagController],
  providers: [
    {
      provide: BedrockAgentRuntimeClient,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const region = configService.getOrThrow<string>('AWS_REGION');

        return new BedrockAgentRuntimeClient({
          region,
          maxAttempts: 3,
        });
      },
    },
    RagService,
  ],
  exports: [RagService],
})
export class RagModule {}
