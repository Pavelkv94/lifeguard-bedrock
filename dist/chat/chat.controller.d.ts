import { ChatRequestDto } from './dto/chat-request.dto';
import { ChatService } from './chat.service';
export declare class ChatController {
    private readonly chatService;
    constructor(chatService: ChatService);
    answer(dto: ChatRequestDto): Promise<{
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
