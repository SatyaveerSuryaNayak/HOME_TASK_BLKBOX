import { IsOptional, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from './pagination.dto';
import { OrderInternalStatus } from '../enums/order-status.enum';

export class QueryOrdersDto extends PaginationDto {
  @ApiPropertyOptional({
    enum: OrderInternalStatus,
    description: 'Filter by internal status (Team A and Team B only)',
  })
  @IsOptional()
  @IsEnum(OrderInternalStatus)
  status?: OrderInternalStatus;
}

