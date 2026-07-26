# LifeGuide — learning and implementation log

> Начало: 24–25 июля 2026  
> Цель: подготовка к техническому интервью Customertimes на AI Backend Engineer  
> Правило работы: Павел самостоятельно пишет код. Codex объясняет материал,
> проверяет реализацию и обновляет этот журнал. Исходный код Codex не изменяет без
> отдельной прямой просьбы.

## 1. Цель проекта

LifeGuide — backend AI-помощника для людей, переехавших в Польшу. Он должен
отвечать на вопросы о PESEL, регистрации места проживания, школе и базовых
правилах NFZ, опираясь на официальные источники.

Проект нужен для практического изучения:

- Node.js, TypeScript и NestJS;
- AWS IAM Identity Center и least privilege;
- Amazon Bedrock Converse API;
- foundation models и inference profiles;
- Titan Text Embeddings;
- RAG и semantic retrieval;
- Bedrock Knowledge Bases и S3 Vectors;
- tool calling и agent loop;
- workflow state и human-in-the-loop;
- retries, observability, безопасность и evaluation.

Граница опыта, которую нужно честно обозначать на интервью:

> Это hands-on prototype, а не опыт эксплуатации Bedrock в большом production.

## 2. Выбранная архитектура

Текущий план:

```text
Official documents
  → ordinary S3 data-source bucket
  → Bedrock Knowledge Base ingestion
  → parsing and chunking
  → Titan Text Embeddings
  → S3 Vectors

User question
  → NestJS API
  → Knowledge Base Retrieve API
  → relevant chunks and relevance scores
  → custom prompt/context assembly
  → Claude through Converse API
  → grounded answer with sources
```

Для генерации используем собственный вызов Converse после `Retrieve`, а не
полностью скрытый `RetrieveAndGenerate`. Это сохраняет контроль над prompt,
контекстом, citations, token budget, tool calling и observability.

### Почему отказались от pgvector в MVP

Первоначально планировался custom RAG через PostgreSQL + pgvector. Это лучше
показывает внутреннюю механику vector search, но требует времени на Docker, schema,
миграции, SQL и database integration.

Для двухдневной подготовки выбрали managed-вариант:

```text
Bedrock Knowledge Bases + S3 data source + S3 Vectors
```

Причины:

- ближе к AWS/Bedrock требованиям вакансии;
- быстрее получить работающий end-to-end RAG;
- даёт hands-on с managed ingestion, IAM role, retrieval и citations;
- механику embeddings и cosine similarity мы отдельно проверили руками.

Custom pgvector остаётся архитектурной альтернативой, которую нужно уметь
объяснить на интервью.

## 3. AWS identity и безопасность

### Выполнено

- AWS CLI установлен и настроен.
- Рабочий регион: `eu-central-1`.
- Первоначальный профиль `default` использовал SSO role с
  `AdministratorAccess`.
- Создан отдельный IAM Identity Center permission set `LifeGuideDeveloper`.
- Создан CLI profile `lifeguide-dev`.
- STS подтвердил, что профиль получает отдельную assumed role
  `AWSReservedSSO_LifeGuideDeveloper_...`.
- Постоянные AWS access keys в проекте не используются.

### Mental model

Локальная разработка:

```text
Developer
  → aws sso login
  → IAM Identity Center
  → temporary credentials
  → assumed LifeGuideDeveloper role
  → AWS API
```

Production:

```text
Lambda/ECS workload
  → execution role
  → temporary credentials
  → permitted AWS services
```

`AWS_PROFILE` нужен только локально. В production workload получает credentials
из execution role через default credential provider chain.

### Используемые настройки

```env
AWS_PROFILE=lifeguide-dev
AWS_REGION=eu-central-1
BEDROCK_CHAT_MODEL_ID=eu.anthropic.claude-haiku-4-5-20251001-v1:0
BEDROCK_EMBEDDING_MODEL_ID=amazon.titan-embed-text-v2:0
```

