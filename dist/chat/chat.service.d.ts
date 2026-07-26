import { BedrockService } from '../bedrock/bedrock.service';
import { RagService } from '../rag/rag.service';
export interface ChatInput {
    question: string;
    numberOfResults: number;
    topic?: string;
}
export declare class ChatService {
    private readonly ragService;
    private readonly bedrockService;
    private readonly minimumRelevanceScore;
    constructor(ragService: RagService, bedrockService: BedrockService);
    answer(input: ChatInput): Promise<{
        grounded: boolean;
        answer: string;
        sources: never[];
        retrieval: {
            retrievedCount: number;
            acceptedCount: number;
            minimumScore: number;
        };
        generation: null;
        totalLatencyMs: number;
    } | {
        grounded: boolean;
        answer: string;
        sources: {
            id: number;
            score: number | null;
            uri: string | null;
            metadata: Record<string, unknown>;
        }[];
        retrieval: {
            retrievedCount: number;
            acceptedCount: number;
            minimumScore: number;
        };
        generation: {
            stopReason: import("@aws-sdk/client-bedrock-runtime").StopReason | undefined;
            usage: import("@aws-sdk/client-bedrock-runtime").TokenUsage | undefined;
            bedrockLatencyMs: number | undefined;
            totalLatencyMs: number;
        };
        totalLatencyMs: number;
    }>;
}
