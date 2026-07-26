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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RagController = void 0;
const common_1 = require("@nestjs/common");
const retrieve_knowledge_dto_1 = require("./dto/retrieve-knowledge.dto");
const rag_service_1 = require("./rag.service");
let RagController = class RagController {
    ragService;
    constructor(ragService) {
        this.ragService = ragService;
    }
    retrieve(dto) {
        return this.ragService.retrieve(dto);
    }
};
exports.RagController = RagController;
__decorate([
    (0, common_1.Post)('retrieve'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [retrieve_knowledge_dto_1.RetrieveKnowledgeDto]),
    __metadata("design:returntype", void 0)
], RagController.prototype, "retrieve", null);
exports.RagController = RagController = __decorate([
    (0, common_1.Controller)('rag'),
    __metadata("design:paramtypes", [rag_service_1.RagService])
], RagController);
//# sourceMappingURL=rag.controller.js.map