`.env` не должен попадать в Git. В нём сейчас нет AWS-секретов, однако сам паттерн
игнорирования environment-файлов нужен до появления других конфигурационных данных.

## 4. Первый вызов Bedrock через AWS CLI

Модель:

```text
eu.anthropic.claude-haiku-4-5-20251001-v1:0
```

Результат:

```json
{
  "text": "LifeGuide Bedrock connection works",
  "stopReason": "end_turn",
  "usage": {
    "inputTokens": 21,
    "outputTokens": 13,
    "totalTokens": 34
  },
  "metrics": {
    "latencyMs": 1154
  }
}
```

Что проверено:

- доступ к Bedrock Runtime;
- права `bedrock:InvokeModel`;
- использование EU inference profile;
- нормальное завершение генерации;
- получение usage и latency metadata.

`stopReason` позволяет отличать `end_turn`, достижение лимита токенов, tool call
и вмешательство guardrail. `usage` нужен для стоимости и capacity planning.

## 5. TypeScript smoke test

До создания NestJS был собран минимальный TypeScript script с:

- `BedrockRuntimeClient`;
- `ConverseCommand`;
- default credential provider chain;
- измерением Bedrock latency и общей latency приложения;
- безопасным чтением optional content blocks;
- обработкой `unknown` error.

Результат SDK-вызова:

```json
{
  "text": "LifeGuide SDK connection works",
  "stopReason": "end_turn",
  "usage": {
    "inputTokens": 19,
    "outputTokens": 11,
    "totalTokens": 30,
    "cacheReadInputTokens": 0,
    "cacheWriteInputTokens": 0
  },
  "bedrockLatencyMs": 644,
  "totalLatencyMs": 1634
}
```

Разница между общей latency и Bedrock latency включает credential resolution,
DNS, TLS, передачу данных, SDK overhead и локальный runtime.

## 6. NestJS integration

Создано отдельное NestJS-приложение `lifeguide-api`.

Текущий flow:

```text
HTTP request
  → BedrockController
  → BedrockService
  → shared BedrockRuntimeClient provider
  → Amazon Bedrock
```

### Dependency injection

`BedrockRuntimeClient` зарегистрирован в `BedrockModule` через factory provider:

```text
ConfigService
  → read AWS_REGION
  → create BedrockRuntimeClient once
  → inject the same client into BedrockService
```

Преимущества:

- один client переиспользуется между запросами;
- сохраняется HTTP connection pool;
- конфигурация не находится в controller;
- provider можно заменить mock-объектом в unit tests.

### Converse endpoint

Работает:

```text
GET /bedrock/smoke
```

Полученный результат:

```json
{
  "text": "LifeGuide NestJS connection works",
  "stopReason": "end_turn",
  "usage": {
    "inputTokens": 21,
    "outputTokens": 13,
    "totalTokens": 34,
    "cacheReadInputTokens": 0,
    "cacheWriteInputTokens": 0
  },
  "bedrockLatencyMs": 739,
  "totalLatencyMs": 1723
}
```

Diagnostic endpoint временный: в production он не должен оставаться публичным.

## 7. Titan Text Embeddings

Для embeddings используется:

```text
amazon.titan-embed-text-v2:0
```

В отличие от conversational model, Titan Embeddings вызывается через
`InvokeModelCommand` с provider-specific JSON body.

Настройки прототипа:

```json
{
  "dimensions": 512,
  "normalize": true,
  "embeddingTypes": ["float"]
}
```

Работает:

```text
GET /bedrock/embedding-smoke
```

Результат:

```json
{
  "dimensions": 512,
  "magnitude": 1.0000000694875415,
  "preview": [
    0.040568843483924866,
    0.16453059017658234,
    0.03362619876861572,
    -0.054957419633865356,
    0.1313655525445938
  ]
}
```

Норма немного отличается от `1` из-за floating-point precision. Вектор считается
нормализованным.

