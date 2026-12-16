
import {
  IsUUID,
  IsEnum,
  IsString,
  IsOptional,
  Matches,
} from 'class-validator';

import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

import { TransactionType } from '../transaction.types';

export class CreateTransactionDto {
  @ApiProperty({
    description: 'Идентификатор пользователя',
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: 'Сумма в копейках',
    example: '10000',
  })
  @IsString()
  @Matches(/^[1-9][0-9]{0,14}$/)
  amount: string;

  @ApiProperty({
    enum: TransactionType,
  })
  @IsEnum(TransactionType)
  transactionType: TransactionType;

  @ApiPropertyOptional({
    description: 'Идентификатор получателя',
  })
  @IsOptional()
  @IsUUID()
  recipient?: string;
}
