
import {
  Inject,
  Injectable,
  OnModuleInit,
} from '@nestjs/common';

import { ClientKafka } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';

import { KAFKA_CLIENT } from './kafka.constant';
import { KafkaEvent } from './kafka.interface';

@Injectable()
export class KafkaService implements OnModuleInit {
  constructor(
    @Inject(KAFKA_CLIENT)
    private readonly kafkaClient: ClientKafka,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.kafkaClient.connect();

    console.log('Kafka producer connected successfully');
  }

  async produce<Data>(
    event: KafkaEvent<Data>,
  ): Promise<void> {
    await lastValueFrom(
      this.kafkaClient.emit(
        event.eventName,
        event.data,
      ),
    );
  }
}
