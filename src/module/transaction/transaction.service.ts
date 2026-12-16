
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { isUUID } from 'class-validator';

import { TransactionRepository } from './transaction.repository';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { GetTransactionsFilterDto } from './dto/get-transactions-filter.dto';
import { TransactionDto } from './dto/transaction.dto';

import { KafkaService } from '../../config/kafka/kafka.service';

import {
  TransactionType,
  TransactionStatus,
  BalanceChangedStatus,
  EventNameEnum,
  EventTransactionSavedData,
  EventBalanceChangedData,
} from './transaction.types';

@Injectable()
export class TransactionService {
  constructor(
    private readonly transactionRepository: TransactionRepository,

    @InjectDataSource()
    private readonly dataSource: DataSource,

    private readonly kafkaService: KafkaService,
  ) {}

  async create(dto: CreateTransactionDto) {
    const {
      userId,
      amount,
      transactionType,
      recipient,
    } = dto;

    if (
      transactionType === TransactionType.TRANSFER &&
      (
        !recipient ||
        recipient.toLowerCase() === userId.toLowerCase()
      )
    ) {
      throw new BadRequestException('Invalid recipient');
    }

    const operationId = randomUUID();

    // Сохраняем операцию в PostgreSQL
    const result = await this.saveOperations(
      dto,
      operationId,
    );

    // Формируем событие для Account
    const data: EventTransactionSavedData = {
      operationId,
      changes: [],
    };

    if (transactionType === TransactionType.TRANSFER) {
      data.changes.push(
        {
          userId,
          amount,
          transactionType: TransactionType.WITHDRAWL,
        },
        {
          userId: recipient!,
          amount,
          transactionType: TransactionType.DEPOSIT,
        },
      );
    } else {
      data.changes.push({
        userId,
        amount,
        transactionType,
      });
    }

    // Отправляем событие в Kafka
    await this.kafkaService.produce({
      eventName: EventNameEnum.TransactionSaved,
      data,
    });

    console.log(
      'Опубликовано событие TransactionSaved:',
      operationId,
    );

    return result;
  }

  private async saveOperations(
    dto: CreateTransactionDto,
    operationId: string,
  ) {
    return this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const {
          userId,
          amount,
          transactionType,
          recipient,
        } = dto;

        if (transactionType === TransactionType.TRANSFER) {
          const withdrawal =
            await this.transactionRepository.createTransaction(
              {
                operationId,
                userId,
                amount: '-' + amount,
                type: TransactionType.TRANSFER,
                status: TransactionStatus.IN_PROGRESS,
              },
              manager,
            );

          const deposit =
            await this.transactionRepository.createTransaction(
              {
                operationId,
                userId: recipient!,
                amount,
                type: TransactionType.TRANSFER,
                status: TransactionStatus.IN_PROGRESS,
              },
              manager,
            );

          return {
            operationId,
            items: [withdrawal, deposit],
          };
        }

        const record =
          await this.transactionRepository.createTransaction(
            {
              operationId,
              userId,
              amount:
                transactionType === TransactionType.WITHDRAWL
                  ? '-' + amount
                  : amount,
              type: transactionType,
              status: TransactionStatus.IN_PROGRESS,
            },
            manager,
          );

        return {
          operationId,
          items: [record],
        };
      },
    );
  }

  async updateStatus(
    data: EventBalanceChangedData,
  ): Promise<void> {
    if (
      !data ||
      typeof data.operationId !== 'string' ||
      !isUUID(data.operationId) ||
      !Object.values(BalanceChangedStatus).includes(data.status)
    ) {
      throw new BadRequestException('Invalid Kafka event');
    }

    const status =
      data.status === BalanceChangedStatus.COMPLETED
        ? TransactionStatus.COMPLETED
        : TransactionStatus.FAILED;

    await this.transactionRepository.updateStatus(
      data.operationId,
      status,
    );

    console.log(
      'Статус операции обновлён:',
      data.operationId,
      status,
    );
  }

  async getTransaction(
    id: string,
  ): Promise<TransactionDto> {
    const transaction =
      await this.transactionRepository.findById(id);

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return transaction;
  }

  async getTransactions(
    params: GetTransactionsFilterDto,
  ): Promise<{ items: TransactionDto[]; total: number }> {
    return this.transactionRepository.findByParams(params);
  }
}
