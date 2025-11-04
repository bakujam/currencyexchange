export interface User {
  user_id: string;
  name: string;
  phone: string;
  email?: string;
  created_at: string;
}

export interface Employee {
  employee_id: string;
  name: string;
  role: 'cashier' | 'admin';
  created_at: string;
}

export interface Currency {
  currency_code: string;
  name: string;
  rate_buy: number;
  rate_sell: number;
  last_updated: string;
}

export interface CashBalance {
  currency_code: string;
  amount_in_cash: number;
}

export interface Transaction {
  transaction_id: string;
  employee_id: string;
  customer_name?: string;
  user_id?: string;
  from_currency: string;
  to_currency: string;
  from_amount: number;
  to_amount: number;
  rate: number;
  fee: number;
  date_time: string;
  type: 'exchange' | 'deposit' | 'withdrawal' | 'client_deposit' | 'client_withdrawal' | 'debt_issue' | 'debt_payment';
  manual_rate?: boolean;
  notes?: string;
}

export interface RateHistory {
  currency_code: string;
  rate_buy: number;
  rate_sell: number;
  date_time: string;
}

export interface ShiftReport {
  date: string;
  employee_id: string;
  total_transactions: number;
  currency_sold: Record<string, number>;
  total_profit: number;
  transactions: Transaction[];
}

export interface ClientDeposit {
  deposit_id: string;
  client_name: string;
  currency_code: string;
  total_amount: number;
  available_amount: number;
  created_date: string;
  last_updated: string;
  transactions: ClientDepositTransaction[];
}

export interface ClientDepositTransaction {
  transaction_id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  date_time: string;
  employee_id: string;
  notes?: string;
}

export interface ClientDebt {
  debt_id: string;
  client_name: string;
  currency_code: string;
  original_amount: number;
  remaining_amount: number;
  created_date: string;
  last_updated: string;
  employee_id: string;
  payments: DebtPayment[];
  notes?: string;
}

export interface DebtPayment {
  payment_id: string;
  amount: number;
  date_time: string;
  employee_id: string;
  notes?: string;
}