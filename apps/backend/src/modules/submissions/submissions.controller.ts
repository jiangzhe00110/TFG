import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SubmissionsService } from './submissions.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';

@ApiTags('submissions')
@Controller('theses/:id/submissions')
export class SubmissionsController {
  constructor(private readonly service: SubmissionsService) {}

  @Post()
  create(@Param('id') thesisId: string, @Body() dto: CreateSubmissionDto) {
    return { thesisId, ...dto };
  }

  @Post('upload-url')
  uploadUrl(@Param('id') thesisId: string, @Body('fileKey') fileKey: string) {
    return this.service.getUploadUrl(`${thesisId}/${fileKey}`);
  }

  @Get(':fileKey/download-url')
  downloadUrl(@Param('id') thesisId: string, @Param('fileKey') fileKey: string) {
    return this.service.getDownloadUrl(`${thesisId}/${fileKey}`);
  }
}

