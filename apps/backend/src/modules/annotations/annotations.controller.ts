import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AnnotationsService } from './annotations.service';

@ApiTags('annotations')
@Controller('submissions/:id/annotations')
export class AnnotationsController {
  constructor(private readonly service: AnnotationsService) {}

  @Post()
  create(@Param('id') submissionId: string, @Body() body: any) {
    return this.service.create(submissionId, body);
  }
}

