import type { RetrievedChunk } from './rag.service';
export declare const DEFAULT_MINIMUM_RELEVANCE_SCORE = 0.3;
export interface RelevantChunkSelection {
    chunks: RetrievedChunk[];
    retrievedCount: number;
    acceptedCount: number;
    minimumScore: number;
}
export declare function selectRelevantChunks(chunks: RetrievedChunk[], minimumScore?: number): RelevantChunkSelection;
