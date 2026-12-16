import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import dataSource from '../../config/orm.datasource';

@Module({
  imports: [
    TypeOrmModule.forRoot(dataSource.options),
  ],
})
export class DatabaseModule {}