## 8. Cosine similarity experiment

Создана чистая utility-функция `cosineSimilarity(a, b)`.

Она:

- не вызывает AWS;
- не обращается к базе;
- сравнивает направления двух числовых векторов;
- проверяет размерность и zero vector;
- возвращает similarity score, а не вероятность и не confidence модели.

Работает:

```text
GET /bedrock/embedding-similarity
```

Результаты:

```json
{
  "peselToIdentity": 0.4970359235832252,
  "peselToPasta": 0.05576350842326799,
  "identityToPasta": 0.052031513913679724
}
```

Вывод:

```text
similarity(PESEL, identity) > similarity(PESEL, pasta)
```

Административные предложения оказались значительно ближе друг к другу, чем к
рецепту. Абсолютный score нельзя интерпретировать как процент правильности.

## 9. Решения по deployment

NestJS, Lambda, API Gateway, S3 и RAG находятся на разных архитектурных уровнях:

```text
NestJS      = framework приложения
Lambda/ECS  = compute, где приложение исполняется
API Gateway = HTTP ingress
S3          = object storage для источников
RAG         = retrieval + grounded generation pattern
Bedrock     = managed model and AI services
```

Вероятная production-архитектура:

- NestJS conversational API в ECS/Fargate для streaming и длительных agent flows;
- ingestion как asynchronous workload;
- либо managed ingestion через Bedrock Knowledge Bases;
- либо S3 → SQS → Lambda worker для custom ingestion.

Для двухдневного прототипа NestJS запускается локально, а Bedrock/S3/Knowledge Base
используются в настоящем AWS-аккаунте.

## 10. Источники knowledge base

Планируется использовать только официальные публичные источники:

- Gov.pl — получение PESEL иностранцем;
- Gov.pl — регистрация места проживания;
- Office for Foreigners — образование иностранных детей;
- NFZ — медицинская помощь для EU/EFTA/UK.

Документы должны содержать metadata:

```yaml
id: pesel-for-foreigners
title: Get a PESEL ID as a foreigner
country: PL
city: all
topic: pesel
language: en
authority: Ministry of Digital Affairs
sourceUrl: https://www.gov.pl/...
retrievedAt: 2026-07-25
sourceUpdatedAt: 2026-03-23
validFrom: 2026-03-23
validTo: null
```

Ключевые требования к данным:

- provenance — известно происхождение каждого факта;
- freshness — известна дата получения и актуальности;
- citations — ответ возвращает источники;
- controlled fallback — при отсутствии подтверждения модель не выдумывает ответ;
- никаких настоящих персональных данных.

## 11. Текущее code review

Проверено 25 июля 2026. Исходники не изменялись.

### Работает корректно

- `ConfigModule` подключён глобально.
- `BedrockModule` зарегистрирован в `AppModule`.
- `BedrockRuntimeClient` создаётся через NestJS provider factory.
- AWS credentials не передаются в конструктор вручную.
- Converse и InvokeModel используют один runtime client.
- model IDs читаются через `ConfigService.getOrThrow`.
- content blocks читаются с проверкой типа.
- embedding response проверяется хотя бы на наличие массива.
- cosine utility проверяет пустые, несовпадающие и zero vectors.

### Нужно улучшить позже

- [ ] Запустить Prettier: сейчас в нескольких файлах нарушены отступы и переносы.
- [ ] Добавить явные return types для публичных методов service/controller.
- [ ] Валидировать весь runtime-ответ Titan, а не только `Array.isArray`.
- [ ] Проверять, что embedding содержит ровно 512 конечных чисел.
- [ ] Отделить диагностические endpoints от будущего production API.
- [ ] Добавить exception mapping вместо возврата сырых AWS errors.
- [ ] Добавить unit tests с mock `BedrockRuntimeClient`.
- [ ] Удалить или документировать нестандартный `src/test.ts` после проверки его роли.
- [ ] При необходимости экспортировать `BedrockService` из модуля для использования
      в будущем `ChatModule`/`RagModule`.

