import { Injectable } from '@nestjs/common';

@Injectable()
export class MetricsService {
  get() {
    return {
      stages: { PROPOSAL: 0, MIDTERM: 0, REVIEW: 0, DEFENSE: 0, ARCHIVED: 0 },
      approvals: { approved: 0, rejected: 0, pending: 0 },
      delays: 0,
      workload: [],
    };
  }
}

