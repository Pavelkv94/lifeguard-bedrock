import { cosineSimilarity } from './cosine-similarity';

describe('cosineSimilarity', () => {
  it('is 1 for vectors pointing the same way, regardless of length', () => {
    expect(cosineSimilarity([1, 2, 3], [2, 4, 6])).toBeCloseTo(1);
  });

  it('is 0 for orthogonal and -1 for opposite vectors', () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
    expect(cosineSimilarity([1, 2], [-1, -2])).toBeCloseTo(-1);
  });

  it.each([
    [[], [1], 'Vectors must not be empty'],
    [[1, 2], [1], 'Vectors must have the same dimensions'],
    [[0, 0], [1, 1], 'Cannot compare a zero vector'],
  ])('throws for %j and %j', (a, b, message) => {
    expect(() => cosineSimilarity(a, b)).toThrow(message);
  });
});
