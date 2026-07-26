const allowedTopics = [
    'pesel',
    'residence_registration',
    'school_enrollment',
    'healthcare',
  ] as const;
  
  type KnowledgeTopic = (typeof allowedTopics)[number];
  
  export interface SearchKnowledgeBaseToolInput {
    query: string;
    topic?: KnowledgeTopic;
    numberOfResults: number;
  }

  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  export function parseSearchKnowledgeBaseInput(
    input: unknown,
  ): SearchKnowledgeBaseToolInput {
    if (!isRecord(input)) {
      throw new Error('Tool input must be an object');
    }
  
    if (
      typeof input.query !== 'string' ||
      input.query.trim().length < 3 ||
      input.query.length > 500
    ) {
      throw new Error('query must be a string between 3 and 500 characters');
    }
  
    const numberOfResults = input.numberOfResults ?? 3;
  
    if (
      typeof numberOfResults !== 'number' ||
      !Number.isInteger(numberOfResults) ||
      numberOfResults < 1 ||
      numberOfResults > 5
    ) {
      throw new Error('numberOfResults must be an integer between 1 and 5');
    }
  
    if (
      input.topic !== undefined &&
      (typeof input.topic !== 'string' ||
        !allowedTopics.includes(input.topic as KnowledgeTopic))
    ) {
      throw new Error('Unsupported topic');
    }
  
    return {
      query: input.query.trim(),
      numberOfResults,
      ...(input.topic !== undefined
        ? { topic: input.topic as KnowledgeTopic }
        : {}),
    };
  }