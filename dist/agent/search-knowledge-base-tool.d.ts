declare const allowedTopics: readonly ["pesel", "residence_registration", "school_enrollment", "healthcare"];
type KnowledgeTopic = (typeof allowedTopics)[number];
export interface SearchKnowledgeBaseToolInput {
    query: string;
    topic?: KnowledgeTopic;
    numberOfResults: number;
}
export declare function parseSearchKnowledgeBaseInput(input: unknown): SearchKnowledgeBaseToolInput;
export {};
