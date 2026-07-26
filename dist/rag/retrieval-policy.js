"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_MINIMUM_RELEVANCE_SCORE = void 0;
exports.selectRelevantChunks = selectRelevantChunks;
exports.DEFAULT_MINIMUM_RELEVANCE_SCORE = 0.3;
function selectRelevantChunks(chunks, minimumScore = exports.DEFAULT_MINIMUM_RELEVANCE_SCORE) {
    if (!Number.isFinite(minimumScore)) {
        throw new Error('Minimum relevance score must be a finite number');
    }
    const acceptedChunks = chunks.filter((chunk) => chunk.text.trim().length > 0 &&
        chunk.score !== null &&
        chunk.score >= minimumScore);
    return {
        chunks: acceptedChunks,
        retrievedCount: chunks.length,
        acceptedCount: acceptedChunks.length,
        minimumScore,
    };
}
//# sourceMappingURL=retrieval-policy.js.map