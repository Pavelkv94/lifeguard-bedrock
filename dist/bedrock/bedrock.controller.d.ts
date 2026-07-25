import { BedrockService } from './bedrock.service';
export declare class BedrockController {
    private readonly bedrockService;
    constructor(bedrockService: BedrockService);
    smokeTest(): Promise<{
        text: string;
        stopReason: import("@aws-sdk/client-bedrock-runtime").StopReason | undefined;
        usage: import("@aws-sdk/client-bedrock-runtime").TokenUsage | undefined;
        bedrockLatencyMs: number | undefined;
        totalLatencyMs: number;
    }>;
    embeddingSmokeTest(): Promise<{
        dimensions: number;
        magnitude: number;
        preview: number[];
    }>;
    embeddingSimilarityTest(): Promise<{
        texts: {
            pesel: string;
            identity: string;
            pasta: string;
        };
        similarities: {
            peselToIdentity: number;
            peselToPasta: number;
            identityToPasta: number;
        };
    }>;
}
