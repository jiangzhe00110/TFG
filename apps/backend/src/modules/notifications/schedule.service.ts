import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { QueueService } from './queue.service';

@Injectable()
export class ScheduleService {
  private readonly logger = new Logger(ScheduleService.name);
  constructor(private readonly queue: QueueService) {}

  // Ejecutar cada día a las 09:00 (ejemplo): encolar recordatorios a 7 días
  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async dailyNine() {
    if (!this.queue.enabled) {
      this.logger.debug('Cola no habilitada, omitiendo recordatorios.');
      return;
    }
    await this.queue.enqueue('ddl-reminder', { tipo: '7-dias', mensaje: 'Recordatorio a 7 días' });
  }
}

