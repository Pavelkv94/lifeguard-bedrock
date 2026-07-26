"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BedrockModule = void 0;
const common_1 = require("@nestjs/common");
const bedrock_service_1 = require("./bedrock.service");
const bedrock_controller_1 = require("./bedrock.controller");
const client_bedrock_runtime_1 = require("@aws-sdk/client-bedrock-runtime");
const config_1 = require("@nestjs/config");
let BedrockModule = class BedrockModule {
};
exports.BedrockModule = BedrockModule;
exports.BedrockModule = BedrockModule = __decorate([
    (0, common_1.Module)({
        controllers: [bedrock_controller_1.BedrockController],
        providers: [
            {
                provide: client_bedrock_runtime_1.BedrockRuntimeClient,
                inject: [config_1.ConfigService],
                useFactory: (configService) => {
                    const region = configService.getOrThrow('AWS_REGION');
                    return new client_bedrock_runtime_1.BedrockRuntimeClient({
                        region,
                        maxAttempts: 3,
                    });
                },
            },
            bedrock_service_1.BedrockService,
        ],
        exports: [bedrock_service_1.BedrockService],
    })
], BedrockModule);
//# sourceMappingURL=bedrock.module.js.map