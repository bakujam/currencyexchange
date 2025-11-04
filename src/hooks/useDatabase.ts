import { useState, useEffect, useCallback } from 'react';
import { database } from '../utils/database';
import { Currency, Transaction, CashBalance, Employee } from '../types';

export interface DatabaseState {
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  currencies: Currency[];
  cashBalances: CashBalance[];
  transactions: Transaction[];
  employees: Employee[];
}

export interface DatabaseActions {
  // ВСЕ МЕТОДЫ РАБОТЫ С БД ДОЛЖНЫ ВОЗВРАЩАТЬ PROMISE (АСИНХРОННЫЕ)
  addTransaction: (transaction: Transaction) => Promise<boolean>;
  updateCurrencyRates: (currencies: Currency[]) => Promise<boolean>;
  addCurrency: (currency: Currency) => Promise<boolean>;
  updateCashBalance: (currencyCode: string, newAmount: number) => Promise<boolean>;
  addCashMovement: (movement: {
    currency_code: string;
    movement_type: 'deposit' | 'withdrawal';
    amount: number;
    employee_id: string;
    notes?: string;
  }) => Promise<boolean>;
  // ИСПРАВЛЕНО: Должен быть асинхронным для соответствия SQL-сервису
  getTransactionsByDateRange: (startDate: string, endDate: string) => Promise<Transaction[]>; 
  
  refreshData: () => Promise<void>;
  // ИСПРАВЛЕНО: Должен быть асинхронным
  exportDatabase: () => Promise<Uint8Array | null>; 
  
  importDatabase: (data: Uint8Array) => Promise<boolean>;
  clearAllData: () => Promise<boolean>;
}

