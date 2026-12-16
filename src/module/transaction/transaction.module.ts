import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TransactionEntity } from './entities/transaction.entity';
import { TransactionController } from './transaction.controller';
import { TransactionService } from './transaction.service';
import { TransactionRepository } from './transaction.repository';
import { TransactionKafkaController } from './transaction.kafka-controller';

import { KafkaModule } from '../../config/kafka/kafka.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([TransactionEntity]),
    KafkaModule,
  ],

  controllers: [
    TransactionController,
    TransactionKafkaController,
  ],

  providers: [
    TransactionService,
    TransactionRepository,
  ],
})
export class TransactionModule {}