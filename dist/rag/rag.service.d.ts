import { ConfigService } from '@nestjs/config';
import { BedrockAgentRuntimeClient } from '@aws-sdk/client-bedrock-agent-runtime';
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
export declare class RagService {
    private readonly client;
    private readonly requestTimeoutMs;
    private readonly knowledgeBaseId;
    constructor(client: BedrockAgentRuntimeClient, configService: ConfigService);
    retrieve(input: RetrieveKnowledgeInput): Promise<RetrievedChunk[]>;
}
