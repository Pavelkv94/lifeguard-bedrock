import { ConfigService } from '@nestjs/config';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
export declare class BedrockService {
    private readonly client;
    private readonly modelId;
    private readonly embeddingModelId;
    constructor(client: BedrockRuntimeClient, configService: ConfigService);
    smokeTest(): Promise<{
        text: string;
        stopReason: import("@aws-sdk/client-bedrock-runtime").StopReason | undefined;
        usage: import("@aws-sdk/client-bedrock-runtime").TokenUsage | undefined;
        bedrockLatencyMs: number | undefined;
        totalLatencyMs: number;
    }>;
    createEmbedding(text: string): Promise<number[]>;
}
