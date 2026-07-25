"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cosineSimilarity = cosineSimilarity;
function cosineSimilarity(a, b) {
    if (a.length === 0 || b.length === 0) {
        throw new Error('Vectors must not be empty');
    }
    if (a.length !== b.length) {
        throw new Error('Vectors must have the same dimensions');
    }
    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;
    for (let index = 0; index < a.length; index += 1) {
        const valueA = a[index];
        const valueB = b[index];
        if (valueA === undefined || valueB === undefined) {
            throw new Error('Vector contains a missing value');
        }
        dotProduct += valueA * valueB;
        magnitudeA += valueA * valueA;
        magnitudeB += valueB * valueB;
    }
    const denominator = Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);
    if (denominator === 0) {
        throw new Error('Cannot compare a zero vector');
    }
    return dotProduct / denominator;
}
//# sourceMappingURL=cosine-similarity.js.map