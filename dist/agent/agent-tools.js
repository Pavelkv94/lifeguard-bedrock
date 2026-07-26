"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.agentToolConfig = void 0;
exports.agentToolConfig = {
    tools: [
        {
            toolSpec: {
                name: 'search_knowledge_base',
                description: 'Search official LifeGuide documents about living in Poland. Use this tool when the user asks about PESEL, residence registration, school enrollment, or healthcare.',
                inputSchema: {
                    json: {
                        type: 'object',
                        properties: {
                            query: {
                                type: 'string',
                                description: 'A clear standalone search query based on the user question.',
                            },
                            topic: {
                                type: 'string',
                                enum: [
                                    'pesel',
                                    'residence_registration',
                                    'school_enrollment',
                                    'healthcare',
                                ],
                                description: 'Optional topic filter. Omit it when the topic is unclear.',
                            },
                            numberOfResults: {
                                type: 'integer',
                                minimum: 1,
                                maximum: 5,
                                description: 'Maximum number of chunks to retrieve.',
                            },
                        },
                        required: ['query'],
                        additionalProperties: false,
                    },
                },
            },
        },
    ],
};
//# sourceMappingURL=agent-tools.js.map