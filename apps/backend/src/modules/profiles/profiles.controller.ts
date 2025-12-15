import { Body, Controller, Get, Param, Put, Query, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ProfilesService } from './profiles.service';
import type { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';

@ApiTags('profiles')
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly service: ProfilesService) {}

  @Get(':id')
  get(@Param('id') id: string) {
    return this.service.get(id);
  }

  @Put(':id')
  upsert(@Param('id') id: string, @Body() body: any) {
    return this.service.upsert(id, body);
  }

  @Post(':id/avatar/upload-url')
  avatarUploadUrl(
    @Param('id') id: string,
  ) {
    return this.service.getAvatarUploadUrl(id);
  }

  @Get(':id/avatar/view')
  async avatarView(@Param('id') id: string, @Res() res: Response) {
    const data = await this.service.getAvatarReadStream(id);
    if (!data) return res.status(404).end();
    res.setHeader('Content-Type', data.contentType);
    data.stream.pipe(res);
  }

  @Post(':id/avatar/upload')
  @UseInterceptors(FileInterceptor('file'))
  async avatarUpload(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.service.uploadAvatarBuffer(id, file);
  }

  @Get('')
  list(@Query('area') area?: string) {
    if (area) return this.service.listByArea(area);
    return { items: [] };
  }

  @Get('/meta/research-areas/all')
  areas() {
    return this.service.listAreas();
  }
}
