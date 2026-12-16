
import {
  Controller,
  Post,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import {
  EventPattern,
  Payload,
} from '@nestjs/microservices';

import { KafkaService } from './kafka.service';

@Controller('kafka-test')
export class KafkaTestController {
  constructor(
    private readonly kafkaService: KafkaService,
    private readonly config: ConfigService,
  ) {}

  @Post()
  async sendTestMessage() {
    const data = {
      message: 'Hello from NestJS',
      sender: this.config.get('SERVICE_NAME'),
      timestamp: new Date().toISOString(),
    };

    await this.kafkaService.produce({
      eventName: 'KafkaConnectionTest',
      data,
    });

    return {
      success: true,
      data,
    };
  }

  @EventPattern('KafkaConnectionTest')
  handleTestMessage(@Payload() data: unknown) {
    console.log('Получено сообщение из Kafka:');
    console.log(data);
  }
}
