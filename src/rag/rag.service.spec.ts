import {
  BedrockAgentRuntimeClient,
  RetrieveCommand,
} from '@aws-sdk/client-bedrock-agent-runtime';
import { ConfigService } from '@nestjs/config';
import { RagService } from './rag.service';

describe('RagService', () => {
  const send = jest.fn();
  const client = { send } as unknown as BedrockAgentRuntimeClient;
  const config = {
    getOrThrow: () => 'kb-test',
  } as unknown as ConfigService;

  beforeEach(() => send.mockReset());

  it('sends a vector search with a timeout and maps the results', async () => {
    send.mockResolvedValue({
      retrievalResults: [
        {
          content: { text: 'PESEL is issued by the municipality.' },
          score: 0.8,
          location: { s3Location: { uri: 's3://kb/pesel.md' } },
          metadata: { topic: 'pesel' },
        },
        { content: {} },
      ],
    });

    const chunks = await new RagService(client, config).retrieve({
      query: 'How do I get a PESEL?',
      numberOfResults: 3,
    });

    const [command, options] = send.mock.calls[0] as [
      RetrieveCommand,
      { abortSignal: AbortSignal },
    ];
    expect(command).toBeInstanceOf(RetrieveCommand);
    expect(command.input).toEqual({
      knowledgeBaseId: 'kb-test',
      retrievalQuery: { text: 'How do I get a PESEL?' },
      retrievalConfiguration: {
        vectorSearchConfiguration: { numberOfResults: 3 },
      },
    });
    expect(options.abortSignal).toBeInstanceOf(AbortSignal);

    expect(chunks).toEqual([
      {
        text: 'PESEL is issued by the municipality.',
        score: 0.8,
        sourceUri: 's3://kb/pesel.md',
        metadata: { topic: 'pesel' },
      },
      { text: '', score: null, sourceUri: null, metadata: {} },
    ]);
  });

  it('filters by topic metadata when a topic is given', async () => {
    send.mockResolvedValue({});

    await new RagService(client, config).retrieve({
      query: 'q?',
      numberOfResults: 2,
      topic: 'healthcare',
    });

    const [command] = send.mock.calls[0] as [RetrieveCommand];
    expect(
      command.input.retrievalConfiguration?.vectorSearchConfiguration,
    ).toEqual({
      numberOfResults: 2,
      filter: { equals: { key: 'topic', value: 'healthcare' } },
    });
  });
});
