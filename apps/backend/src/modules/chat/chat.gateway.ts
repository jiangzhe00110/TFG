import { Logger } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody, ConnectedSocket } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';

@WebSocketGateway({ cors: { origin: true, credentials: true }, path: '/api/socket.io' })
export class ChatGateway {
  private readonly logger = new Logger(ChatGateway.name);

  constructor(private readonly chat: ChatService) {}

  @WebSocketServer()
  server!: Server;

  handleConnection(client: Socket) {
    this.logger.log(`Client connected ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected ${client.id}`);
  }

  @SubscribeMessage('chat:join')
  async handleJoin(@MessageBody() data: { threadId: string; userId: string }, @ConnectedSocket() client: Socket) {
    if (!data?.threadId || !data?.userId) {
      client.emit('chat:error', { message: 'Datos incompletos' });
      return;
    }
    const allowed = await this.chat.isParticipant(data.threadId, data.userId).catch(() => false);
    if (!allowed) {
      client.emit('chat:error', { message: 'No autorizado' });
      return;
    }
    const room = `thread:${data.threadId}`;
    client.join(room);
    client.data.threadId = data.threadId;
    client.data.userId = data.userId;
    this.logger.log(`Client ${client.id} joined ${room}`);
    client.emit('chat:joined', { threadId: data.threadId });
    const history = await this.chat.getMessages(data.threadId);
    client.emit('chat:history', { threadId: data.threadId, messages: history });
  }

  @SubscribeMessage('chat:leave')
  handleLeave(@MessageBody() data: { threadId: string }, @ConnectedSocket() client: Socket) {
    const room = data?.threadId ? `thread:${data.threadId}` : client.data.threadId ? `thread:${client.data.threadId}` : null;
    if (!room) return;
    client.leave(room);
    client.emit('chat:left', { threadId: data?.threadId });
  }

  @SubscribeMessage('chat:message')
  async handleMessage(@MessageBody() payload: { threadId: string; senderId: string; text: string }, @ConnectedSocket() client: Socket) {
    if (!payload?.threadId || !payload?.senderId || !payload?.text) {
      client.emit('chat:error', { message: 'Datos incompletos' });
      return;
    }
    try {
      const message = await this.chat.appendMessageFromEmail(payload.threadId, payload.senderId, payload.text);
      const room = `thread:${payload.threadId}`;
      this.server.to(room).emit('chat:message', message);
    } catch (e: any) {
      this.logger.error(e?.message || e);
      client.emit('chat:error', { message: e?.message || 'No se pudo enviar' });
    }
  }
}
