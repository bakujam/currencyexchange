import { Currency, Transaction } from '../types';

export const calculateExchange = (
  fromAmount: number,
  fromCurrency: string,
  toCurrency: string,
  currencies: Currency[]
): { toAmount: number; rate: number; fee: number } => {
  if (fromCurrency === toCurrency) {
    return { toAmount: fromAmount, rate: 1, fee: 0 };
  }

  const fromCurrencyData = currencies.find(c => c.currency_code === fromCurrency);
  const toCurrencyData = currencies.find(c => c.currency_code === toCurrency);

  if (!fromCurrencyData || !toCurrencyData) {
    throw new Error('Currency not found');
  }

  let rate: number;
  let toAmount: number;
  
  // Convert everything to KGS first (base currency), then to target currency
  if (fromCurrency === 'KGS') {
    // Selling foreign currency to client (client gives KGS, gets foreign currency)
    rate = toCurrencyData.rate_sell;
    toAmount = fromAmount / rate;
  } else if (toCurrency === 'KGS') {
    // Buying foreign currency from client (client gives foreign currency, gets KGS)
    rate = fromCurrencyData.rate_buy;
    toAmount = fromAmount * rate;
  } else {
    // Exchange between two foreign currencies (via KGS)
    const toKgsAmount = fromAmount * fromCurrencyData.rate_buy;
    rate = fromCurrencyData.rate_buy / toCurrencyData.rate_sell;
    toAmount = toKgsAmount / toCurrencyData.rate_sell;
  }

  // Calculate fee (spread between buy and sell rates)
  const fee = fromCurrency === 'KGS' 
    ? 0 // No fee when client pays with base currency
    : fromAmount * (fromCurrencyData.rate_sell - fromCurrencyData.rate_buy) / fromCurrencyData.rate_sell;

  return {
    toAmount: Math.round(toAmount * 100) / 100,
    rate: Math.round(rate * 10000) / 10000,
    fee: Math.round(fee * 100) / 100,
  };
};

export const calculateShiftProfit = (transactions: Transaction[]): number => {
  return transactions.reduce((total, transaction) => {
    if (transaction.type === 'exchange') {
      return total + transaction.fee;
    }
    return total;
  }, 0);
};

export const generateTransactionId = (): string => {
  return `TXN_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
};

export const formatCurrency = (amount: number, currencyCode: string): string => {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode === 'KGS' ? 'KGS' : currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  
  if (currencyCode === 'KGS') {
    return `${amount.toFixed(2)} сом`;
  }
  
  return formatter.format(amount);
};

export const formatDateTime = (dateTime: string): string => {
  return new Date(dateTime).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};