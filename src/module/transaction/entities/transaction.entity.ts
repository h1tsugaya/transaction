
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  Index,
} from 'typeorm';

import { AbstractEntity } from '../../database/abstract.entity';

import {
  TransactionType,
  TransactionStatus,
} from '../transaction.types';

@Entity({ name: 'transaction' })
export class TransactionEntity extends AbstractEntity {
  @PrimaryGeneratedColumn('uuid')
  readonly id: string;

  @Index()
  @Column('uuid', {
    nullable: false,
  })
  userId: string;

  @Index()
  @Column('uuid', {
    nullable: false,
  })
  operationId: string;

  @Column('bigint', {
    nullable: false,
  })
  amount: string;

  @Column({
    type: 'enum',
    enum: TransactionType,
    nullable: false,
  })
  type: TransactionType;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    nullable: false,
    default: TransactionStatus.IN_PROGRESS,
  })
  status: TransactionStatus;
}
