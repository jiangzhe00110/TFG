import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { QueueService } from './queue.service';
import { NotificationsProcessor } from './notifications.processor';
import { ScheduleService } from './schedule.service';
import { MailerService } from './mailer.service';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [NotificationsController],
  providers: [NotificationsService, QueueService, NotificationsProcessor, ScheduleService, MailerService],
})
export class NotificationsModule {}
