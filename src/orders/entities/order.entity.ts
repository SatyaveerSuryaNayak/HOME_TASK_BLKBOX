import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import {
  OrderInternalStatus,
  OrderUserStatus,
} from '../../common/enums/order-status.enum';
import { MediaType } from '../../common/enums/media-type.enum';
import { Revision } from './revision.entity';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.orders)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @Column({
    type: 'enum',
    enum: MediaType,
  })
  mediaType: MediaType;

  @Column()
  dimension: string; // e.g., "1080x1920"

  @Column({ type: 'int', nullable: true })
  duration: number; // in seconds (for video)

  @Column({
    type: 'enum',
    enum: OrderInternalStatus,
    default: OrderInternalStatus.PENDING_REVIEW,
  })
  internalStatus: OrderInternalStatus;

  @Column({
    type: 'enum',
    enum: OrderUserStatus,
    default: OrderUserStatus.REQUESTED,
  })
  userStatus: OrderUserStatus;

  @Column({ type: 'text', nullable: true })
  userRequirements: string;

  @Column({ type: 'text', nullable: true })
  teamANotes: string;

  @Column({ type: 'text', nullable: true })
  teamBNotes: string;

  @Column({ type: 'text', nullable: true })
  finalOutputUrl: string;

  @Column({ type: 'uuid', nullable: true })
  assignedToTeamB: string; // Team B user ID

  @Column({ type: 'uuid', nullable: true })
  reviewedByTeamA: string; // Team A user ID who reviewed

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Revision, (revision) => revision.order)
  revisions: Revision[];
}

