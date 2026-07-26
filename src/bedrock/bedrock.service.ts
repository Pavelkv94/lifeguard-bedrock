import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BedrockRuntimeClient,
  ConverseCommand,
  InvokeModelCommand,
  type ConverseCommandOutput,
  type Message,
  type ToolConfiguration,
} from '@aws-sdk/client-bedrock-runtime';

interface TitanEmbeddingResponse {
  embedding: number[];
  inputTextTokenCount: number;
}

export interface ConverseTextInput {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
}

export interface ConverseTextResult {
  text: string;
  stopReason: ConverseCommandOutput['stopReason'];
  usage: ConverseCommandOutput['usage'];
  bedrockLatencyMs: number | undefined;
  totalLatencyMs: number;
}

export interface AgentConverseInput {
  systemPrompt: string;
  messages: Message[];
  toolConfig: ToolConfiguration;
  maxTokens?: number;
  temperature?: number;
}

export interface AgentConverseResult {
  response: ConverseCommandOutput;
  totalLatencyMs: number;
}

@Injectable()
export class BedrockService {
  private readonly requestTimeoutMs = 30_000;
  private readonly modelId: string;
  private readonly embeddingModelId: string;

  constructor(
    private readonly client: BedrockRuntimeClient,
    configService: ConfigService,
  ) {
    this.modelId = configService.getOrThrow<string>('BEDROCK_CHAT_MODEL_ID');
    this.embeddingModelId = configService.getOrThrow<string>(
      'BEDROCK_EMBEDDING_MODEL_ID',
    );
  }

  smokeTest(): Promise<ConverseTextResult> {
    return this.converse({
      systemPrompt: 'Follow the user instruction exactly.',
      userPrompt: 'Reply with exactly: LifeGuide NestJS connection works',
      maxTokens: 30,
      temperature: 0,
    });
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

    const response = await this.client.send(command, {
      abortSignal: AbortSignal.timeout(this.requestTimeoutMs),
    });

    const responseBody = new TextDecoder().decode(response.body);
    const parsed = JSON.parse(responseBody) as TitanEmbeddingResponse;

    if (!Array.isArray(parsed.embedding)) {
      throw new Error('Titan returned an invalid embedding response');
    }

    return parsed.embedding;
  }

  async converse(input: ConverseTextInput): Promise<ConverseTextResult> {
    const command = new ConverseCommand({
      modelId: this.modelId,
      system: [
        {
          text: input.systemPrompt,
        },
      ],
      messages: [
        {
          role: 'user',
          content: [
            {
              text: input.userPrompt,
            },
          ],
        },
      ],
      inferenceConfig: {
        maxTokens: input.maxTokens ?? 500,
        temperature: input.temperature ?? 0,
      },
    });

    const startedAt = Date.now();
    const response = await this.client.send(command, {
      abortSignal: AbortSignal.timeout(this.requestTimeoutMs),
    });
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

  async converseForAgent(
    input: AgentConverseInput,
  ): Promise<AgentConverseResult> {
    const command = new ConverseCommand({
      modelId: this.modelId,
      system: [
        {
          text: input.systemPrompt,
        },
      ],
      messages: input.messages,
      toolConfig: input.toolConfig,
      inferenceConfig: {
        maxTokens: input.maxTokens ?? 600,
        temperature: input.temperature ?? 0,
      },
    });

    const startedAt = Date.now();
    const response = await this.client.send(command, {
      abortSignal: AbortSignal.timeout(this.requestTimeoutMs),
    });

    return {
      response,
      totalLatencyMs: Date.now() - startedAt,
    };
  }
}
