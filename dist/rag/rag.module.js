"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RagModule = void 0;
const common_1 = require("@nestjs/common");
const rag_service_1 = require("./rag.service");
const rag_controller_1 = require("./rag.controller");
const client_bedrock_agent_runtime_1 = require("@aws-sdk/client-bedrock-agent-runtime");
const config_1 = require("@nestjs/config");
let RagModule = class RagModule {
};
exports.RagModule = RagModule;
exports.RagModule = RagModule = __decorate([
    (0, common_1.Module)({
        controllers: [rag_controller_1.RagController],
        providers: [
            {
                provide: client_bedrock_agent_runtime_1.BedrockAgentRuntimeClient,
                inject: [config_1.ConfigService],
                useFactory: (configService) => {
                    const region = configService.getOrThrow('AWS_REGION');
                    return new client_bedrock_agent_runtime_1.BedrockAgentRuntimeClient({
                        region,
                        maxAttempts: 3,
                    });
                },
            },
            rag_service_1.RagService,
        ],
        exports: [rag_service_1.RagService],
    })
], RagModule);
//# sourceMappingURL=rag.module.js.map