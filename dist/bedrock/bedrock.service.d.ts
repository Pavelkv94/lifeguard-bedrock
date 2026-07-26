import { ConfigService } from '@nestjs/config';
import { BedrockRuntimeClient, type ConverseCommandOutput, type Message, type ToolConfiguration } from '@aws-sdk/client-bedrock-runtime';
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
export declare class BedrockService {
    private readonly client;
    private readonly requestTimeoutMs;
    private readonly modelId;
    private readonly embeddingModelId;
    constructor(client: BedrockRuntimeClient, configService: ConfigService);
    smokeTest(): Promise<ConverseTextResult>;
    createEmbedding(text: string): Promise<number[]>;
    converse(input: ConverseTextInput): Promise<ConverseTextResult>;
    converseForAgent(input: AgentConverseInput): Promise<AgentConverseResult>;
}
