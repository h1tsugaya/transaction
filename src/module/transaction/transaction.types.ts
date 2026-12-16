
export enum TransactionType {
  WITHDRAWL = 'WITHDRAWL',
  DEPOSIT = 'DEPOSIT',
  TRANSFER = 'TRANSFER',
}

export enum TransactionStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum BalanceChangedStatus {
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum EventNameEnum {
  TransactionSaved = 'TransactionSaved',
  BalanceChanged = 'BalanceChanged',
}

export type BalanceChange = {
  userId: string;
  amount: string;
  transactionType:
    | TransactionType.DEPOSIT
    | TransactionType.WITHDRAWL;
};

export type EventTransactionSavedData = {
  operationId: string;
  changes: BalanceChange[];
};

export type EventBalanceChangedData = {
  operationId: string;
  status: BalanceChangedStatus;
};
