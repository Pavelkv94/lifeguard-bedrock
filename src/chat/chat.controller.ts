import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ChatRequestDto } from './dto/chat-request.dto';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  answer(@Body() dto: ChatRequestDto) {
    return this.chatService.answer(dto);
  }
}
