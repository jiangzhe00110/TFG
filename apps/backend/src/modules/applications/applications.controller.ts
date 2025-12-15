import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApplicationsService } from './applications.service';

@ApiTags('applications')
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly service: ApplicationsService) {}

  @Post()
  create(@Body() body: any) {
    return this.service.create(body);
  }

  @Get('latest')
  latest(@Query('studentId') studentId: string) {
    return this.service.latestByStudent(studentId);
  }

  @Get('pending')
  pending(@Query('supervisorId') supervisorId: string) {
    return this.service.listPendingForSupervisor(supervisorId);
  }

  @Get('accepted')
  acceptedList(@Query('supervisorId') supervisorId: string, @Query('q') q?: string) {
    return this.service.listAccepted(supervisorId, q);
  }

  @Patch(':id')
  decide(@Param('id') id: string, @Body() body: any) {
    return this.service.decide(id, body.approve === true || body.approve === 'true', body.reason);
  }

  @Patch(':id/remove')
  remove(@Param('id') id: string, @Body() body: any) {
    return this.service.removeStudent(id, body.supervisorId, body.reason);
  }

  @Post('reset-by-student/:studentId')
  resetByStudent(@Param('studentId') studentId: string) {
    return this.service.resetByStudent(studentId);
  }
}
