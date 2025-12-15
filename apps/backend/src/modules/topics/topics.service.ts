import { Injectable } from '@nestjs/common';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { CreateTopicDto } from './dto/create-topic.dto';
import { UpdateTopicStatusDto } from './dto/update-topic-status.dto';

@Injectable()
export class TopicsService {
  list(query: string | undefined, page: PaginationDto) {
    return { items: [], query, page: page.page, pageSize: page.pageSize, total: 0 };
  }

  create(dto: CreateTopicDto) {
    return { id: 't_' + Math.random().toString(36).slice(2), ...dto, status: 'OPEN' };
  }

  updateStatus(dto: UpdateTopicStatusDto) {
    return { id: 't_demo', status: dto.status };
  }
}

