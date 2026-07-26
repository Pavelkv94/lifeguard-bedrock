import { readFile } from 'node:fs/promises';

const baseUrl = process.env.LIFEGUIDE_BASE_URL ?? 'http://localhost:3000';
const casesUrl = new URL('./cases.json', import.meta.url);
const cases = JSON.parse(await readFile(casesUrl, 'utf8'));

const includesIgnoreCase = (text, expected) =>
  text.toLocaleLowerCase().includes(expected.toLocaleLowerCase());

const results = [];

for (const evaluationCase of cases) {
  const startedAt = Date.now();

  try {
    const response = await fetch(`${baseUrl}/agent/chat`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-request-id': `eval-${evaluationCase.id}`,
      },
      body: JSON.stringify({ question: evaluationCase.question }),
    });

    const body = await response.json();
    const answer = typeof body.answer === 'string' ? body.answer : '';
    const sourceTopics = Array.isArray(body.sources)
      ? body.sources
          .map((source) => source?.metadata?.topic)
          .filter((topic) => typeof topic === 'string')
      : [];

    const checks = {
      httpStatus: response.ok,
      toolCalled: body.toolCalled === evaluationCase.expectedToolCalled,
      topic:
        evaluationCase.expectedTopic === null ||
        sourceTopics.includes(evaluationCase.expectedTopic),
      mustContain: evaluationCase.mustContain.every((text) =>
        includesIgnoreCase(answer, text),
      ),
      mustNotContain: evaluationCase.mustNotContain.every(
        (text) => !includesIgnoreCase(answer, text),
      ),
      iterations:
        typeof body.iterations === 'number' &&
        body.iterations <= evaluationCase.maxIterations,
      completed: body.stopReason === 'end_turn',
    };

    const passed = Object.values(checks).every(Boolean);

    results.push({
      id: evaluationCase.id,
      passed,
      checks,
      stopReason: body.stopReason,
      iterations: body.iterations,
      toolCallCount: body.toolCallCount,
      totalTokens: body.tokenUsage?.totalTokens,
      durationMs: Date.now() - startedAt,
    });
  } catch (error) {
    results.push({
      id: evaluationCase.id,
      passed: false,
      error:
        error instanceof Error ? error.message : 'Unknown evaluation error',
      durationMs: Date.now() - startedAt,
    });
  }
}

const passed = results.filter((result) => result.passed).length;

console.table(results);
console.log(
  JSON.stringify(
    {
      passed,
      failed: results.length - passed,
      total: results.length,
      passRate: results.length === 0 ? 0 : passed / results.length,
    },
    null,
    2,
  ),
);

process.exitCode = passed === results.length ? 0 : 1;
