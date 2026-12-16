
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { join, resolve } from 'node:path';

import { TransactionEntity } from '../module/transaction/entities/transaction.entity';

dotenv.config({
  path: resolve(process.cwd(), '.env'),
});

if (!process.env.DB_PASSWORD) {
  throw new Error('DB_PASSWORD is missing in .env');
}

export default new DataSource({
  type: 'postgres',

  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),

  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,

  database: process.env.DB_DATABASE,

  synchronize: false,
  logging: process.env.DB_LOGGING === 'true',

  entities: [TransactionEntity],

  migrations: [
    join(
      __dirname,
      '../module/database/migrations/*{.ts,.js}',
    ),
  ],

  migrationsTableName: 'database_migrations',
  migrationsRun: false,
});
