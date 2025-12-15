import { Injectable } from '@nestjs/common';

@Injectable()
export class AnnotationsService {
  create(submissionId: string, body: any) {
    return { id: 'ann_' + Math.random().toString(36).slice(2), submissionId, ...body };
  }
}

