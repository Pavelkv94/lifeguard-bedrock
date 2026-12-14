import type { RetrievedChunk } from './rag.service';
import {
  DEFAULT_MINIMUM_RELEVANCE_SCORE,
  selectRelevantChunks,
} from './retrieval-policy';

const chunk = (text: string, score: number | null): RetrievedChunk => ({
  text,
  score,
  sourceUri: null,
  metadata: {},
});

describe('selectRelevantChunks', () => {
  it('keeps non-empty chunks at or above the minimum score', () => {
    const chunks = [
      chunk('high', 0.9),
      chunk('boundary', DEFAULT_MINIMUM_RELEVANCE_SCORE),
      chunk('low', 0.29),
      chunk('   ', 0.95),
      chunk('unscored', null),
    ];

    const selection = selectRelevantChunks(chunks);

    expect(selection.chunks.map((c) => c.text)).toEqual(['high', 'boundary']);
    expect(selection).toMatchObject({
      retrievedCount: 5,
      acceptedCount: 2,
      minimumScore: 0.3,
    });
  });

  it('accepts a custom threshold', () => {
    expect(selectRelevantChunks([chunk('a', 0.5)], 0.6).acceptedCount).toBe(0);
  });

  it('rejects a non-finite threshold', () => {
    expect(() => selectRelevantChunks([], Number.NaN)).toThrow(
      'Minimum relevance score must be a finite number',
    );
  });
});
