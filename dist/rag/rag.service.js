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
exports.RagService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const client_bedrock_agent_runtime_1 = require("@aws-sdk/client-bedrock-agent-runtime");
let RagService = class RagService {
    client;
    requestTimeoutMs = 10_000;
    knowledgeBaseId;
    constructor(client, configService) {
        this.client = client;
        this.knowledgeBaseId = configService.getOrThrow('BEDROCK_KNOWLEDGE_BASE_ID');
    }
    async retrieve(input) {
        const filter = input.topic
            ? {
                equals: {
                    key: 'topic',
                    value: input.topic,
                },
            }
            : undefined;
        const command = new client_bedrock_agent_runtime_1.RetrieveCommand({
            knowledgeBaseId: this.knowledgeBaseId,
            retrievalQuery: {
                text: input.query,
            },
            retrievalConfiguration: {
                vectorSearchConfiguration: {
                    numberOfResults: input.numberOfResults,
                    ...(filter ? { filter } : {}),
                },
            },
        });
        const response = await this.client.send(command, {
            abortSignal: AbortSignal.timeout(this.requestTimeoutMs),
        });
        return (response.retrievalResults ?? []).map((result) => ({
            text: result.content?.text ?? '',
            score: result.score ?? null,
            sourceUri: result.location?.s3Location?.uri ?? null,
            metadata: result.metadata ?? {},
        }));
    }
};
exports.RagService = RagService;
exports.RagService = RagService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [client_bedrock_agent_runtime_1.BedrockAgentRuntimeClient,
        config_1.ConfigService])
], RagService);
//# sourceMappingURL=rag.service.js.map