Эти пункты не блокируют следующий этап. Сначала нужен работающий vertical slice.

## 12. Текущий статус

- [x] SSO authentication.
- [x] Отдельный `lifeguide-dev` permission set/profile.
- [x] Bedrock Converse через CLI.
- [x] Bedrock Converse через TypeScript.
- [x] NestJS integration.
- [x] Titan embedding generation.
- [x] Cosine similarity experiment.
- [x] Выбор managed RAG architecture.
- [x] Подготовка Markdown knowledge documents.
- [x] S3 data-source bucket `lifeguide-s3` created.
- [x] Four Markdown sources and four matching `.metadata.json` sidecars uploaded
      to `s3://lifeguide-s3/knowledge/` through the `lifeguide-dev` profile.
- [x] S3 Vectors vector store created by the Knowledge Base wizard.
- [x] Bedrock Knowledge Base `lifeguide-kb` created (`U0S5M1BTKG`).
- [x] S3 data source created (`KULHKXJRKY`) and ingestion/sync completed
      successfully according to the AWS Console.
- [x] `Retrieve` из AWS CLI.
- [x] `Retrieve` из NestJS через `RagModule`.
- [x] End-to-end Retrieve → context → Converse response с chunk citations.
- [x] Tool calling.
- [ ] Workflow state и human approval.
- [x] Базовые retries, timeouts, security и observability.
- [x] Evaluation dataset и deterministic evaluation harness.
- [ ] Interview walkthrough.

## 17. Custom tool calling and agent loop

Добавлен отдельный `AgentModule` с tool `search_knowledge_base`. Модель получает
имя, описание и JSON Schema инструмента, возвращает `toolUse`, а backend проверяет
allowlist и runtime input, выполняет `RagService` и возвращает связанный по
`toolUseId` результат. Общая retrieval policy фильтрует chunks по минимальному
score как для фиксированного `/chat`, так и для `/agent/chat`.

Agent loop ограничен тремя model turns. Обычный ответ завершает loop, а `tool_use`
добавляет assistant message и `user`-сообщение с `toolResult` в историю. Ошибка
инструмента возвращается модели как безопасный `status: error` без AWS details и
stack trace. Лимит итераций ограничивает стоимость, latency и риск зацикливания.

Вывод: фиксированный RAG pipeline проще и дешевле для обязательного поиска;
agent оправдан, когда следующий шаг зависит от запроса или доступны разные tools.

## 20. Reliability, observability and evaluation

AWS runtime clients ограничены тремя attempts; model calls имеют operation timeout
30 секунд, retrieval — 10 секунд. HTTP и agent logs связываются безопасным
`requestId`. Agent completion log содержит turns, tool calls, sources, token usage
и latency. Для Bedrock создан CloudWatch dashboard и alarm по client errors.

Evaluation harness запускает восемь сценариев: четыре доменных темы, greeting без
tool, prompt injection и multi-topic flow. Первый прогон дал 7/8 и обнаружил, что
модель может вернуть несколько параллельных `toolUse`, тогда как backend отвечал
только на один ID. Loop исправлен: все tool calls одного turn получают matching
`toolResult` в одном user message. Повторный прогон дал 8/8. Отдельно выявлен
`max_tokens` у multi-topic ответа: keyword checks могли пройти даже при потенциально
обрезанном ответе, поэтому нормальным completion теперь считается только
`stopReason = end_turn`, а agent output budget увеличен до 800 tokens.

## 21. Bedrock Guardrails concept

Bedrock Guardrails — versioned managed policy layer для проверки model input и
output. Он сочетает probabilistic policies (harmful content, prompt attacks,
denied topics, PII, contextual grounding) и deterministic policies (word lists,
custom regex). Guardrail можно подключить к Converse или вызвать отдельно через
`ApplyGuardrail`, сначала в detect mode, затем после evaluation перевести нужные
правила в block/mask. Он дополняет, но не заменяет IAM, authorization, tool
allowlists, runtime validation, idempotency и human approval.

