export type ChangeBalanceParams = {
  userId: string;
  amount: string;
  transactionType: 'DEPOSIT' | 'WITHDRAWL';
};