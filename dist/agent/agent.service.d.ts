import { BedrockService } from '../bedrock/bedrock.service';
import { RagService } from '../rag/rag.service';
export declare class AgentService {
    private readonly bedrockService;
    private readonly ragService;
    constructor(bedrockService: BedrockService, ragService: RagService);
    run(question: string): Promise<{
        stopReason: import("@aws-sdk/client-bedrock-runtime").StopReason | undefined;
        answer: string;
        toolCalled: boolean;
        sources: never[];
        usage: {
            firstTurn: import("@aws-sdk/client-bedrock-runtime").TokenUsage | undefined;
            finalTurn: null;
        };
        latency: {
            firstTurnMs: number;
            finalTurnMs: null;
            totalMs: number;
        };
        tool?: undefined;
    } | {
        stopReason: import("@aws-sdk/client-bedrock-runtime").StopReason | undefined;
        answer: string;
        toolCalled: boolean;
        tool: {
            name: string;
            input: import("./search-knowledge-base-tool").SearchKnowledgeBaseToolInput;
        };
        sources: {
            id: number;
            score: number | null;
            uri: string | null;
            metadata: Record<string, unknown>;
        }[];
        usage: {
            firstTurn: import("@aws-sdk/client-bedrock-runtime").TokenUsage | undefined;
            finalTurn: import("@aws-sdk/client-bedrock-runtime").TokenUsage | undefined;
        };
        latency: {
            firstTurnMs: number;
            finalTurnMs: number;
            totalMs: number;
        };
    }>;
    private extractText;
}
