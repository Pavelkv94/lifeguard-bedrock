"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseSearchKnowledgeBaseInput = parseSearchKnowledgeBaseInput;
const allowedTopics = [
    'pesel',
    'residence_registration',
    'school_enrollment',
    'healthcare',
];
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function parseSearchKnowledgeBaseInput(input) {
    if (!isRecord(input)) {
        throw new Error('Tool input must be an object');
    }
    if (typeof input.query !== 'string' ||
        input.query.trim().length < 3 ||
        input.query.length > 500) {
        throw new Error('query must be a string between 3 and 500 characters');
    }
    const numberOfResults = input.numberOfResults ?? 3;
    if (typeof numberOfResults !== 'number' ||
        !Number.isInteger(numberOfResults) ||
        numberOfResults < 1 ||
        numberOfResults > 5) {
        throw new Error('numberOfResults must be an integer between 1 and 5');
    }
    if (input.topic !== undefined &&
        (typeof input.topic !== 'string' ||
            !allowedTopics.includes(input.topic))) {
        throw new Error('Unsupported topic');
    }
    return {
        query: input.query.trim(),
        numberOfResults,
        ...(input.topic !== undefined
            ? { topic: input.topic }
            : {}),
    };
}
//# sourceMappingURL=search-knowledge-base-tool.js.map