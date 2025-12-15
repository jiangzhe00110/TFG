import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { TopicsModule } from './modules/topics/topics.module';
import { ApplicationsModule } from './modules/applications/applications.module';
import { ThesesModule } from './modules/theses/theses.module';
import { SubmissionsModule } from './modules/submissions/submissions.module';
import { AnnotationsModule } from './modules/annotations/annotations.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AuditModule } from './modules/audit/audit.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { ProfilesModule } from './modules/profiles/profiles.module';
import { ChatModule } from './modules/chat/chat.module';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    AuthModule,
    UsersModule,
    TopicsModule,
    ApplicationsModule,
    ThesesModule,
    SubmissionsModule,
    AnnotationsModule,
    NotificationsModule,
    AuditModule,
    MetricsModule,
    ProfilesModule,
    ChatModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
