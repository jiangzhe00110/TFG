import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MetricsService } from './metrics.service';

@ApiTags('metrics')
@Controller('admin/stats')
export class MetricsController {
  constructor(private readonly service: MetricsService) {}

  @Get()
  get() {
    return this.service.get();
  }
}

