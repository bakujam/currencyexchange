import { User, Employee, Currency, CashBalance, Transaction, RateHistory } from '../types';

// Storage keys
const STORAGE_KEYS = {
  users: 'currency_exchange_users',
  employees: 'currency_exchange_employees',
  currencies: 'currency_exchange_currencies',
  cash_balances: 'currency_exchange_cash_balances',
  transactions: 'currency_exchange_transactions',
  rates_history: 'currency_exchange_rates_history',
  current_employee: 'currency_exchange_current_employee',
};

// Generic storage functions
export const getFromStorage = <T>(key: string): T[] => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error(`Error reading from storage for key ${key}:`, error);
    return [];
  }
};

export const saveToStorage = <T>(key: string, data: T[]): void => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error(`Error saving to storage for key ${key}:`, error);
  }
};

// Specific storage functions
export const getUsers = (): User[] => getFromStorage<User>(STORAGE_KEYS.users);
export const saveUsers = (users: User[]): void => saveToStorage(STORAGE_KEYS.users, users);

export const getEmployees = (): Employee[] => getFromStorage<Employee>(STORAGE_KEYS.employees);
export const saveEmployees = (employees: Employee[]): void => saveToStorage(STORAGE_KEYS.employees, employees);

export const getCurrencies = (): Currency[] => getFromStorage<Currency>(STORAGE_KEYS.currencies);
export const saveCurrencies = (currencies: Currency[]): void => saveToStorage(STORAGE_KEYS.currencies, currencies);

export const getCashBalances = (): CashBalance[] => getFromStorage<CashBalance>(STORAGE_KEYS.cash_balances);
export const saveCashBalances = (balances: CashBalance[]): void => saveToStorage(STORAGE_KEYS.cash_balances, balances);

export const getTransactions = (): Transaction[] => getFromStorage<Transaction>(STORAGE_KEYS.transactions);
export const saveTransactions = (transactions: Transaction[]): void => saveToStorage(STORAGE_KEYS.transactions, transactions);

export const getRatesHistory = (): RateHistory[] => getFromStorage<RateHistory>(STORAGE_KEYS.rates_history);
export const saveRatesHistory = (history: RateHistory[]): void => saveToStorage(STORAGE_KEYS.rates_history, history);

export const getCurrentEmployee = (): Employee | null => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.current_employee);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error reading current employee from storage:', error);
    return null;
  }
};

export const setCurrentEmployee = (employee: Employee | null): void => {
  try {
    if (employee) {
      localStorage.setItem(STORAGE_KEYS.current_employee, JSON.stringify(employee));
    } else {
      localStorage.removeItem(STORAGE_KEYS.current_employee);
    }
  } catch (error) {
    console.error('Error saving current employee to storage:', error);
  }
};

// Initialize default data
export const initializeDefaultData = (): void => {
  // Initialize employees
  const employees = getEmployees();
  if (employees.length === 0) {
    const defaultEmployees: Employee[] = [
      {
        employee_id: '1',
        name: 'John Doe',
        role: 'admin',
        created_at: new Date().toISOString(),
      },
      {
        employee_id: '2',
        name: 'Jane Smith',
        role: 'cashier',
        created_at: new Date().toISOString(),
      },
    ];
    saveEmployees(defaultEmployees);
  }

  // Initialize currencies
  const currencies = getCurrencies();
  if (currencies.length === 0) {
    const defaultCurrencies: Currency[] = [
      {
        currency_code: 'USD',
        name: 'US Dollar',
        rate_buy: 84.5,
        rate_sell: 86.0,
        last_updated: new Date().toISOString(),
      },
      {
        currency_code: 'EUR',
        name: 'Euro',
        rate_buy: 92.0,
        rate_sell: 94.0,
        last_updated: new Date().toISOString(),
      },
      {
        currency_code: 'KGS',
        name: 'Kyrgyzstani Som',
        rate_buy: 1.0,
        rate_sell: 1.0,
        last_updated: new Date().toISOString(),
      },
    ];
    saveCurrencies(defaultCurrencies);
  }

  // Initialize cash balances
  const cashBalances = getCashBalances();
  if (cashBalances.length === 0) {
    const defaultBalances: CashBalance[] = [
      { currency_code: 'USD', amount_in_cash: 10000 },
      { currency_code: 'EUR', amount_in_cash: 8000 },
      { currency_code: 'KGS', amount_in_cash: 500000 },
    ];
    saveCashBalances(defaultBalances);
  }
};