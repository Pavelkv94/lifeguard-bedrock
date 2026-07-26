import { AgentService } from './agent.service';
import { AgentChatRequestDto } from './dto/agent-chat-request.dto';
import type { RequestWithId } from '../observability/request-logging.interceptor';
export declare class AgentController {
    private readonly agentService;
    constructor(agentService: AgentService);
    chat(input: AgentChatRequestDto, request: RequestWithId): Promise<{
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
}
