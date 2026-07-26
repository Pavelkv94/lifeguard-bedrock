import { BedrockService } from './bedrock.service';
export declare class BedrockController {
    private readonly bedrockService;
    constructor(bedrockService: BedrockService);
    smokeTest(): Promise<import("./bedrock.service").ConverseTextResult>;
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