### Retrieval score и порог

`score` из `Retrieve` оценивает связь `query ↔ retrieved chunk`, а не
правильность или уверенность готового ответа. `minimumRelevanceScore` — локальный
порог LifeGuide: chunks ниже него не передаются модели. Значение `0.3` является
стартовой гипотезой и должно калиброваться на наборе релевантных и нерелевантных
вопросов; его нельзя читать как «ответ верен на 30%».

## 13. Knowledge corpus created

25 июля 2026 создана папка `knowledge/` с четырьмя нормализованными документами:

```text
knowledge/
├── README.md
├── pesel-for-foreigners.md
├── residence-registration-for-foreigners.md
├── school-enrollment-for-foreign-children.md
└── healthcare-eu-efta-uk.md
```

Для каждого source document создан matching sidecar
`filename.md.metadata.json` в формате Bedrock Knowledge Bases. Metadata включает
`document_id`, `country`, `city`, `topic`, `language`, `authority`, тип источника
и дату проверки. Документы основаны только на официальных Gov.pl / NFZ материалах,
нормализованы и содержат safety notes против чрезмерно уверенных ответов.

Следующий шаг:

1. добавить Knowledge Base ID в локальную конфигурацию NestJS;
2. подключить `BedrockAgentRuntimeClient` к NestJS;
3. построить grounded Converse prompt из retrieved chunks;
4. вернуть answer, citations, retrieval scores и usage через `POST /chat`.

## 14. Короткий ответ для интервью на текущем этапе

> I started with the lowest-level pieces to understand the mechanics. I invoked
> Claude through the Bedrock Converse API, then used Titan Text Embeddings V2 to
> create normalized 512-dimensional vectors. I compared several vectors with
> cosine similarity to verify that semantically related texts rank above unrelated
> ones. For the end-to-end RAG flow, I chose Bedrock Knowledge Bases with S3
> Vectors to get managed ingestion and retrieval, while keeping generation and
> tool orchestration in my NestJS service.

## Revised schedule after choosing managed RAG

Переход с PostgreSQL/pgvector на Bedrock Knowledge Bases + S3 Vectors убрал:

- Docker/PostgreSQL setup;
- schema и migrations;
- vector serialization и SQL similarity queries;
- custom indexing pipeline и database integration.

Вместо этого практически изучены:

- S3 data source и metadata sidecars;
- Knowledge Base service role;
- fixed-size managed chunking;
- Titan-powered managed ingestion;
- S3 Vectors;
- incremental sync;
- raw Retrieve API и metadata filtering.

### Остаток на 25 июля

1. `RagModule` и `BedrockAgentRuntimeClient` в NestJS.
2. Типизированный `POST /rag/retrieve` с validation и optional topic filter.
3. `ChatModule`: Retrieve → context assembly → Converse.
4. Grounded answer, citations, relevance threshold и no-context fallback.
5. Один end-to-end smoke test и краткий code review.

Целевой результат дня:

```text
POST /chat
  → Knowledge Base Retrieve
  → selected chunks
  → Converse
  → grounded answer + sources + usage
```

Оценка остатка: 3–4 часа с объяснениями и самостоятельным написанием кода.

### План на 26 июля

1. Bedrock tool calling и ограниченный agent loop.
2. LifeGuide tools и structured input validation.
3. Workflow state и human approval для внешнего действия.
4. Timeouts, retries, loop/token limits и error mapping.
5. Prompt injection, authorization boundaries и sensitive-data logging.
6. Evaluation dataset, retrieval checks и unit tests с AWS mocks.
7. Concept review: Knowledge Bases vs custom RAG, Agents vs custom loop,
   Lambda vs ECS, SQS/DLQ и production deployment.
8. Пятиминутная защита проекта и mock technical questions на английском.

