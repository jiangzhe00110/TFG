import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ThesesService } from './theses.service';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('theses')
@Controller('theses')
export class ThesesController {
  constructor(private readonly service: ThesesService) {}

  @Get()
  list(@Query() q: PaginationDto) {
    return this.service.list(q);
  }

  @Get('student/:email/status')
  status(@Param('email') email: string) {
    return this.service.statusByStudent(email);
  }

  @Get('supervisor/:email/students')
  studentsForSupervisor(@Param('email') email: string, @Query('q') q?: string) {
    return this.service.listForSupervisor(email, q);
  }

  @Post('student/:email/upload')
  upload(@Param('email') email: string, @Body() body: { fileKey: string }) {
    return this.service.markUploaded(email, body.fileKey);
  }

  @Post('supervisor/:sup/student/:stu/download')
  markDownloaded(@Param('sup') sup: string, @Param('stu') stu: string) {
    return this.service.markDownloaded(sup, stu);
  }

  @Post('supervisor/:sup/student/:stu/pass')
  pass(@Param('sup') sup: string, @Param('stu') stu: string) {
    return this.service.pass(sup, stu);
  }

  @Post('supervisor/:sup/student/:stu/grade')
  grade(@Param('sup') sup: string, @Param('stu') stu: string, @Body() body: { score: number }) {
    return this.service.grade(sup, stu, Number(body.score));
  }

  @Patch(':id/advance-stage')
  advance() {
    return { ok: true };
  }
}
