import {
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Max,
    Min,
    MinLength,
  } from 'class-validator';
  
  export class ChatRequestDto {
    @IsString()
    @MinLength(3)
    question!: string;
  
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(5)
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