import { Injectable } from '@nestjs/common';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class UsersService {
  list(q: PaginationDto) {
    return { items: [], page: q.page, pageSize: q.pageSize, total: 0 };
  }
}

