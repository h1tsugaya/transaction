
import 'dotenv/config';

import {
  KafkaOptions,
  Transport,
} from '@nestjs/microservices';

export const kafkaOptionsFactory = (): KafkaOptions => {
  const clientId = process.env.KAFKA_CLIENT_ID;
  const groupId = process.env.KAFKA_CONSUMER_GROUP_ID;
  const brokers = process.env.KAFKA_CLIENT_BROKERS;

  if (!clientId || !groupId || !brokers) {
    throw new Error('Kafka configuration is missing in .env');
  }

  return {
    transport: Transport.KAFKA,

    options: {
      client: {
        clientId,
        brokers: brokers
          .split(',')
          .map((broker) => broker.trim()),
      },

      consumer: {
        groupId,
      },

      subscribe: {
        fromBeginning: true,
      },
    },
  };
};
