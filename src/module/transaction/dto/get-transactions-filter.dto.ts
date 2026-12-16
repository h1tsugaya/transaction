
import {
  IsOptional,
  IsUUID,
  IsEnum,
} from 'class-validator';

import { ApiPropertyOptional } from '@nestjs/swagger';

import {
  TransactionType,
  TransactionStatus,
} from '../transaction.types';

export class GetTransactionsFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  operationId?: string;

  @ApiPropertyOptional({
    enum: TransactionType,
  })
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @ApiPropertyOptional({
    enum: TransactionStatus,
  })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;
}
