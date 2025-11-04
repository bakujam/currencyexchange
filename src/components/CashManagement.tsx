import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Wallet, TrendingUp, TrendingDown } from 'lucide-react';
import { CashBalance, Currency } from '../types';

interface CashManagementProps {
  cashBalances: CashBalance[];
  currencies: Currency[];
}

export default function CashManagement({ cashBalances, currencies }: CashManagementProps) {
  const formatCurrency = (amount: number, currencyCode: string): string => {
    if (currencyCode === 'KGS') {
      return `${amount.toFixed(2)} сом`;
    }
    return `${currencyCode} ${amount.toFixed(2)}`;
  };

  const getCurrencyInfo = (currencyCode: string) => {
    return currencies.find(c => c.currency_code === currencyCode);
  };

  const getBalanceStatus = (amount: number, currencyCode: string) => {
    // Define minimum required balances
    const minimumBalances: Record<string, number> = {
      'KGS': 100000,  // 100k som
      'USD': 5000,    // $5k
      'EUR': 4000,    // €4k
    };

    const minimum = minimumBalances[currencyCode] || 1000;
    
    if (amount < minimum * 0.2) {
      return { status: 'критический', color: 'text-red-600', icon: TrendingDown };
    } else if (amount < minimum) {
      return { status: 'низкий', color: 'text-yellow-600', icon: TrendingDown };
    } else {
      return { status: 'хороший', color: 'text-green-600', icon: TrendingUp };
    }
  };

  const totalValueInKGS = cashBalances.reduce((total, balance) => {
    const currency = getCurrencyInfo(balance.currency_code);
    if (balance.currency_code === 'KGS') {
      return total + balance.amount_in_cash;
    } else if (currency) {
      // Use buy rate to estimate value
      return total + (balance.amount_in_cash * currency.rate_buy);
    }
    return total;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Обзор кассовых остатков
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <h3 className="font-medium text-blue-700 mb-2">Общая стоимость (расчетная)</h3>
              <p className="text-2xl font-semibold text-blue-900">
                {formatCurrency(totalValueInKGS, 'KGS')}
              </p>
              <p className="text-sm text-blue-600 mt-1">
                Конвертировано в сомы по курсу покупки
              </p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <h3 className="font-medium text-green-700 mb-2">Доступные валюты</h3>
              <p className="text-2xl font-semibold text-green-900">
                {cashBalances.length}
              </p>
              <p className="text-sm text-green-600 mt-1">
                Разных типов валют в наличии
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Individual Currency Balances */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {cashBalances.map((balance) => {
          const currency = getCurrencyInfo(balance.currency_code);
          const balanceStatus = getBalanceStatus(balance.amount_in_cash, balance.currency_code);
          const StatusIcon = balanceStatus.icon;
          
          return (
            <Card key={balance.currency_code}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-medium flex items-center gap-2">
                      {balance.currency_code}
                      {balance.currency_code === 'KGS' && (
                        <Badge variant="secondary" className="text-xs">Базовая</Badge>
                      )}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {currency?.name || 'Неизвестная валюта'}
                    </p>
                  </div>
                  <StatusIcon className={`h-5 w-5 ${balanceStatus.color}`} />
                </div>

                <div className="space-y-2">
                  <div>
                    <p className="text-2xl font-semibold">
                      {formatCurrency(balance.amount_in_cash, balance.currency_code)}
                    </p>
                  </div>

                  {currency && balance.currency_code !== 'KGS' && (
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Курс покупки:</span>
                        <span>{currency.rate_buy.toFixed(4)} сом</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Курс продажи:</span>
                        <span>{currency.rate_sell.toFixed(4)} сом</span>
                      </div>
                      <div className="flex justify-between border-t pt-1">
                        <span className="text-muted-foreground">Стоимость (покупка):</span>
                        <span className="font-medium">
                          {formatCurrency(balance.amount_in_cash * currency.rate_buy, 'KGS')}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="pt-2 border-t">
                    <div className={`text-xs font-medium ${balanceStatus.color}`}>
                      Статус: {balanceStatus.status.toUpperCase()}
                    </div>
                    {balanceStatus.status !== 'хороший' && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {balanceStatus.status === 'критический' 
                          ? 'Критически низкий - требуется немедленное пополнение'
                          : 'Заканчивается - рассмотрите возможность пополнения'
                        }
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Exchange Rate Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Текущие курсы обмена</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currencies.filter(c => c.currency_code !== 'KGS').map(currency => (
              <div key={currency.currency_code} className="p-3 border rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-medium">{currency.currency_code}</h4>
                  <Badge variant="outline">{currency.name}</Badge>
                </div>
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-green-600">Мы покупаем:</span>
                    <span className="font-medium">{currency.rate_buy.toFixed(4)} сом</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-red-600">Мы продаем:</span>
                    <span className="font-medium">{currency.rate_sell.toFixed(4)} сом</span>
                  </div>
                  <div className="flex justify-between border-t pt-1">
                    <span className="text-blue-600">Спред:</span>
                    <span className="font-medium">
                      {((currency.rate_sell - currency.rate_buy) / currency.rate_buy * 100).toFixed(2)}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}