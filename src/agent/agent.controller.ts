import { Body, Controller, Post } from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentChatRequestDto } from './dto/agent-chat-request.dto';

@Controller('agent')
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Post('chat')
  chat(@Body() input: AgentChatRequestDto) {
    return this.agentService.run(input.question);
  }
}