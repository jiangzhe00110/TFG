import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditService {
  list(entity?: string) {
    return { items: [], entity: entity ?? null, total: 0 };
  }
}

