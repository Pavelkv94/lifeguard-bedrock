import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/configure-app';
import { BedrockService } from './../src/bedrock/bedrock.service';
import { RagService } from './../src/rag/rag.service';

describe('HTTP API (e2e, Bedrock mocked)', () => {
  let app: INestApplication<App>;
  const retrieve = jest.fn();
  const converse = jest.fn();

  beforeAll(() => {
    // read by the module factories and services at startup
    process.env.AWS_REGION ??= 'eu-central-1';
    process.env.BEDROCK_KNOWLEDGE_BASE_ID ??= 'kb-test';
    process.env.BEDROCK_CHAT_MODEL_ID ??= 'model-test';
    process.env.BEDROCK_EMBEDDING_MODEL_ID ??= 'embedding-test';
  });

  beforeEach(async () => {
    retrieve.mockReset();
    converse.mockReset();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(RagService)
      .useValue({ retrieve })
      .overrideProvider(BedrockService)
      .useValue({ converse })
      .compile();

    app = configureApp(moduleFixture.createNestApplication());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /chat answers and sets an x-request-id header', async () => {
    retrieve.mockResolvedValue([
      {
        text: 'Apply at the municipal office.',
        score: 0.9,
        sourceUri: 's3://kb/pesel.md',
        metadata: {},
      },
    ]);
    converse.mockResolvedValue({
      text: 'At the municipal office [SOURCE 1].',
      stopReason: 'end_turn',
      usage: {},
      bedrockLatencyMs: 1,
      totalLatencyMs: 1,
    });

    const response = await request(app.getHttpServer())
      .post('/chat')
      .send({ question: 'Where do I get a PESEL?' })
      .expect(200);

    expect(response.headers['x-request-id']).toEqual(expect.any(String));
    expect(response.body).toMatchObject({
      grounded: true,
      answer: 'At the municipal office [SOURCE 1].',
    });
    // numberOfResults defaults to 3 through the DTO
    expect(retrieve).toHaveBeenCalledWith({
      query: 'Where do I get a PESEL?',
      numberOfResults: 3,
    });
  });

  it('keeps a valid incoming x-request-id', async () => {
    retrieve.mockResolvedValue([]);

    const response = await request(app.getHttpServer())
      .post('/chat')
      .set('x-request-id', 'client-req-1')
      .send({ question: 'Where do I get a PESEL?' });

    expect(response.headers['x-request-id']).toBe('client-req-1');
  });

  it.each([
    ['a too short question', { question: 'hi' }],
    [
      'an unknown topic',
      { question: 'Where do I get a PESEL?', topic: 'taxes' },
    ],
    [
      'too many results',
      { question: 'Where do I get a PESEL?', numberOfResults: 6 },
    ],
    [
      'an unexpected field',
      { question: 'Where do I get a PESEL?', admin: true },
    ],
    ['a question over 1000 characters', { question: 'x'.repeat(1001) }],
  ])('POST /chat rejects %s with 400', async (_name, body) => {
    await request(app.getHttpServer()).post('/chat').send(body).expect(400);
    expect(retrieve).not.toHaveBeenCalled();
  });

  it('POST /agent/chat validates the question length', async () => {
    await request(app.getHttpServer())
      .post('/agent/chat')
      .send({ question: 'x'.repeat(1001) })
      .expect(400);
  });

  it('POST /rag/retrieve returns 200 and validates the query length', async () => {
    retrieve.mockResolvedValue([]);

    await request(app.getHttpServer())
      .post('/rag/retrieve')
      .send({ query: 'PESEL office' })
      .expect(200);
    await request(app.getHttpServer())
      .post('/rag/retrieve')
      .send({ query: 'x'.repeat(1001) })
      .expect(400);
  });
});
