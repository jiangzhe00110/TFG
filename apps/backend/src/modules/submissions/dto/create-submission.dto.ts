import { IsInt, IsOptional, IsString } from 'class-validator';

export class CreateSubmissionDto {
  @IsString()
  stage!: 'PROPOSAL' | 'MIDTERM' | 'REVIEW' | 'DEFENSE' | 'ARCHIVED';

  @IsString()
  fileKey!: string;

  @IsInt()
  version!: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

