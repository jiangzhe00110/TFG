import { IsArray, IsOptional, IsString } from 'class-validator';

export class CreateTopicDto {
  @IsString()
  title!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsArray()
  tags?: string[];
}

