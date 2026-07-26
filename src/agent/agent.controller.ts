import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentChatRequestDto } from './dto/agent-chat-request.dto';
import type { RequestWithId } from '../observability/request-logging.interceptor';

@Controller('agent')
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  chat(@Body() input: AgentChatRequestDto, @Req() request: RequestWithId) {
    return this.agentService.run(input.question, request.requestId);
  }
}
