import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { ArrowLeftRight, User, Clock } from 'lucide-react';
import { Currency, CashBalance, Transaction, Employee } from '../types';

interface ExchangeCalculatorProps {
  currencies: Currency[];
  cashBalances: CashBalance[];
  currentEmployee: Employee;
  onExchange: (transaction: Transaction) => void;
}

export default function ExchangeCalculator({
  currencies,
  cashBalances,
  currentEmployee,
  onExchange
}: ExchangeCalculatorProps) {
  const [customerName, setCustomerName] = useState<string>('');
  const [fromCurrency, setFromCurrency] = useState<string>('');
  const [toCurrency, setToCurrency] = useState<string>('');
  const [fromAmount, setFromAmount] = useState<string>('');
  const [manualRate, setManualRate] = useState<string>('');
  const [useManualRate, setUseManualRate] = useState<boolean>(false);
  const [calculatedResult, setCalculatedResult] = useState<{
    toAmount: number;
    rate: number;
    fee: number;
    profit: number;
  } | null>(null);

  const formatCurrency = (amount: number, currencyCode: string): string => {
    if (currencyCode === 'KGS') {
      return `${amount.toFixed(2)} сом`;
    }
    return `${currencyCode} ${amount.toFixed(2)}`;
  };

  const calculateExchange = (
    fromAmount: number,
    fromCurrency: string,
    toCurrency: string
  ): { toAmount: number; rate: number; fee: number; profit: number } => {
    if (fromCurrency === toCurrency) {
      return { toAmount: fromAmount, rate: 1, fee: 0, profit: 0 };
    }

    const fromCurrencyData = currencies.find(c => c.currency_code === fromCurrency);
    const toCurrencyData = currencies.find(c => c.currency_code === toCurrency);

    if (!fromCurrencyData || !toCurrencyData) {
      throw new Error('Currency not found');
    }

    let rate: number;
    let toAmount: number;
    let profit: number = 0;
    
    if (fromCurrency === 'KGS') {
      // Client gives KGS, gets foreign currency (we sell foreign currency)
      rate = toCurrencyData.rate_sell;
      toAmount = fromAmount / rate;
      profit = 0; // Base currency transaction
    } else if (toCurrency === 'KGS') {
      // Client gives foreign currency, gets KGS (we buy foreign currency)
      rate = fromCurrencyData.rate_buy;
      toAmount = fromAmount * rate;
      // Profit is the spread between buy and sell rates
      profit = fromAmount * (fromCurrencyData.rate_sell - fromCurrencyData.rate_buy);
    } else {
      // Exchange between two foreign currencies (via KGS)
      const toKgsAmount = fromAmount * fromCurrencyData.rate_buy;
      rate = fromCurrencyData.rate_buy / toCurrencyData.rate_sell;
      toAmount = toKgsAmount / toCurrencyData.rate_sell;
      // Profit from both currency spreads
      profit = fromAmount * (fromCurrencyData.rate_sell - fromCurrencyData.rate_buy);
    }

    const fee = profit * 0.1; // 10% of profit as fee

    return {
      toAmount: Math.round(toAmount * 100) / 100,
      rate: Math.round(rate * 10000) / 10000,
      fee: Math.round(fee * 100) / 100,
      profit: Math.round(profit * 100) / 100,
    };
  };

  // Real-time calculation with manual rate support
  useEffect(() => {
    if (fromCurrency && toCurrency && fromAmount && parseFloat(fromAmount) > 0) {
      try {
        const amount = parseFloat(fromAmount);
        
        // Use manual rate if enabled and valid
        if (useManualRate && manualRate && parseFloat(manualRate) > 0) {
          const rate = parseFloat(manualRate);
          
          // Calculate toAmount based on manual rate
          let toAmount: number;
          if (fromCurrency === 'KGS') {
            // Client gives KGS, gets foreign currency
            toAmount = amount / rate;
          } else if (toCurrency === 'KGS') {
            // Client gives foreign currency, gets KGS
            toAmount = amount * rate;
          } else {
            // Exchange between two foreign currencies
            // First convert to KGS using manual rate, then to target currency
            const kgsAmount = amount * rate;
            const toCurrencyData = currencies.find(c => c.currency_code === toCurrency);
            if (toCurrencyData) {
              toAmount = kgsAmount / toCurrencyData.rate_sell;
            } else {
              toAmount = 0;
            }
          }
          
          // Calculate profit based on difference from market rate
          const marketResult = calculateExchange(amount, fromCurrency, toCurrency);
          const valueDiff = Math.abs(marketResult.toAmount - toAmount);
          
          // Convert profit to KGS
          let profit: number;
          if (toCurrency === 'KGS') {
            profit = valueDiff;
          } else {
            const toCurrencyData = currencies.find(c => c.currency_code === toCurrency);
            profit = toCurrencyData ? valueDiff * toCurrencyData.rate_sell : 0;
          }
          
          setCalculatedResult({
            toAmount: Math.round(toAmount * 100) / 100,
            rate: Math.round(rate * 10000) / 10000,
            fee: Math.round(profit * 0.1 * 100) / 100,
            profit: Math.round(profit * 100) / 100,
          });
        } else {
          // Use standard market rate calculation
          const result = calculateExchange(amount, fromCurrency, toCurrency);
          setCalculatedResult(result);
        }
      } catch (error) {
        setCalculatedResult(null);
      }
    } else {
      setCalculatedResult(null);
    }
  }, [fromCurrency, toCurrency, fromAmount, currencies, useManualRate, manualRate]);

  const handleExchange = () => {
    if (!calculatedResult || !customerName.trim()) {
      alert('Пожалуйста, заполните все обязательные поля');
      return;
    }

    const fromAmountValue = parseFloat(fromAmount);
    
    // Check if we have enough cash in the target currency
    const toCurrencyBalance = cashBalances.find(b => b.currency_code === toCurrency);
    if (!toCurrencyBalance || toCurrencyBalance.amount_in_cash < calculatedResult.toAmount) {
      alert(`Недостаточно ${toCurrency} в кассе`);
      return;
    }

    // Generate transaction ID
    const transactionId = `TXN_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

    // Create transaction
    const transaction: Transaction = {
      transaction_id: transactionId,
      employee_id: currentEmployee.employee_id,
      customer_name: customerName.trim(),
      from_currency: fromCurrency,
      to_currency: toCurrency,
      from_amount: fromAmountValue,
      to_amount: calculatedResult.toAmount,
      rate: calculatedResult.rate,
      fee: calculatedResult.fee,
      date_time: new Date().toISOString(),
      type: 'exchange',
      manual_rate: useManualRate,
      notes: useManualRate ? `Ручной курс: ${calculatedResult.rate}` : undefined,
    };

    onExchange(transaction);

    // Save values for alert before resetting
    const completedCustomer = customerName;
    const wasManual = useManualRate;
    const resultToAmount = calculatedResult.toAmount;

    // Reset form
    setCustomerName('');
    setFromAmount('');
    setManualRate('');
    setUseManualRate(false);
    setCalculatedResult(null);

    alert(`Обмен завершен для ${completedCustomer}:\\n${formatCurrency(fromAmountValue, fromCurrency)} → ${formatCurrency(resultToAmount, toCurrency)}${wasManual ? ' (ручной курс)' : ''}`);
  };

  const swapCurrencies = () => {
    const temp = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(temp);
  };

  const currentTime = new Date().toLocaleString();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Операция обмена валют
        </CardTitle>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          {currentTime}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Customer Information */}
        <div className="space-y-2">
          <Label>Имя клиента *</Label>
          <Input
            placeholder="Введите имя клиента"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            required
          />
        </div>

        {/* Currency Selection */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Клиент приносит (исходная валюта)</Label>
            <Select value={fromCurrency} onValueChange={setFromCurrency}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите валюту" />
              </SelectTrigger>
              <SelectContent>
                {currencies.map(currency => (
                  <SelectItem key={currency.currency_code} value={currency.currency_code}>
                    {currency.currency_code} - {currency.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fromCurrency && (
              <p className="text-sm text-muted-foreground">
                Курс покупки: {currencies.find(c => c.currency_code === fromCurrency)?.rate_buy.toFixed(4)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Клиент хочет (целевая валюта)</Label>
            <Select value={toCurrency} onValueChange={setToCurrency}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите валюту" />
              </SelectTrigger>
              <SelectContent>
                {currencies.map(currency => (
                  <SelectItem key={currency.currency_code} value={currency.currency_code}>
                    {currency.currency_code} - {currency.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {toCurrency && (
              <p className="text-sm text-muted-foreground">
                Курс продажи: {currencies.find(c => c.currency_code === toCurrency)?.rate_sell.toFixed(4)} | 
                Доступно: {formatCurrency(cashBalances.find(b => b.currency_code === toCurrency)?.amount_in_cash || 0, toCurrency)}
              </p>
            )}
          </div>
        </div>

        {/* Swap Button */}
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={swapCurrencies}
            disabled={!fromCurrency || !toCurrency}
          >
            <ArrowLeftRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Amount Input */}
        <div className="space-y-2">
          <Label>Сумма, которую принес клиент</Label>
          <Input
            type="number"
            step="0.01"
            placeholder="Введите сумму"
            value={fromAmount}
            onChange={(e) => setFromAmount(e.target.value)}
          />
        </div>

        {/* Manual Rate Override */}
        <div className="space-y-2 p-3 border rounded-lg bg-muted/50">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="useManualRate"
              checked={useManualRate}
              onChange={(e) => setUseManualRate(e.target.checked)}
              className="rounded"
            />
            <Label htmlFor="useManualRate" className="cursor-pointer">
              Использовать ручной курс для этого клиента
            </Label>
          </div>
          {useManualRate && (
            <div className="space-y-2">
              <Label>Ручной курс обмена</Label>
              <Input
                type="number"
                step="0.0001"
                placeholder="Введите курс"
                value={manualRate}
                onChange={(e) => setManualRate(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Рыночный курс: {fromCurrency && toCurrency && currencies.find(c => c.currency_code === (fromCurrency === 'KGS' ? toCurrency : fromCurrency))?.rate_sell.toFixed(4)}
              </p>
            </div>
          )}
        </div>

        {/* Calculation Results */}
        {calculatedResult && (
          <div className="space-y-3 p-4 bg-muted rounded-lg">
            <h3 className="font-medium flex items-center gap-2">
              Расчет обмена
              {useManualRate && <span className="text-xs bg-yellow-500 text-white px-2 py-0.5 rounded">РУЧНОЙ КУРС</span>}
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Обменный курс:</span>
                  <span className="font-medium">{calculatedResult.rate.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Клиент получает:</span>
                  <span className="font-medium text-green-600">
                    {formatCurrency(calculatedResult.toAmount, toCurrency)}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Наша прибыль:</span>
                  <span className="font-medium text-blue-600">
                    {formatCurrency(calculatedResult.profit, 'KGS')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Комиссия:</span>
                  <span className="font-medium">
                    {formatCurrency(calculatedResult.fee, 'KGS')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <Button
          onClick={handleExchange}
          disabled={!calculatedResult || !customerName.trim() || !fromAmount}
          className="w-full"
          size="lg"
        >
          Завершить операцию обмена
        </Button>
      </CardContent>
    </Card>
  );
}