export function useDatabase(): [DatabaseState, DatabaseActions] {
  const [state, setState] = useState<DatabaseState>({
    isInitialized: false,
    isLoading: true,
    error: null,
    currencies: [],
    cashBalances: [],
    transactions: [],
    employees: []
  });

  // =========================================================================
  // REFRESH DATA (Исправлено: Удалены Promise.resolve, добавлен await)
  // =========================================================================
  const refreshData = useCallback(async () => {
    try {
      // database.get* уже должны возвращать Promise, т.к. они асинхронны
      const [currencies, cashBalances, transactions, employees] = await Promise.all([
        database.getCurrencies(),
        database.getCashBalances(),
        database.getTransactions(),
        database.getEmployees()
      ]);

      setState(prev => ({
        ...prev,
        currencies,
        cashBalances,
        transactions,
        employees,
        error: null
      }));
    } catch (error) {
      console.error('Error refreshing data:', error);
      setState(prev => ({
        ...prev,
        error: 'Ошибка обновления данных'
      }));
    }
  }, []);

  // Initialize database (ОК, использует refreshData)
  useEffect(() => {
    const initDatabase = async () => {
      try {
        setState(prev => ({ ...prev, isLoading: true, error: null }));
        
        const success = await database.initialize();
        
        if (success) {
          await refreshData();
          setState(prev => ({ 
            ...prev, 
            isInitialized: true, 
            isLoading: false 
          }));
        } else {
          setState(prev => ({ 
            ...prev, 
            error: 'Ошибка инициализации базы данных',
            isLoading: false 
          }));
        }
      } catch (error) {
        console.error('Database initialization error:', error);
        setState(prev => ({ 
          ...prev, 
          error: 'Ошибка подключения к базе данных',
          isLoading: false 
        }));
      }
    };

    initDatabase();
  }, [refreshData]);

  // =========================================================================
  // ACTIONS (Исправлено: Добавлен `await` к вызовам database.*)
  // =========================================================================

  // Add transaction
  const addTransaction = useCallback(async (transaction: Transaction): Promise<boolean> => {
    try {
      // ИСПРАВЛЕНО: Добавлен await
      const success = await database.addTransaction(transaction); 
      if (success) {
        await refreshData();
      }
      return success;
    } catch (error) {
      console.error('Error adding transaction:', error);
      setState(prev => ({
        ...prev,
        error: 'Ошибка добавления транзакции'
      }));
      return false;
    }
  }, [refreshData]);

  // Update currency rates
  const updateCurrencyRates = useCallback(async (currencies: Currency[]): Promise<boolean> => {
    try {
      // ИСПРАВЛЕНО: Добавлен await
      const success = await database.updateCurrencyRates(currencies); 
      if (success) {
        await refreshData();
      }
      return success;
    } catch (error) {
      console.error('Error updating currency rates:', error);
      setState(prev => ({
        ...prev,
        error: 'Ошибка обновления курсов валют'
      }));
      return false;
    }
  }, [refreshData]);

  // Add currency
  const addCurrency = useCallback(async (currency: Currency): Promise<boolean> => {
    try {
      // ИСПРАВЛЕНО: Добавлен await
      const success = await database.addCurrency(currency); 
      if (success) {
        await refreshData();
      }
      return success;
    } catch (error) {
      console.error('Error adding currency:', error);
      setState(prev => ({
        ...prev,
        error: 'Ошибка добавления валюты'
      }));
      return false;
    }
  }, [refreshData]);

  // Update cash balance
  const updateCashBalance = useCallback(async (currencyCode: string, newAmount: number): Promise<boolean> => {
    try {
      // ИСПРАВЛЕНО: Добавлен await
      const success = await database.updateCashBalance(currencyCode, newAmount); 
      if (success) {
        await refreshData();
      }
      return success;
    } catch (error) {
      console.error('Error updating cash balance:', error);
      setState(prev => ({
        ...prev,
        error: 'Ошибка обновления остатка в кассе'
      }));
      return false;
    }
  }, [refreshData]);

  // Add cash movement
  const addCashMovement = useCallback(async (movement: {
    currency_code: string;
    movement_type: 'deposit' | 'withdrawal';
    amount: number;
    employee_id: string;
    notes?: string;
  }): Promise<boolean> => {
    try {
      // ИСПРАВЛЕНО: Добавлен await
      const success = await database.addCashMovement(movement); 
      if (success) {
        await refreshData();
      }
      return success;
    } catch (error) {
      console.error('Error adding cash movement:', error);
      setState(prev => ({
        ...prev,
        error: 'Ошибка записи движения денежных средств'
      }));
      return false;
    }
  }, [refreshData]);

  // Get transactions by date range
  // ИСПРАВЛЕНО: Сделан async и возвращает Promise<Transaction[]>
  const getTransactionsByDateRange = useCallback(async (startDate: string, endDate: string): Promise<Transaction[]> => {
    try {
      // ИСПРАВЛЕНО: Добавлен await
      return await database.getTransactionsByDateRange(startDate, endDate);
    } catch (error) {
      console.error('Error getting transactions by date range:', error);
      return [];
    }
  }, []);

  // Export database
  // ИСПРАВЛЕНО: Сделан async и возвращает Promise<Uint8Array | null>
  const exportDatabase = useCallback(async (): Promise<Uint8Array | null> => {
    try {
      // ИСПРАВЛЕНО: Добавлен await
      return await database.exportDatabase();
    } catch (error) {
      console.error('Error exporting database:', error);
      setState(prev => ({
        ...prev,
        error: 'Ошибка экспорта базы данных'
      }));
      return null;
    }
  }, []);

  // Import database
  const importDatabase = useCallback(async (data: Uint8Array): Promise<boolean> => {
    try {
      // ИСПРАВЛЕНО: Добавлен await
      const success = await database.importDatabase(data);
      if (success) {
        await refreshData();
      }
      return success;
    } catch (error) {
      console.error('Error importing database:', error);
      setState(prev => ({
        ...prev,
        error: 'Ошибка импорта базы данных'
      }));
      return false;
    }
  }, [refreshData]);

  // Clear all data
  const clearAllData = useCallback(async (): Promise<boolean> => {
    try {
      // ИСПРАВЛЕНО: Добавлен await
      const success = await database.clearAllData();
      if (success) {
        await refreshData();
      }
      return success;
    } catch (error) {
      console.error('Error clearing data:', error);
      setState(prev => ({
        ...prev,
        error: 'Ошибка очистки данных'
      }));
      return false;
    }
  }, [refreshData]);

  const actions: DatabaseActions = {
    addTransaction,
    updateCurrencyRates,
    addCurrency,
    updateCashBalance,
    addCashMovement,
    getTransactionsByDateRange,
    refreshData,
    exportDatabase,
    importDatabase,
    clearAllData
  };

  return [state, actions];
}