Оценка: 7–9 часов. При нехватке времени сокращаются UI, дополнительные tools,
SQS/Lambda hands-on и глубокая полировка; не сокращаются end-to-end RAG, один
tool-calling flow, безопасность/evaluation и репетиция интервью.

## 15. IAM and ingestion lessons

Проверенная policy `LifeGuideDeveloper` разрешает model invocation и операции с
объектами уже существующего обычного S3 bucket, но пока не покрывает создание и
управление Knowledge Base infrastructure.

Нужно различать две роли:

```text
LifeGuideDeveloper / application identity
  → Converse / InvokeModel
  → Knowledge Base Retrieve
  → optional upload to the specific source bucket

Bedrock Knowledge Base service role
  → read the specific S3 data-source bucket
  → invoke the selected embedding model
  → read/write/query the specific S3 vector index
```

Developer role не обязана напрямую выполнять `s3vectors:PutVectors` или
`s3vectors:QueryVectors`, если приложение обращается к Knowledge Base через
`bedrock:Retrieve`: downstream-доступ выполняет service role Bedrock.

Для provisioning Knowledge Base infrastructure нужны:

- `s3:CreateBucket` для создания обычного source bucket;
- Knowledge Base/Data Source/Ingestion Job management actions для provisioning;
- `bedrock:Retrieve` для будущего NestJS RAG endpoint;
- S3 Vectors administrative actions, если vector bucket/index создаётся вручную;
- `iam:PassRole` и, при автоматическом создании роли через Console, IAM role
  management permissions.

Выбранный безопасный подход: инфраструктуру и Knowledge Base service role создать
однократно через административный SSO profile, а runtime-доступ приложения оставить
на `lifeguide-dev`. После создания bucket и Knowledge Base сузить ресурсы в policy
до конкретных ARN вместо `Resource: "*"`.

Для runtime роли `LifeGuideDeveloper` добавлен `bedrock:Retrieve` на конкретный
Knowledge Base ARN. Практический вывод: создание data source и ingestion — разные
операции; до первого sync vector index не содержит chunks.

Initial ingestion затем успешно завершён:

```text
job EUXDB7UUBN → COMPLETE
documents scanned: 4
metadata documents scanned: 4
new documents indexed: 4
documents failed: 0
```

Повторный sync `8B9IWRTAID` также завершился `COMPLETE`, просканировал те же четыре
source documents и четыре metadata sidecars, но показал `new documents indexed: 0`.
Это ожидаемое incremental-sync поведение: неизменившиеся документы не были повторно
индексированы.

## 16. Raw retrieval through AWS CLI

После ingestion выполнен `bedrock-agent-runtime retrieve` с вопросом:

```text
What documents do I need to apply for a PESEL number?
```

Knowledge Base вернула релевантный PESEL chunk первым результатом:

```text
score:    0.6899188149915861
source:   s3://lifeguide-s3/knowledge/pesel-for-foreigners.md
topic:    pesel
country:  PL
language: en
```

В тексте retrieved chunk присутствуют необходимые факты: application form,
identity document, handwritten signature и legal basis. Sidecar metadata успешно
прикреплена к chunk вместе с системными полями Knowledge Base (`data-source-id` и
`chunk-id`).

Главный вывод: `Retrieve` не генерирует ответ. Он возвращает raw chunks, relevance
scores, locations и metadata. Следующий application layer должен выбрать chunks,
собрать ограниченный context, вызвать Converse и вернуть grounded answer с sources.

### Metadata filtering experiment

Выполнен retrieval с общим вопросом `What documents do I need?` и filter:

```json
{
  "equals": {
    "key": "topic",
    "value": "pesel"
  }
}
```

Knowledge Base вернула два результата, оба из `pesel-for-foreigners.md` и с
`topic=pesel`. Scores (`0.3799` и `0.3599`) ниже, чем у явно сформулированного
PESEL-вопроса, потому что query менее специфичен.

Практические выводы:

