import { Injectable, Logger } from '@nestjs/common';
import IORedis from 'ioredis';
import { Queue, Worker, JobsOptions, QueueEvents } from 'bullmq';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);
  private connection: IORedis | null = null;
  public queue: Queue | null = null;
  public events: QueueEvents | null = null;
  public worker: Worker | null = null;
  public readonly queueName = 'notifications';

  constructor() {
    const url = process.env.REDIS_URL;
    if (!url) {
      this.logger.warn('Redis no configurado. Cola deshabilitada.');
      return;
    }
    try {
      this.connection = new IORedis(url, { maxRetriesPerRequest: null });
      this.queue = new Queue(this.queueName, { connection: this.connection });
      this.events = new QueueEvents(this.queueName, { connection: this.connection });
      this.logger.log('Cola de notificaciones habilitada');
    } catch (e) {
      this.logger.error('Fallo iniciando Redis/BullMQ, cola deshabilitada', e as any);
      this.connection = null;
      this.queue = null;
      this.events = null;
    }
  }

  get enabled() {
    return !!this.queue;
  }

  get connectionRef() {
    return this.connection!;
  }

  async enqueue(name: string, data: any, opts?: JobsOptions) {
    if (!this.queue) throw new Error('Queue not enabled');
    return this.queue.add(name, data, opts);
  }
}

