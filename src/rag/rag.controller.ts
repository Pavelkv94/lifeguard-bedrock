import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { RetrieveKnowledgeDto } from './dto/retrieve-knowledge.dto';
import { RagService } from './rag.service';

@Controller('rag')
export class RagController {
  constructor(private readonly ragService: RagService) {}

  @Post('retrieve')
  @HttpCode(HttpStatus.OK)
  retrieve(@Body() dto: RetrieveKnowledgeDto) {
    return this.ragService.retrieve(dto);
  }
}
