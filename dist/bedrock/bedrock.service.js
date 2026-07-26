"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BedrockService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const client_bedrock_runtime_1 = require("@aws-sdk/client-bedrock-runtime");
let BedrockService = class BedrockService {
    client;
    requestTimeoutMs = 30_000;
    modelId;
    embeddingModelId;
    constructor(client, configService) {
        this.client = client;
        this.modelId = configService.getOrThrow('BEDROCK_CHAT_MODEL_ID');
        this.embeddingModelId = configService.getOrThrow('BEDROCK_EMBEDDING_MODEL_ID');
    }
    smokeTest() {
        return this.converse({
            systemPrompt: 'Follow the user instruction exactly.',
            userPrompt: 'Reply with exactly: LifeGuide NestJS connection works',
            maxTokens: 30,
            temperature: 0,
        });
    }
    async createEmbedding(text) {
        const command = new client_bedrock_runtime_1.InvokeModelCommand({
            modelId: this.embeddingModelId,
            contentType: 'application/json',
            accept: 'application/json',
            body: JSON.stringify({
                inputText: text,
                dimensions: 512,
                normalize: true,
                embeddingTypes: ['float'],
            }),
        });
        const response = await this.client.send(command, {
            abortSignal: AbortSignal.timeout(this.requestTimeoutMs),
        });
        const responseBody = new TextDecoder().decode(response.body);
        const parsed = JSON.parse(responseBody);
        if (!Array.isArray(parsed.embedding)) {
            throw new Error('Titan returned an invalid embedding response');
        }
        return parsed.embedding;
    }
    async converse(input) {
        const command = new client_bedrock_runtime_1.ConverseCommand({
            modelId: this.modelId,
            system: [
                {
                    text: input.systemPrompt,
                },
            ],
            messages: [
                {
                    role: 'user',
                    content: [
                        {
                            text: input.userPrompt,
                        },
                    ],
                },
            ],
            inferenceConfig: {
                maxTokens: input.maxTokens ?? 500,
                temperature: input.temperature ?? 0,
            },
        });
        const startedAt = Date.now();
        const response = await this.client.send(command, {
            abortSignal: AbortSignal.timeout(this.requestTimeoutMs),
        });
        const totalLatencyMs = Date.now() - startedAt;
        const text = response.output?.message?.content
            ?.map((block) => block.text)
            .filter((part) => typeof part === 'string')
            .join('') ?? '';
        return {
            text,
            stopReason: response.stopReason,
            usage: response.usage,
            bedrockLatencyMs: response.metrics?.latencyMs,
            totalLatencyMs,
        };
    }
    async converseForAgent(input) {
        const command = new client_bedrock_runtime_1.ConverseCommand({
            modelId: this.modelId,
            system: [
                {
                    text: input.systemPrompt,
                },
            ],
            messages: input.messages,
            toolConfig: input.toolConfig,
            inferenceConfig: {
                maxTokens: input.maxTokens ?? 600,
                temperature: input.temperature ?? 0,
            },
        });
        const startedAt = Date.now();
        const response = await this.client.send(command, {
            abortSignal: AbortSignal.timeout(this.requestTimeoutMs),
        });
        return {
            response,
            totalLatencyMs: Date.now() - startedAt,
        };
    }
};
exports.BedrockService = BedrockService;
exports.BedrockService = BedrockService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [client_bedrock_runtime_1.BedrockRuntimeClient,
        config_1.ConfigService])
], BedrockService);
//# sourceMappingURL=bedrock.service.js.map