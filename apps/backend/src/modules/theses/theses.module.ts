import { Module } from '@nestjs/common';
import { ThesesController } from './theses.controller';
import { ThesesService } from './theses.service';
import { PrismaService } from '../../prisma.service';

@Module({ controllers: [ThesesController], providers: [ThesesService, PrismaService] })
export class ThesesModule {}
