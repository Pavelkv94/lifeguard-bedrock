import { Module } from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentController } from './agent.controller';
import { BedrockModule } from '../bedrock/bedrock.module';
import { RagModule } from '../rag/rag.module';

@Module({
  imports: [BedrockModule, RagModule],
  controllers: [AgentController],
  providers: [AgentService],
})
export class AgentModule {}
