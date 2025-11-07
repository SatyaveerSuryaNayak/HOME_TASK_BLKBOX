import { IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TeamAUpdateOrderDto {
  @ApiProperty({ example: 'Additional notes from Team A', required: false })
  @IsOptional()
  @IsString()
  teamANotes?: string;

  @ApiProperty({ example: 'team-b-user-id', required: false })
  @IsOptional()
  @IsUUID()
  assignedToTeamB?: string;
}

export class TeamBUpdateOrderDto {
  @ApiProperty({ example: 'Work completed with following details', required: false })
  @IsOptional()
  @IsString()
  teamBNotes?: string;

  @ApiProperty({ example: 'https://example.com/output.mp4', required: false })
  @IsOptional()
  @IsString()
  finalOutputUrl?: string;
}

