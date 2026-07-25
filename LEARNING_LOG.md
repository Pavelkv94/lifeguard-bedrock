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
- [x] S3 data-source bucket `lifeguide-s3` created in place of the initially
      misspelled `lifeguard-s3` bucket.
- [x] Four Markdown sources and four matching `.metadata.json` sidecars uploaded
      to `s3://lifeguide-s3/knowledge/` through the `lifeguide-dev` profile.
- [x] S3 Vectors vector store created by the Knowledge Base wizard.
- [x] Bedrock Knowledge Base `lifeguide-kb` created (`U0S5M1BTKG`).
- [x] S3 data source created (`KULHKXJRKY`) and ingestion/sync completed
      successfully according to the AWS Console.
- [ ] `Retrieve` из AWS CLI.
- [ ] `Retrieve` из NestJS.
- [ ] Grounded Converse response с citations.
- [ ] Tool calling.
- [ ] Workflow state и human approval.
- [ ] Retries, security и observability.
- [ ] Evaluation dataset и tests.
- [ ] Interview walkthrough.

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
2. выдать `lifeguide-dev` право `bedrock:Retrieve` на конкретную Knowledge Base;
3. проверить raw retrieval через AWS CLI;
4. подключить `BedrockAgentRuntimeClient` к NestJS;
5. построить grounded Converse prompt из retrieved chunks;
6. вернуть answer, citations, retrieval scores и usage через `POST /chat`.

## 14. Короткий ответ для интервью на текущем этапе

> I started with the lowest-level pieces to understand the mechanics. I invoked
> Claude through the Bedrock Converse API, then used Titan Text Embeddings V2 to
> create normalized 512-dimensional vectors. I compared several vectors with
> cosine similarity to verify that semantically related texts rank above unrelated
> ones. For the end-to-end RAG flow, I chose Bedrock Knowledge Bases with S3
> Vectors to get managed ingestion and retrieval, while keeping generation and
> tool orchestration in my NestJS service.

## 15. IAM review before Knowledge Base provisioning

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

Текущей developer policy не хватает как минимум:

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
