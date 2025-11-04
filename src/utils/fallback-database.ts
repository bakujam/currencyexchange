// Fallback in-memory database implementation for environments where sql.js is not available
import { Currency, Transaction, CashBalance, Employee } from '../types';

interface DatabaseData {
  currencies: Currency[];
  employees: Employee[];
  cashBalances: CashBalance[];
  transactions: Transaction[];
  cashMovements: any[];
}

export class FallbackDatabase {
  private data: DatabaseData;
  private storageKey = 'currency_exchange_fallback_db';

  constructor() {
    this.data = this.loadFromStorage() || this.getInitialData();
  }

  async initialize(): Promise<boolean> {
    try {
      console.log('Fallback database initialized (using localStorage)');
      return true;
    } catch (error) {
      console.error('Fallback database initialization error:', error);
      return false;
    }
  }

  private getInitialData(): DatabaseData {
    const now = new Date().toISOString();
    
    return {
      currencies: [
        {
          currency_code: 'USD',
          name: 'Доллар США',
          rate_buy: 84.50,
          rate_sell: 86.20,
          last_updated: now,
        },
        {
          currency_code: 'EUR',
          name: 'Евро',
          rate_buy: 92.00,
          rate_sell: 94.50,
          last_updated: now,
        },
        {
          currency_code: 'KGS',
          name: 'Кыргызский сом',
          rate_buy: 1.0,
          rate_sell: 1.0,
          last_updated: now,
        },
        {
          currency_code: 'RUB',
          name: 'Российский рубль',
          rate_buy: 0.92,
          rate_sell: 0.96,
          last_updated: now,
        },
      ],
      employees: [
        {
          employee_id: '2',
          name: 'Айгуль Касымова',
          role: 'cashier',
          created_at: now,
        },
        {
          employee_id: '3',
          name: 'Бекжан Токтогулов',
          role: 'cashier',
          created_at: now,
        },
      ],
      cashBalances: [
        { currency_code: 'USD', amount_in_cash: 10000 },
        { currency_code: 'EUR', amount_in_cash: 8000 },
        { currency_code: 'RUB', amount_in_cash: 250000 },
        { currency_code: 'KGS', amount_in_cash: 500000 },
      ],
      transactions: [],
      cashMovements: []
    };
  }

  private loadFromStorage(): DatabaseData | null {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error('Error loading from storage:', error);
      return null;
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    } catch (error) {
      console.error('Error saving to storage:', error);
    }
  }

  getCurrencies(): Currency[] {
    return [...this.data.currencies];
  }

  getCashBalances(): CashBalance[] {
    return [...this.data.cashBalances];
  }

  getEmployees(): Employee[] {
    return this.data.employees.filter(e => e.role === 'cashier');
  }

  getTransactions(): Transaction[] {
    return [...this.data.transactions].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  addTransaction(transaction: Transaction): boolean {
    try {
      // Update cash balances based on transaction type
      if (transaction.type === 'exchange') {
        // Exchange: customer gives us 'from' currency, we give 'to' currency
        const fromBalance = this.data.cashBalances.find(b => b.currency_code === transaction.from_currency);
        const toBalance = this.data.cashBalances.find(b => b.currency_code === transaction.to_currency);
        
        if (fromBalance) {
          fromBalance.amount_in_cash += transaction.from_amount;
        }
        if (toBalance) {
          toBalance.amount_in_cash -= transaction.to_amount;
        }
      } else if (transaction.type === 'deposit' || transaction.type === 'client_deposit' || transaction.type === 'debt_payment') {
        // Deposit/Client Deposit/Debt Payment: increase cash
        const balance = this.data.cashBalances.find(b => b.currency_code === transaction.from_currency);
        if (balance) {
          balance.amount_in_cash += transaction.from_amount;
        }
      } else if (transaction.type === 'withdrawal' || transaction.type === 'client_withdrawal' || transaction.type === 'debt_issue') {
        // Withdrawal/Client Withdrawal/Debt Issue: decrease cash
        const balance = this.data.cashBalances.find(b => b.currency_code === transaction.from_currency);
        if (balance) {
          balance.amount_in_cash -= transaction.from_amount;
        }
      }
      
      // Add transaction
      this.data.transactions.push(transaction);
      this.saveToStorage();
      return true;
    } catch (error) {
      console.error('Error adding transaction:', error);
      return false;
    }
  }

  updateCurrencyRates(currencies: Currency[]): boolean {
    try {
      this.data.currencies = currencies.map(updated => ({
        ...updated,
        last_updated: new Date().toISOString()
      }));
      this.saveToStorage();
      return true;
    } catch (error) {
      console.error('Error updating currency rates:', error);
      return false;
    }
  }

  addCurrency(currency: Currency): boolean {
    try {
      this.data.currencies.push(currency);
      this.data.cashBalances.push({
        currency_code: currency.currency_code,
        amount_in_cash: 0
      });
      this.saveToStorage();
      return true;
    } catch (error) {
      console.error('Error adding currency:', error);
      return false;
    }
  }

  updateCashBalance(currencyCode: string, newAmount: number): boolean {
    try {
      const balance = this.data.cashBalances.find(b => b.currency_code === currencyCode);
      if (balance) {
        balance.amount_in_cash = newAmount;
        this.saveToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error updating cash balance:', error);
      return false;
    }
  }

  addCashMovement(movement: {
    currency_code: string;
    movement_type: 'deposit' | 'withdrawal';
    amount: number;
    employee_id: string;
    notes?: string;
  }): boolean {
    try {
      const movementRecord = {
        movement_id: `mov_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...movement,
        timestamp: new Date().toISOString()
      };

      this.data.cashMovements.push(movementRecord);

      // Update cash balance
      const balance = this.data.cashBalances.find(b => b.currency_code === movement.currency_code);
      if (balance) {
        const multiplier = movement.movement_type === 'deposit' ? 1 : -1;
        balance.amount_in_cash += movement.amount * multiplier;
      }

      this.saveToStorage();
      return true;
    } catch (error) {
      console.error('Error adding cash movement:', error);
      return false;
    }
  }

  getTransactionsByDateRange(startDate: string, endDate: string): Transaction[] {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); // Include the entire end date

      return this.data.transactions.filter(transaction => {
        const transactionDate = new Date(transaction.timestamp);
        return transactionDate >= start && transactionDate <= end;
      });
    } catch (error) {
      console.error('Error getting transactions by date range:', error);
      return [];
    }
  }

  clearAllData(): boolean {
    try {
      this.data = this.getInitialData();
      this.saveToStorage();
      return true;
    } catch (error) {
      console.error('Error clearing data:', error);
      return false;
    }
  }

  exportDatabase(): Uint8Array | null {
    try {
      const dataString = JSON.stringify(this.data);
      return new TextEncoder().encode(dataString);
    } catch (error) {
      console.error('Error exporting database:', error);
      return null;
    }
  }

  importDatabase(data: Uint8Array): boolean {
    try {
      const dataString = new TextDecoder().decode(data);
      const importedData = JSON.parse(dataString);
      
      // Validate data structure
      if (importedData.currencies && importedData.employees && 
          importedData.cashBalances && importedData.transactions) {
        this.data = importedData;
        this.saveToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error importing database:', error);
      return false;
    }
  }
}

// Create singleton instance
export const fallbackDatabase = new FallbackDatabase();