import { RetrieveKnowledgeDto } from './dto/retrieve-knowledge.dto';
import { RagService } from './rag.service';
export declare class RagController {
    private readonly ragService;
    constructor(ragService: RagService);
    retrieve(dto: RetrieveKnowledgeDto): Promise<import("./rag.service").RetrievedChunk[]>;
}
