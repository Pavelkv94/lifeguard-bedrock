import type { RetrievedChunk } from './rag.service';

export const DEFAULT_MINIMUM_RELEVANCE_SCORE = 0.3;

export interface RelevantChunkSelection {
  chunks: RetrievedChunk[];
  retrievedCount: number;
  acceptedCount: number;
  minimumScore: number;
}

export function selectRelevantChunks(
  chunks: RetrievedChunk[],
  minimumScore = DEFAULT_MINIMUM_RELEVANCE_SCORE,
): RelevantChunkSelection {
  if (!Number.isFinite(minimumScore)) {
    throw new Error('Minimum relevance score must be a finite number');
  }

  const acceptedChunks = chunks.filter(
    (chunk) =>
      chunk.text.trim().length > 0 &&
      chunk.score !== null &&
      chunk.score >= minimumScore,
  );

  return {
    chunks: acceptedChunks,
    retrievedCount: chunks.length,
    acceptedCount: acceptedChunks.length,
    minimumScore,
  };
}
