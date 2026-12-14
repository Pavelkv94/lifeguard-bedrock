import { Module } from '@nestjs/common';
import { BedrockModule } from '../bedrock/bedrock.module';
import { RagModule } from '../rag/rag.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';

// СhatModule
// ├── imports RagModule
// │   └── получает экспортированный RagService
// │
// ├── imports BedrockModule
// │   └── получает экспортированный BedrockService
// │
// ├── ChatController
// └── ChatService
//     ├── RagService.retrieve()
//     └── BedrockService.converse()
// ChatService будет orchestration layer:
// 1. получить вопрос;
// 2. вызвать retrieval;
// 3. проверить scores;
// 4. собрать context;
// 5. вызвать Claude;
// 6. вернуть answer и sources.
// При этом:
// RagService ничего не знает о Claude;
// BedrockService ничего не знает о Knowledge Base;
// ChatService координирует оба компонента;
// controller ничего не знает об AWS SDK.

@Module({
  imports: [RagModule, BedrockModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
