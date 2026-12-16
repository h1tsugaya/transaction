
import {
  TransactionType,
  TransactionStatus,
} from '../transaction.types';

export class TransactionDto {
  id: string;
  userId: string;
  operationId: string;
  amount: string;
  type: TransactionType;
  status: TransactionStatus;
  createdAt: Date;
  updatedAt: Date;
}
