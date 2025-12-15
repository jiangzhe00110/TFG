import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ChatService } from './chat.service';

@ApiTags('chat')
@Controller('chat')
export class ChatController {
  constructor(private readonly service: ChatService) {}

  @Get('threads/student/:email')
  threadForStudent(@Param('email') email: string) {
    return this.service.getThreadForStudent(email);
  }

  @Get('threads/supervisor/:email')
  threadsForSupervisor(@Param('email') email: string, @Query('q') q?: string) {
    return this.service.listThreadsForSupervisor(email, q).then((items) => ({ items }));
  }

  @Get('threads/:threadId/messages')
  messages(@Param('threadId') threadId: string) {
    return this.service.getMessages(threadId);
  }

  @Post('threads/:threadId/messages')
  sendMessage(@Param('threadId') threadId: string, @Body() body: { senderId: string; text: string }) {
    return this.service.appendMessageFromEmail(threadId, body.senderId, body.text);
  }
}
