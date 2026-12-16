
import {
  BadRequestException,
} from '@nestjs/common';

import {
  Test,
  TestingModule,
} from '@nestjs/testing';

import { getDataSourceToken } from '@nestjs/typeorm';

import type {
  DeepPartial,
  EntityManager,
} from 'typeorm';

import { randomUUID } from 'node:crypto';

import {
  describe,
  beforeEach,
  afterEach,
  expect,
  it,
  jest,
} from '@jest/globals';

import { TransactionService } from './transaction.service';
import { TransactionRepository } from './transaction.repository';
import { TransactionEntity } from './entities/transaction.entity';
import { KafkaService } from '../../config/kafka/kafka.service';

import {
  TransactionType,
  TransactionStatus,
  EventNameEnum,
  BalanceChangedStatus,
} from './transaction.types';


describe('TransactionService', () => {

  let service: TransactionService;
  let moduleRef: TestingModule;

  // Тестовые идентификаторы пользователей
  const userId =
    '11111111-1111-4111-8111-111111111111';

  const recipientId =
    '22222222-2222-4222-8222-222222222222';

  // Имитация менеджера транзакций PostgreSQL
  const manager = {} as EntityManager;

  // Имитация сохранения транзакции
  const createTransaction = jest.fn(
    async (
      data: DeepPartial<TransactionEntity>,
      _manager: EntityManager,
    ) => {
      return Object.assign(
        new TransactionEntity(),
        data,
        {
          id: randomUUID(),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      );
    },
  );

  // Имитация обновления статуса
  const updateStatus = jest.fn<
    TransactionRepository['updateStatus']
  >().mockResolvedValue(undefined);

  // Имитация публикации события Kafka
  const produce = jest.fn(
    async (_event: unknown) => undefined,
  );

  // Имитация локальной транзакции PostgreSQL
  const transaction = jest.fn(
    async (
      _isolation: string,
      callback: (
        manager: EntityManager,
      ) => Promise<unknown>,
    ) => {
      return callback(manager);
    },
  );


  beforeEach(async () => {

    jest.clearAllMocks();

    moduleRef = await Test.createTestingModule({
      providers: [
        TransactionService,

        {
          provide: TransactionRepository,
          useValue: {
            createTransaction,
            updateStatus,
          },
        },

        {
          provide: getDataSourceToken(),
          useValue: {
            transaction,
          },
        },

        {
          provide: KafkaService,
          useValue: {
            produce,
          },
        },
      ],
    }).compile();

    service = moduleRef.get(TransactionService);
  });


  afterEach(async () => {
    await moduleRef.close();
  });


  // Тест №1. Пополнение баланса

  it('should create a deposit transaction', async () => {

    const result = await service.create({
      userId,
      amount: '10000',
      transactionType: TransactionType.DEPOSIT,
    });

    expect(result.items).toHaveLength(1);

    expect(transaction).toHaveBeenCalledTimes(1);

    expect(createTransaction).toHaveBeenCalledWith(
      {
        operationId: result.operationId,
        userId,
        amount: '10000',
        type: TransactionType.DEPOSIT,
        status: TransactionStatus.IN_PROGRESS,
      },
      manager,
    );

    expect(produce).toHaveBeenCalledTimes(1);

    expect(produce).toHaveBeenCalledWith({
      eventName: EventNameEnum.TransactionSaved,
      data: {
        operationId: result.operationId,
        changes: [
          {
            userId,
            amount: '10000',
            transactionType: TransactionType.DEPOSIT,
          },
        ],
      },
    });
  });


  // Тест №2. Списание средств

  it('should create a withdrawal transaction', async () => {

    const result = await service.create({
      userId,
      amount: '5000',
      transactionType: TransactionType.WITHDRAWL,
    });

    expect(result.items).toHaveLength(1);

    expect(createTransaction).toHaveBeenCalledWith(
      {
        operationId: result.operationId,
        userId,
        amount: '-5000',
        type: TransactionType.WITHDRAWL,
        status: TransactionStatus.IN_PROGRESS,
      },
      manager,
    );

    expect(produce).toHaveBeenCalledWith({
      eventName: EventNameEnum.TransactionSaved,
      data: {
        operationId: result.operationId,
        changes: [
          {
            userId,
            amount: '5000',
            transactionType: TransactionType.WITHDRAWL,
          },
        ],
      },
    });
  });


  // Тест №3. Перевод средств

  it('should create two records for a transfer', async () => {

    const result = await service.create({
      userId,
      recipient: recipientId,
      amount: '3000',
      transactionType: TransactionType.TRANSFER,
    });

    expect(result.items).toHaveLength(2);

    expect(transaction).toHaveBeenCalledTimes(1);

    expect(createTransaction).toHaveBeenCalledTimes(2);

    expect(createTransaction).toHaveBeenNthCalledWith(
      1,
      {
        operationId: result.operationId,
        userId,
        amount: '-3000',
        type: TransactionType.TRANSFER,
        status: TransactionStatus.IN_PROGRESS,
      },
      manager,
    );

    expect(createTransaction).toHaveBeenNthCalledWith(
      2,
      {
        operationId: result.operationId,
        userId: recipientId,
        amount: '3000',
        type: TransactionType.TRANSFER,
        status: TransactionStatus.IN_PROGRESS,
      },
      manager,
    );

    expect(result.items[0].operationId)
      .toBe(result.items[1].operationId);

    expect(result.items[0].id)
      .not.toBe(result.items[1].id);

    expect(produce).toHaveBeenCalledTimes(1);

    expect(produce).toHaveBeenCalledWith({
      eventName: EventNameEnum.TransactionSaved,
      data: {
        operationId: result.operationId,
        changes: [
          {
            userId,
            amount: '3000',
            transactionType: TransactionType.WITHDRAWL,
          },
          {
            userId: recipientId,
            amount: '3000',
            transactionType: TransactionType.DEPOSIT,
          },
        ],
      },
    });
  });


  // Тест №4. Перевод без получателя

  it('should reject a transfer without recipient', async () => {

    await expect(
      service.create({
        userId,
        amount: '3000',
        transactionType: TransactionType.TRANSFER,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(transaction).not.toHaveBeenCalled();
    expect(createTransaction).not.toHaveBeenCalled();
    expect(produce).not.toHaveBeenCalled();
  });


  // Тест №5. Перевод самому себе

  it('should reject a transfer to the same user', async () => {

    await expect(
      service.create({
        userId,
        recipient: userId,
        amount: '3000',
        transactionType: TransactionType.TRANSFER,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(transaction).not.toHaveBeenCalled();
    expect(createTransaction).not.toHaveBeenCalled();
    expect(produce).not.toHaveBeenCalled();
  });


  // Тест №6. Ошибка сохранения в БД

  it('should not publish an event if saving fails', async () => {

    createTransaction.mockRejectedValueOnce(
      new Error('Database error'),
    );

    await expect(
      service.create({
        userId,
        amount: '10000',
        transactionType: TransactionType.DEPOSIT,
      }),
    ).rejects.toThrow('Database error');

    expect(produce).not.toHaveBeenCalled();
  });


  // Тест №7. Успешное завершение операции

  it('should update status to COMPLETED', async () => {

    const operationId = randomUUID();

    await service.updateStatus({
      operationId,
      status: BalanceChangedStatus.COMPLETED,
    });

    expect(updateStatus).toHaveBeenCalledWith(
      operationId,
      TransactionStatus.COMPLETED,
    );
  });


  // Тест №8. Неуспешная операция

  it('should update status to FAILED', async () => {

    const operationId = randomUUID();

    await service.updateStatus({
      operationId,
      status: BalanceChangedStatus.FAILED,
    });

    expect(updateStatus).toHaveBeenCalledWith(
      operationId,
      TransactionStatus.FAILED,
    );
  });

});
