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
exports.BedrockController = void 0;
const common_1 = require("@nestjs/common");
const bedrock_service_1 = require("./bedrock.service");
const cosine_similarity_1 = require("./cosine-similarity");
let BedrockController = class BedrockController {
    bedrockService;
    constructor(bedrockService) {
        this.bedrockService = bedrockService;
    }
    smokeTest() {
        return this.bedrockService.smokeTest();
    }
    async embeddingSmokeTest() {
        const embedding = await this.bedrockService.createEmbedding('A foreigner can apply for a PESEL number at a municipal office.');
        const magnitude = Math.sqrt(embedding.reduce((sum, value) => sum + value * value, 0));
        return {
            dimensions: embedding.length,
            magnitude,
            preview: embedding.slice(0, 5),
        };
    }
    async embeddingSimilarityTest() {
        const texts = {
            pesel: 'A foreign resident can apply for a PESEL number at a municipal office.',
            identity: 'The municipality issues identification numbers to foreigners living in Poland.',
            pasta: 'Boil the pasta in salted water and serve it with tomato sauce.',
        };
        const [peselEmbedding, identityEmbedding, pastaEmbedding] = await Promise.all([
            this.bedrockService.createEmbedding(texts.pesel),
            this.bedrockService.createEmbedding(texts.identity),
            this.bedrockService.createEmbedding(texts.pasta),
        ]);
        return {
            texts,
            similarities: {
                peselToIdentity: (0, cosine_similarity_1.cosineSimilarity)(peselEmbedding, identityEmbedding),
                peselToPasta: (0, cosine_similarity_1.cosineSimilarity)(peselEmbedding, pastaEmbedding),
                identityToPasta: (0, cosine_similarity_1.cosineSimilarity)(identityEmbedding, pastaEmbedding),
            },
        };
    }
};
exports.BedrockController = BedrockController;
__decorate([
    (0, common_1.Get)('smoke'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], BedrockController.prototype, "smokeTest", null);
__decorate([
    (0, common_1.Get)('embedding-smoke'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], BedrockController.prototype, "embeddingSmokeTest", null);
__decorate([
    (0, common_1.Get)('embedding-similarity'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], BedrockController.prototype, "embeddingSimilarityTest", null);
exports.BedrockController = BedrockController = __decorate([
    (0, common_1.Controller)('bedrock'),
    __metadata("design:paramtypes", [bedrock_service_1.BedrockService])
], BedrockController);
//# sourceMappingURL=bedrock.controller.js.map