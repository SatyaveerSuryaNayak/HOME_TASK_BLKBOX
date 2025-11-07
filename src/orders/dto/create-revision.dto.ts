import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRevisionDto {
  @ApiProperty({ example: 'Please change the background color to blue' })
  @IsString()
  @IsNotEmpty()
  revisionNotes: string;
}

