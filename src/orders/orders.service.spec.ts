import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrdersService } from './orders.service';
import { Order } from './entities/order.entity';
import { Revision } from './entities/revision.entity';
import { User } from '../users/entities/user.entity';
import { OrderInternalStatus, OrderUserStatus } from '../common/enums/order-status.enum';
import { UserRole } from '../common/enums/role.enum';
import { MediaType } from '../common/enums/media-type.enum';

describe('OrdersService', () => {
  let service: OrdersService;
  let orderRepository: Repository<Order>;
  let revisionRepository: Repository<Revision>;
  let userRepository: Repository<User>;

  const mockOrderRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const mockRevisionRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: getRepositoryToken(Order),
          useValue: mockOrderRepository,
        },
        {
          provide: getRepositoryToken(Revision),
          useValue: mockRevisionRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    orderRepository = module.get<Repository<Order>>(getRepositoryToken(Order));
    revisionRepository = module.get<Repository<Revision>>(getRepositoryToken(Revision));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new order', async () => {
      const createOrderDto = {
        mediaType: MediaType.VIDEO,
        dimension: '1080x1920',
        duration: 30,
        userRequirements: 'Create a promotional video',
      };
      const userId = 'user-id';
      const mockOrder = {
        id: 'order-id',
        ...createOrderDto,
        userId,
        internalStatus: OrderInternalStatus.PENDING_REVIEW,
        userStatus: OrderUserStatus.REQUESTED,
      };

      mockOrderRepository.create.mockReturnValue(mockOrder);
      mockOrderRepository.save.mockResolvedValue(mockOrder);

      const result = await service.create(createOrderDto, userId);

      expect(mockOrderRepository.create).toHaveBeenCalledWith({
        ...createOrderDto,
        userId,
        internalStatus: OrderInternalStatus.PENDING_REVIEW,
        userStatus: OrderUserStatus.REQUESTED,
      });
      expect(mockOrderRepository.save).toHaveBeenCalledWith(mockOrder);
      expect(result).toEqual(mockOrder);
    });
  });

  describe('assignToTeamB', () => {
    it('should assign order to Team B', async () => {
      const orderId = 'order-id';
      const teamAUserId = 'teama-id';
      const teamBUserId = 'teamb-id';
      const updateDto = {
        assignedToTeamB: teamBUserId,
        teamANotes: 'Please work on this',
      };

      const mockOrder = {
        id: orderId,
        internalStatus: OrderInternalStatus.PENDING_REVIEW,
        assignedToTeamB: null,
        teamANotes: null,
      };

      const mockTeamBUser = {
        id: teamBUserId,
        role: UserRole.TEAM_B,
      };

      mockOrderRepository.findOne.mockResolvedValue(mockOrder);
      mockUserRepository.findOne.mockResolvedValue(mockTeamBUser);
      mockOrderRepository.save.mockResolvedValue({
        ...mockOrder,
        internalStatus: OrderInternalStatus.IN_PROGRESS,
        assignedToTeamB: teamBUserId,
        teamANotes: updateDto.teamANotes,
        reviewedByTeamA: teamAUserId,
      });

      const result = await service.assignToTeamB(orderId, updateDto, teamAUserId);

      expect(mockOrderRepository.findOne).toHaveBeenCalledWith({ where: { id: orderId } });
      expect(result.internalStatus).toBe(OrderInternalStatus.IN_PROGRESS);
      expect(result.assignedToTeamB).toBe(teamBUserId);
    });
  });
});

