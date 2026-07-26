import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BedrockAgentRuntimeClient,
  RetrieveCommand,
} from '@aws-sdk/client-bedrock-agent-runtime';

export interface RetrieveKnowledgeInput {
  query: string;
  numberOfResults: number;
  topic?: string;
}

export interface RetrievedChunk {
  text: string;
  score: number | null;
  sourceUri: string | null;
  metadata: Record<string, unknown>;
}

@Injectable()
export class RagService {
  private readonly requestTimeoutMs = 10_000;
  private readonly knowledgeBaseId: string;

  constructor(
    private readonly client: BedrockAgentRuntimeClient,
    configService: ConfigService,
  ) {
    this.knowledgeBaseId = configService.getOrThrow<string>(
      'BEDROCK_KNOWLEDGE_BASE_ID',
    );
  }

  async retrieve(input: RetrieveKnowledgeInput): Promise<RetrievedChunk[]> {
    const filter = input.topic
      ? {
          equals: {
            key: 'topic',
            value: input.topic,
          },
        }
      : undefined;

    const command = new RetrieveCommand({
      knowledgeBaseId: this.knowledgeBaseId,
      retrievalQuery: {
        text: input.query,
      },
      retrievalConfiguration: {
        vectorSearchConfiguration: {
          numberOfResults: input.numberOfResults,
          ...(filter ? { filter } : {}),
        },
      },
    });

    const response = await this.client.send(command, {
      abortSignal: AbortSignal.timeout(this.requestTimeoutMs),
    });

    return (response.retrievalResults ?? []).map((result) => ({
      text: result.content?.text ?? '',
      score: result.score ?? null,
      sourceUri: result.location?.s3Location?.uri ?? null,
      metadata: result.metadata ?? {},
    }));
  }
}
