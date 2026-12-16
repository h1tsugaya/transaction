import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { DatabaseModule } from './module/database/database.module';
import { TransactionModule } from './module/transaction/transaction.module';
import { KafkaModule } from './config/kafka/kafka.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    TransactionModule,
    KafkaModule,
  ],
})
export class AppModule {}