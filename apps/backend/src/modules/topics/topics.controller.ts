import { Body, Controller, Get, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TopicsService } from './topics.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { CreateTopicDto } from './dto/create-topic.dto';
import { UpdateTopicStatusDto } from './dto/update-topic-status.dto';

@ApiTags('topics')
@Controller('topics')
export class TopicsController {
  constructor(private readonly service: TopicsService) {}

  @Get()
  list(@Query('query') query: string | undefined, @Query() page: PaginationDto) {
    return this.service.list(query, page);
  }

  @Post()
  create(@Body() dto: CreateTopicDto) {
    return this.service.create(dto);
  }

  @Put('status')
  updateStatus(@Body() dto: UpdateTopicStatusDto) {
    return this.service.updateStatus(dto);
  }
}

