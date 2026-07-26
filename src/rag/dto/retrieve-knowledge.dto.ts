import {
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Max,
    Min,
    MinLength,
  } from 'class-validator';
  
  export class RetrieveKnowledgeDto {
    @IsString()
    @MinLength(3)
    query!: string;
  
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(10)
    numberOfResults: number = 3;
  
    @IsOptional()
    @IsString()
    @IsIn([
      'pesel',
      'residence_registration',
      'school_enrollment',
      'healthcare',
    ])
    topic?: string;
  }