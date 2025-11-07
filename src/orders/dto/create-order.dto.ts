import { IsEnum, IsNotEmpty, IsString, IsOptional, IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MediaType } from '../../common/enums/media-type.enum';

export class CreateOrderDto {
  @ApiProperty({ example: 'video', enum: MediaType })
  @IsEnum(MediaType)
  @IsNotEmpty()
  mediaType: MediaType;

  @ApiProperty({ example: '1080x1920' })
  @IsString()
  @IsNotEmpty()
  dimension: string;

  @ApiProperty({ example: 30, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  duration?: number;

  @ApiProperty({ example: 'Please create a promotional video for our product', required: false })
  @IsOptional()
  @IsString()
  userRequirements?: string;
}

