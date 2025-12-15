import { Controller, Delete, Get, Param, Query } from '@nestjs/common';
import { AdminService } from './admin.service';

@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get('users/supervisors')
  listSupervisors(@Query('q') q?: string) {
    return this.service.listSupervisors(q);
  }

  @Get('users/students')
  listStudents(@Query('q') q?: string) {
    return this.service.listStudents(q);
  }

  @Get('students/assignments')
  listAssignments(@Query('q') q?: string) {
    return this.service.listAssignments(q);
  }

  @Get('research-areas')
  listAreas(@Query('q') q?: string) {
    return this.service.listResearchAreas(q);
  }

  @Delete('research-areas')
  deleteArea(@Query('supervisorId') supervisorId: string, @Query('area') area: string) {
    return this.service.deleteResearchArea(supervisorId, area);
  }

  @Delete('users/:id')
  deleteUser(@Param('id') id: string) {
    return this.service.deleteUser(id);
  }
}