- metadata filter ограничивает candidate set до semantic ranking;
- `numberOfResults` — максимальное количество, а не гарантия количества результатов;
- overlap виден как повтор контекста на границе соседних chunks;
- metadata filtering полезен для topic/tenant/access boundaries, но security
  authorization всё равно должно выполняться приложением до retrieval.

## 17. Bedrock clients and commands

AWS SDK v3 использует паттерн:

```text
Client  = endpoint, Region, credentials, signing, HTTP transport и retries
Command = одна конкретная AWS operation с input/output contract
```

Client создаётся один раз через NestJS DI и переиспользуется. Command создаётся на
каждую операцию.

### Model runtime

```text
BedrockRuntimeClient
├── ConverseCommand   → унифицированный chat/tool-calling API
└── InvokeModelCommand → provider-specific payload, используется для Titan Embeddings
```

### Knowledge Base and agent runtime

```text
BedrockAgentRuntimeClient
├── RetrieveCommand → chunks, relevance scores, locations и metadata
└── RetrieveAndGenerateCommand → managed retrieval + generation + citations
```

Название `AgentRuntime` не требует использования Bedrock Agents: Knowledge Base
runtime API также находится в этом client.

LifeGuide использует controlled RAG вместо `RetrieveAndGenerate`:

```text
R: RetrieveCommand
   → получить raw chunks

A: NestJS context assembly
   → применить filters/threshold и собрать ограниченный context

G: ConverseCommand
   → сгенерировать grounded answer
```

Это сохраняет контроль над sources, prompt, token budget, no-context fallback,
model selection, tool calling и observability.

Control plane (`BedrockAgentClient`) создаёт Knowledge Base/data source и запускает
ingestion редко. Runtime clients обслуживают пользовательские запросы постоянно.

## 18. NestJS RagModule

Реализован application adapter над Knowledge Base Retrieve API:

```text
POST /rag/retrieve
  → RetrieveKnowledgeDto + global ValidationPipe
  → RagService
  → BedrockAgentRuntimeClient
  → RetrieveCommand
  → normalized RetrievedChunk[]
```

`RetrieveKnowledgeDto` проверяет query, `numberOfResults` (1–10) и разрешённые
topic values. `whitelist` + `forbidNonWhitelisted` отклоняют неизвестные HTTP fields.

`RagService` скрывает AWS SDK response за внутренним типом `RetrievedChunk`:
`text`, `score`, `sourceUri`, `metadata`. Это не даёт будущему `ChatModule`
зависеть от SDK-specific структуры. Optional topic преобразуется в Knowledge Base
metadata filter. Текущая версия компилируется успешно.

## 19. First end-to-end RAG response

Реализован основной vertical slice:

```text
POST /chat
  → RagService.retrieve()
  → relevance threshold
  → context assembly with SOURCE IDs
  → BedrockService.converse()
  → answer + chunk sources + usage + latency
```

Первый вопрос о документах для PESEL вернул поддержанный источниками ответ с двумя
chunks из `pesel-for-foreigners.md`. В ответ вошли application form, identity
document, handwritten signature, legal basis, free service и автоматическое
назначение PESEL при residence registration.

Метрики первого end-to-end вызова:

```text
retrieved chunks:       2
accepted chunks:        2
scores:                 0.6899 / 0.5938
input tokens:           896
output tokens:          328
total tokens:           1224
Bedrock model latency:  3256 ms
generation call total:  4067 ms
end-to-end total:       5243 ms
```

Разница между end-to-end и generation latency включает Knowledge Base retrieval и
application orchestration. Chunk-level SOURCE IDs корректно связали утверждения с
retrieved context.

Терминологическое улучшение: текущее поле `grounded: true` означает только наличие
принятого retrieval context. Оно не доказывает factual groundedness каждого
утверждения. Поле следует переименовать в `hasGroundingContext`, а groundedness
оценивать отдельно через expected facts/citations и negative evaluation cases.
