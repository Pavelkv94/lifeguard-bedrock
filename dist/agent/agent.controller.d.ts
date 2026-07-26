import { AgentService } from './agent.service';
import { AgentChatRequestDto } from './dto/agent-chat-request.dto';
export declare class AgentController {
    private readonly agentService;
    constructor(agentService: AgentService);
    chat(input: AgentChatRequestDto): Promise<{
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
}
