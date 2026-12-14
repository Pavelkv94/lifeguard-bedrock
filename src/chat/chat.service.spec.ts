import type { BedrockService } from '../bedrock/bedrock.service';
import type { RagService, RetrievedChunk } from '../rag/rag.service';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  const retrieve = jest.fn<Promise<RetrievedChunk[]>, unknown[]>();
  const converse = jest.fn();
  const service = new ChatService(
    { retrieve } as unknown as RagService,
    { converse } as unknown as BedrockService,
  );

  beforeEach(() => {
    retrieve.mockReset();
    converse.mockReset();
  });

  it('does not call the model when no chunk is relevant enough', async () => {
    retrieve.mockResolvedValue([
      { text: 'weak', score: 0.1, sourceUri: null, metadata: {} },
    ]);

    const result = await service.answer({ question: 'q?', numberOfResults: 3 });

    expect(converse).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      grounded: false,
      sources: [],
      generation: null,
      retrieval: { retrievedCount: 1, acceptedCount: 0, minimumScore: 0.3 },
    });
  });

  it('answers from the accepted chunks and returns them as sources', async () => {
    retrieve.mockResolvedValue([
      {
        text: 'Apply at the municipal office.',
        score: 0.8,
        sourceUri: 's3://kb/pesel.md',
        metadata: { topic: 'pesel' },
      },
      {
        text: 'irrelevant',
        score: 0.2,
        sourceUri: 's3://kb/x.md',
        metadata: {},
      },
    ]);
    converse.mockResolvedValue({
      text: 'Go to the municipal office [SOURCE 1].',
      stopReason: 'end_turn',
      usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
      bedrockLatencyMs: 100,
      totalLatencyMs: 120,
    });

    const result = await service.answer({
      question: 'Where do I get a PESEL?',
      numberOfResults: 2,
      topic: 'pesel',
    });

    expect(retrieve).toHaveBeenCalledWith({
      query: 'Where do I get a PESEL?',
      numberOfResults: 2,
      topic: 'pesel',
    });

    const [{ userPrompt, temperature, maxTokens }] = converse.mock.calls[0] as [
      { userPrompt: string; temperature: number; maxTokens: number },
    ];
    expect(userPrompt).toContain('<SOURCE id="1">');
    expect(userPrompt).toContain('Location: s3://kb/pesel.md');
    expect(userPrompt).not.toContain('irrelevant');
    expect(userPrompt).toContain('Where do I get a PESEL?');
    expect({ temperature, maxTokens }).toEqual({
      temperature: 0,
      maxTokens: 600,
    });

    expect(result).toMatchObject({
      grounded: true,
      answer: 'Go to the municipal office [SOURCE 1].',
      sources: [
        {
          id: 1,
          score: 0.8,
          uri: 's3://kb/pesel.md',
          metadata: { topic: 'pesel' },
        },
      ],
      retrieval: { retrievedCount: 2, acceptedCount: 1 },
      generation: { stopReason: 'end_turn' },
    });
  });
});
