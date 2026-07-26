import { BedrockService } from '../bedrock/bedrock.service';
import { RagService } from '../rag/rag.service';
export declare class AgentService {
    private readonly bedrockService;
    private readonly ragService;
    private readonly maxIterations;
    private readonly logger;
    constructor(bedrockService: BedrockService, ragService: RagService);
    run(question: string, requestId: string): Promise<{
        stopReason: import("@aws-sdk/client-bedrock-runtime").StopReason | undefined;
        answer: string;
        iterations: number;
        toolCalled: boolean;
        toolCallCount: number;
        sources: {
            id: number;
            score: number | null;
            uri: string | null;
            metadata: Record<string, unknown>;
        }[];
        usage: unknown[];
        tokenUsage: {
            inputTokens: number;
            outputTokens: number;
            totalTokens: number;
        };
        latency: {
            turnsMs: number[];
            totalMs: number;
        };
    } | {
        stopReason: string;
        answer: string;
        iterations: number;
        toolCalled: boolean;
        toolCallCount: number;
        sources: {
            id: number;
            score: number | null;
            uri: string | null;
            metadata: Record<string, unknown>;
        }[];
        usage: unknown[];
        tokenUsage: {
            inputTokens: number;
            outputTokens: number;
            totalTokens: number;
        };
        latency: {
            turnsMs: number[];
            totalMs: number;
        };
    }>;
    private aggregateTokenUsage;
    private logCompletion;
    private extractText;
    private executeSearchTool;
}
