import { Currency, Transaction, CashBalance, Employee } from '../types';
import { fallbackDatabase } from './fallback-database'; // Предполагаем, что fallbackDatabase - это синхронный объект

// Browser environment detection
const isBrowserEnvironment = typeof window !== 'undefined' && typeof document !== 'undefined';

// SQLite database wrapper class that uses fallback in browser environment
export class SQLiteDatabase {
  private useFallback = true; // Always use fallback in browser for now

  // initialize() уже корректен, т.к. инициализация fallbackDatabase асинхронна
  async initialize(): Promise<boolean> {
    console.log('Using fallback localStorage database (SQLite disabled for browser compatibility)');
    return await fallbackDatabase.initialize();
  }

  // Все методы теперь возвращают Promise<T> для соответствия интерфейсу useDatabase.ts
  // Мы используем `await` для синхронного вызова, чтобы автоматически обернуть результат в Promise.

  // --- Методы Чтения (GET) ---

  async getCurrencies(): Promise<Currency[]> {
    // await здесь не нужен, поскольку fallbackDatabase.getCurrencies() синхронный,
    // но мы возвращаем его результат из async-функции, что оборачивает его в Promise.
    return fallbackDatabase.getCurrencies();
  }

  async getCashBalances(): Promise<CashBalance[]> {
    return fallbackDatabase.getCashBalances();
  }

  async getEmployees(): Promise<Employee[]> {
    return fallbackDatabase.getEmployees();
  }

  async getTransactions(): Promise<Transaction[]> {
    return fallbackDatabase.getTransactions();
  }
  
  // --- Методы Записи (SET/UPDATE) ---

  async addTransaction(transaction: Transaction): Promise<boolean> {
    // Используем `return` для синхронного вызова, обернутого в Promise.
    return fallbackDatabase.addTransaction(transaction);
  }

  async updateCurrencyRates(currencies: Currency[]): Promise<boolean> {
    return fallbackDatabase.updateCurrencyRates(currencies);
  }

  async addCurrency(currency: Currency): Promise<boolean> {
    return fallbackDatabase.addCurrency(currency);
  }

  async updateCashBalance(currencyCode: string, newAmount: number): Promise<boolean> {
    return fallbackDatabase.updateCashBalance(currencyCode, newAmount);
  }

  async addCashMovement(movement: {
    currency_code: string;
    movement_type: 'deposit' | 'withdrawal';
    amount: number;
    employee_id: string;
    notes?: string;
  }): Promise<boolean> {
    return fallbackDatabase.addCashMovement(movement);
  }

  async getTransactionsByDateRange(startDate: string, endDate: string): Promise<Transaction[]> {
    // ИСПРАВЛЕНО: Изменена сигнатура на async
    return fallbackDatabase.getTransactionsByDateRange(startDate, endDate);
  }

  // --- Методы Управления БД ---

  async clearAllData(): Promise<boolean> {
    return fallbackDatabase.clearAllData();
  }

  async exportDatabase(): Promise<Uint8Array | null> {
    // ИСПРАВЛЕНО: Изменена сигнатура на async
    return fallbackDatabase.exportDatabase();
  }

  async importDatabase(data: Uint8Array): Promise<boolean> {
    // importDatabase в интерфейсе уже Promise<boolean>, поэтому сигнатура ОК.
    // Если fallbackDatabase.importDatabase синхронный, мы оборачиваем его в Promise.
    return fallbackDatabase.importDatabase(data);
  }
}

// Create singleton instance
export const database = new SQLiteDatabase();