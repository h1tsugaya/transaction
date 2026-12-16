
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';

import {
  DocumentBuilder,
  SwaggerModule,
} from '@nestjs/swagger';

import { MicroserviceOptions } from '@nestjs/microservices';

import { AppModule } from './app.module';
import { kafkaOptionsFactory } from './config/kafka/kafka.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const prefix =
    config.get<string>('HTTP_PREFIX')
    ?? '/api/transaction';

  app.setGlobalPrefix(prefix);

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  app.connectMicroservice<MicroserviceOptions>(
    kafkaOptionsFactory(),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Transaction microservice')
    .setDescription('API Documentation')
    .setVersion('1.0')
    .build();

  const document = SwaggerModule.createDocument(
    app,
    swaggerConfig,
  );

  SwaggerModule.setup(
    'api/transaction/docs',
    app,
    document,
  );

  const port = Number(
    config.get('HTTP_PORT') ?? 9002,
  );

  app.enableShutdownHooks();

  await app.startAllMicroservices();

  await app.listen(port, '127.0.0.1');

  console.log(
    `Transaction service started on port ${port}`,
  );
}

bootstrap().catch((error: unknown) => {
  console.error('Failed to start Transaction service:', error);
  process.exit(1);
});
