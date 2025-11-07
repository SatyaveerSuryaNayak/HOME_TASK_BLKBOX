import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  TeamAUpdateOrderDto,
  TeamBUpdateOrderDto,
} from './dto/update-order.dto';
import { CreateRevisionDto } from './dto/create-revision.dto';
import { QueryOrdersDto } from '../common/dto/query-orders.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../common/enums/role.enum';
import { Query } from '@nestjs/common';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles(UserRole.USER)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Create a new order (User only)' })
  @ApiResponse({ status: 201, description: 'Order created successfully' })
  async create(
    @Body() createOrderDto: CreateOrderDto,
    @CurrentUser() user: User,
  ) {
    return await this.ordersService.create(createOrderDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all orders (filtered by role)' })
  @ApiResponse({ status: 200, description: 'List of orders' })
  async findAll(
    @CurrentUser() user: User,
    @Query() queryDto: QueryOrdersDto,
  ) {
    return await this.ordersService.findAll(user, queryDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiResponse({ status: 200, description: 'Order details' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return await this.ordersService.findOne(id, user);
  }

  @Patch(':id/assign')
  @Roles(UserRole.TEAM_A)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Assign order to Team B (Team A only)' })
  @ApiResponse({ status: 200, description: 'Order assigned successfully' })
  async assignToTeamB(
    @Param('id') id: string,
    @Body() updateDto: TeamAUpdateOrderDto,
    @CurrentUser() user: User,
  ) {
    return await this.ordersService.assignToTeamB(id, updateDto, user.id);
  }

  @Patch(':id/submit')
  @Roles(UserRole.TEAM_B)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Submit completed work (Team B only)' })
  @ApiResponse({ status: 200, description: 'Work submitted successfully' })
  async submitWork(
    @Param('id') id: string,
    @Body() updateDto: TeamBUpdateOrderDto,
    @CurrentUser() user: User,
  ) {
    return await this.ordersService.submitWork(id, updateDto, user.id);
  }

  @Patch(':id/approve')
  @Roles(UserRole.TEAM_A)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve and deliver order to user (Team A only)' })
  @ApiResponse({ status: 200, description: 'Order approved and delivered' })
  async approveAndDeliver(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    return await this.ordersService.approveAndDeliver(id, user.id);
  }

  @Post(':id/revisions')
  @Roles(UserRole.USER)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Request revision on delivered order (User only)' })
  @ApiResponse({ status: 201, description: 'Revision requested successfully' })
  async requestRevision(
    @Param('id') id: string,
    @Body() createRevisionDto: CreateRevisionDto,
    @CurrentUser() user: User,
  ) {
    return await this.ordersService.requestRevision(id, createRevisionDto, user.id);
  }

  @Patch(':id/revisions/resolve')
  @Roles(UserRole.TEAM_A)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Resolve revision and reassign to Team B (Team A only)' })
  @ApiResponse({ status: 200, description: 'Revision resolved and order reassigned' })
  async resolveRevision(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    return await this.ordersService.resolveRevision(id, user.id);
  }
}

