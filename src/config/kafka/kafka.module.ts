
import { Module } from '@nestjs/common';

import {
  ClientsModule,
  KafkaOptions,
} from '@nestjs/microservices';

import { KAFKA_CLIENT } from './kafka.constant';
import { KafkaService } from './kafka.service';
import { kafkaOptionsFactory } from './kafka.config';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: KAFKA_CLIENT,

        useFactory: (): KafkaOptions => {
          const config = kafkaOptionsFactory();

          return {
            ...config,

            options: {
              ...config.options,

              producerOnlyMode: true,
            },
          };
        },
      },
    ]),
  ],

  providers: [
    KafkaService,
  ],

  exports: [
    KafkaService,
  ],
})
export class KafkaModule {}
