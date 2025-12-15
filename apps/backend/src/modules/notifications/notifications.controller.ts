import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { QueueService } from './queue.service';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService, private readonly queue: QueueService) {}

  @Get()
  list() {
    return this.service.list();
  }

  @Patch(':id/read')
  read(@Param('id') id: string) {
    return this.service.read(id);
  }

  @Post('test')
  async test(@Body() body: any) {
    if (!this.queue.enabled) {
      return { enabled: false, message: 'Cola no habilitada (Redis no configurado)' };
    }
    const job = await this.queue.enqueue('inapp', {
      userId: body?.userId || 'demo-user',
      title: 'Recordatorio de ejemplo',
      content: 'Este es un mensaje de demostración de la cola.',
    });
    return { enabled: true, jobId: job.id };
  }
}
