import { IsEnum } from 'class-validator';

export class UpdateTopicStatusDto {
  @IsEnum(['OPEN', 'CLOSED'])
  status!: 'OPEN' | 'CLOSED';
}
