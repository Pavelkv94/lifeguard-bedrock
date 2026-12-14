# LifeGuide (lifeguard-bedrock)

A NestJS backend for an AI assistant that helps people who moved to Poland with administrative questions: PESEL, residence registration, school enrolment and NFZ healthcare. Answers are grounded in official sources through Amazon Bedrock. It is a hands-on learning prototype, not a production service. The progress log is in [LEARNING_LOG.md](LEARNING_LOG.md).

## How it works

```
POST /chat         question → Knowledge Base Retrieve → relevance filter → Claude (Converse) → answer + sources
POST /agent/chat   Claude decides when to call the search_knowledge_base tool (up to 3 iterations)
POST /rag/retrieve raw retrieval results, for debugging
GET  /bedrock/*    smoke checks for Converse and Titan embeddings
```

- **Retrieval**: a Bedrock Knowledge Base (vector search) with an optional `topic` metadata filter. Chunks below a relevance score of 0.3 are dropped. If nothing relevant remains, `/chat` answers "not enough reliable information" **without calling the model**.
- **Generation**: Claude via the Converse API at temperature 0. The system prompt treats retrieved text as untrusted data and asks the model to cite `[SOURCE n]`.
- **Observability**: every response carries an `x-request-id` header. Valid incoming ids are kept. Each request is logged as structured JSON. [`cloudwatch-dashboard.json`](cloudwatch-dashboard.json) charts Bedrock invocations, latency and tokens.
- **Knowledge corpus**: [`knowledge/`](knowledge/) holds the normalised source documents uploaded to the Knowledge Base.

## Configuration

Set these in the environment or in `.env`:

| Variable | Purpose |
|---|---|
| `AWS_REGION` | Region of the Bedrock resources, e.g. `eu-central-1` |
| `BEDROCK_KNOWLEDGE_BASE_ID` | Knowledge Base used for retrieval |
| `BEDROCK_CHAT_MODEL_ID` | Converse model or inference profile, e.g. `eu.anthropic.claude-haiku-4-5-20251001-v1:0` |
| `BEDROCK_EMBEDDING_MODEL_ID` | Titan embeddings model for `/bedrock/embedding-*` |
| `PORT` | HTTP port, default `3000` |

AWS credentials come from the default SDK chain, for example an IAM Identity Center profile.

## Run

```bash
npm ci
npm run start:dev
```

```bash
curl -s localhost:3000/chat \
  -H 'content-type: application/json' \
  -d '{"question":"How can a foreigner get a PESEL number?","topic":"pesel"}'
```

### Request rules

| Endpoint | Body |
|---|---|
| `POST /chat` | `question` (3–1000 chars), optional `numberOfResults` (1–5, default 3), optional `topic` (`pesel`, `residence_registration`, `school_enrollment`, `healthcare`) |
| `POST /agent/chat` | `question` (3–1000 chars) |
| `POST /rag/retrieve` | `query` (3–1000 chars), optional `numberOfResults` (1–10), optional `topic` |

Unknown fields are rejected with 400.

## Tests and evaluation

```bash
npm run lint:check
npm test            # unit tests
npm run test:e2e    # HTTP tests, Bedrock mocked
npm run eval:agent  # runs evaluation/cases.json against a running server (real Bedrock)
```

CI runs lint, build, unit and e2e tests on every pull request. The evaluation needs AWS access, so it is not part of CI.
