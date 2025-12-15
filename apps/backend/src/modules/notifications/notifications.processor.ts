import { Injectable, Logger } from '@nestjs/common';
import { Worker } from 'bullmq';
import { QueueService } from './queue.service';
import { MailerService } from './mailer.service';

@Injectable()
export class NotificationsProcessor {
  private readonly logger = new Logger(NotificationsProcessor.name);
  private worker: Worker | null = null;

  constructor(private readonly queue: QueueService, private readonly mailer: MailerService) {
    if (queue.enabled) {
      this.worker = new Worker(
        queue.queueName,
        async (job) => {
          if (job.name === 'email') {
            const { to, subject, text } = job.data as { to: string; subject: string; text: string };
            await this.mailer.send(to, subject, text);
            return { ok: true };
          }
          if (job.name === 'inapp') {
            // Placeholder: aquí guardaríamos notificación en DB
            this.logger.log(`Notificación in-app para ${job.data.userId}: ${job.data.title}`);
            return { ok: true };
          }
          if (job.name === 'ddl-reminder') {
            this.logger.log(`Recordatorio DDL: ${JSON.stringify(job.data)}`);
            return { ok: true };
          }
          this.logger.warn(`Trabajo desconocido: ${job.name}`);
          return { ok: false };
        },
        { connection: queue.connectionRef },
      );
      this.logger.log('Worker de notificaciones iniciado');
    }
  }
}

