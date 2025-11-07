import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { Revision } from './entities/revision.entity';
import { User } from '../users/entities/user.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  TeamAUpdateOrderDto,
  TeamBUpdateOrderDto,
} from './dto/update-order.dto';
import { CreateRevisionDto } from './dto/create-revision.dto';
import {
  OrderInternalStatus,
  OrderUserStatus,
} from '../common/enums/order-status.enum';
import { UserRole } from '../common/enums/role.enum';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import { QueryOrdersDto } from '../common/dto/query-orders.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private ordersRepository: Repository<Order>,
    @InjectRepository(Revision)
    private revisionsRepository: Repository<Revision>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(createOrderDto: CreateOrderDto, userId: string): Promise<Order> {
    const order = this.ordersRepository.create({
      ...createOrderDto,
      userId,
      internalStatus: OrderInternalStatus.PENDING_REVIEW,
      userStatus: OrderUserStatus.REQUESTED,
    });
    return this.ordersRepository.save(order);
  }

  async findAll(
    user: User,
    queryDto?: QueryOrdersDto,
  ): Promise<Order[] | PaginatedResponse<Order>> {
    const page = queryDto?.page || 1;
    const limit = queryDto?.limit || 10;
    const skip = (page - 1) * limit;

    let where: any = {};
    let relations = ['revisions'];

    if (user.role === UserRole.USER) {
      where = { userId: user.id };
    } else if (user.role === UserRole.TEAM_A) {
      relations = ['user', 'revisions'];
      if (queryDto?.status) {
        where = { internalStatus: queryDto.status };
      }
    } else if (user.role === UserRole.TEAM_B) {
      relations = ['user', 'revisions'];
      where = [
        { internalStatus: OrderInternalStatus.IN_PROGRESS },
        { assignedToTeamB: user.id },
      ];
      if (queryDto?.status) {
        where = { internalStatus: queryDto.status, assignedToTeamB: user.id };
      }
    }

    
    if (queryDto && (page > 1 || limit !== 10)) {
      const [data, total] = await this.ordersRepository.findAndCount({
        where,
        relations,
        order: { createdAt: 'DESC' },
        skip,
        take: limit,
      });

      return {
        data,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    }

    
    return this.ordersRepository.find({
      where,
      relations,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, user: User): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: ['user', 'revisions'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    
    if (user.role === UserRole.USER && order.userId !== user.id) {
      throw new ForbiddenException('Access denied');
    }

    return order;
  }

  async assignToTeamB(
    id: string,
    updateDto: TeamAUpdateOrderDto,
    teamAUserId: string,
  ): Promise<Order> {
    const order = await this.ordersRepository.findOne({ where: { id } });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.internalStatus !== OrderInternalStatus.PENDING_REVIEW) {
      throw new BadRequestException(
        'Order must be in PENDING_REVIEW status to assign to Team B',
      );
    }

    if (updateDto.assignedToTeamB) {
      const teamBUser = await this.usersRepository.findOne({
        where: { id: updateDto.assignedToTeamB, role: UserRole.TEAM_B },
      });

      if (!teamBUser) {
        throw new NotFoundException('Team B user not found');
      }
    }

    order.internalStatus = OrderInternalStatus.IN_PROGRESS;
    order.assignedToTeamB = updateDto.assignedToTeamB || order.assignedToTeamB;
    order.teamANotes = updateDto.teamANotes || order.teamANotes;
    order.reviewedByTeamA = teamAUserId;

    return this.ordersRepository.save(order);
  }

  async submitWork(
    id: string,
    updateDto: TeamBUpdateOrderDto,
    teamBUserId: string,
  ): Promise<Order> {
    const order = await this.ordersRepository.findOne({ where: { id } });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.internalStatus !== OrderInternalStatus.IN_PROGRESS) {
      throw new BadRequestException(
        'Order must be in IN_PROGRESS status to submit work',
      );
    }

    if (order.assignedToTeamB !== teamBUserId) {
      throw new ForbiddenException(
        'You are not assigned to this order',
      );
    }

    order.internalStatus = OrderInternalStatus.COMPLETED_BY_TEAM_B;
    order.teamBNotes = updateDto.teamBNotes || order.teamBNotes;
    order.finalOutputUrl = updateDto.finalOutputUrl || order.finalOutputUrl;

    return this.ordersRepository.save(order);
  }

  async approveAndDeliver(
    id: string,
    teamAUserId: string,
  ): Promise<Order> {
    const order = await this.ordersRepository.findOne({ where: { id } });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.internalStatus !== OrderInternalStatus.COMPLETED_BY_TEAM_B) {
      throw new BadRequestException(
        'Order must be completed by Team B before delivery',
      );
    }

    order.internalStatus = OrderInternalStatus.DELIVERED;
    order.userStatus = OrderUserStatus.COMPLETED;
    order.reviewedByTeamA = teamAUserId;

    return this.ordersRepository.save(order);
  }

  async requestRevision(
    id: string,
    createRevisionDto: CreateRevisionDto,
    userId: string,
  ): Promise<Revision> {
    const order = await this.ordersRepository.findOne({ where: { id } });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Only users can request revisions, and only on delivered orders
    if (order.internalStatus !== OrderInternalStatus.DELIVERED) {
      throw new BadRequestException(
        'Revisions can only be requested on delivered orders',
      );
    }

    if (order.userId !== userId) {
      throw new ForbiddenException('You can only request revisions on your own orders');
    }

    // Set order back to IN_PROGRESS for revision
    order.internalStatus = OrderInternalStatus.REVISION_REQUESTED;
    order.userStatus = OrderUserStatus.REQUESTED;
    await this.ordersRepository.save(order);

    const revision = this.revisionsRepository.create({
      orderId: id,
      requestedByUserId: userId,
      revisionNotes: createRevisionDto.revisionNotes,
      isResolved: false,
    });

    return this.revisionsRepository.save(revision);
  }

  async resolveRevision(
    orderId: string,
    teamAUserId: string,
  ): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { id: orderId },
      relations: ['revisions'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.internalStatus !== OrderInternalStatus.REVISION_REQUESTED) {
      throw new BadRequestException('Order is not in revision requested status');
    }

    // Mark all unresolved revisions as resolved
    const unresolvedRevisions = order.revisions.filter((r) => !r.isResolved);
    for (const revision of unresolvedRevisions) {
      revision.isResolved = true;
      await this.revisionsRepository.save(revision);
    }

    // Reset order to IN_PROGRESS for Team B to work on
    order.internalStatus = OrderInternalStatus.IN_PROGRESS;

    return this.ordersRepository.save(order);
  }
}

