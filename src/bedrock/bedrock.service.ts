import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BedrockRuntimeClient,
  ConverseCommand,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';

interface TitanEmbeddingResponse {
    embedding: number[];
    inputTextTokenCount: number;
  }

@Injectable()
export class BedrockService {
  private readonly modelId: string;
  private readonly embeddingModelId: string;

  constructor(
    private readonly client: BedrockRuntimeClient,
    configService: ConfigService,
  ) {
    this.modelId = configService.getOrThrow<string>(
      'BEDROCK_CHAT_MODEL_ID',
    );
    this.embeddingModelId = configService.getOrThrow<string>(
      'BEDROCK_EMBEDDING_MODEL_ID',
    );
  }

  async smokeTest() {
    const command = new ConverseCommand({
      modelId: this.modelId,
      messages: [
        {
          role: 'user',
          content: [
            {
              text: 'Reply with exactly: LifeGuide NestJS connection works',
            },
          ],
        },
      ],
      inferenceConfig: {
        maxTokens: 30,
        temperature: 0,
      },
    });

    const startedAt = Date.now();
    const response = await this.client.send(command);
    const totalLatencyMs = Date.now() - startedAt;

    const text =
      response.output?.message?.content
        ?.map((block) => block.text)
        .filter((part): part is string => typeof part === 'string')
        .join('') ?? '';

    return {
      text,
      stopReason: response.stopReason,
      usage: response.usage,
      bedrockLatencyMs: response.metrics?.latencyMs,
      totalLatencyMs,
    };
  }

  async createEmbedding(text: string): Promise<number[]> {
    const command = new InvokeModelCommand({
      modelId: this.embeddingModelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        inputText: text,
        dimensions: 512,
        normalize: true,
        embeddingTypes: ['float'],
      }),
    });
  
    const response = await this.client.send(command);
  
    const responseBody = new TextDecoder().decode(response.body);
    const parsed = JSON.parse(responseBody) as TitanEmbeddingResponse;
  
    if (!Array.isArray(parsed.embedding)) {
      throw new Error('Titan returned an invalid embedding response');
    }
  
    return parsed.embedding;
  }
}