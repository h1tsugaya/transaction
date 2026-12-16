
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  DeepPartial,
  EntityManager,
  Repository,
} from 'typeorm';

import { TransactionEntity } from './entities/transaction.entity';
import { GetTransactionsFilterDto } from './dto/get-transactions-filter.dto';
import { TransactionStatus } from './transaction.types';

@Injectable()
export class TransactionRepository {
  constructor(
    @InjectRepository(TransactionEntity)
    private readonly repository: Repository<TransactionEntity>,
  ) {}

  async createTransaction(
    data: DeepPartial<TransactionEntity>,
    manager: EntityManager = this.repository.manager,
  ): Promise<TransactionEntity> {
    const repo = manager.getRepository(TransactionEntity);

    return repo.save(repo.create(data));
  }

  async findById(id: string) {
    return this.repository.findOneBy({ id });
  }

  async updateStatus(
    operationId: string,
    status: TransactionStatus,
  ): Promise<void> {
    await this.repository.update(
      {
        operationId,
        status: TransactionStatus.IN_PROGRESS,
      },
      {
        status,
      },
    );
  }

  async findByParams(
    params: GetTransactionsFilterDto = {},
  ) {
    const query = this.repository.createQueryBuilder('t');

    if (params.userId) {
      query.andWhere('t.userId = :userId', {
        userId: params.userId,
      });
    }

    if (params.operationId) {
      query.andWhere('t.operationId = :operationId', {
        operationId: params.operationId,
      });
    }

    if (params.type) {
      query.andWhere('t.type = :type', {
        type: params.type,
      });
    }

    if (params.status) {
      query.andWhere('t.status = :status', {
        status: params.status,
      });
    }

    const [items, total] = await query
      .orderBy('t.createdAt', 'DESC')
      .getManyAndCount();

    return { items, total };
  }
}
