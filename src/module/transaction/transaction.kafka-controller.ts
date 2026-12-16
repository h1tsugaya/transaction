
import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';

import { TransactionService } from './transaction.service';

import { EventNameEnum } from './transaction.types';
import type { EventBalanceChangedData } from './transaction.types';

@Controller()
export class TransactionKafkaController {
  constructor(
    private readonly transactionService: TransactionService,
  ) {}

  @EventPattern(EventNameEnum.BalanceChanged)
  async handleBalanceChanged(
    @Payload() message: EventBalanceChangedData,
  ): Promise<void> {
    console.log(
      'Получено событие BalanceChanged:',
      message,
    );

    await this.transactionService.updateStatus(message);
  }
}
