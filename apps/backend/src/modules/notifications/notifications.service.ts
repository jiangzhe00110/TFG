import { Injectable } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  list() {
    return { items: [], total: 0 };
  }
  read(id: string) {
    return { id, readAt: new Date().toISOString() };
  }
}

