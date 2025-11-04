import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { TrendingUp, Save } from 'lucide-react';
import { Currency, Employee } from '../types';
import { getCurrencies, saveCurrencies } from '../utils/storage';
import { formatDateTime } from '../utils/calculations';
import { toast } from 'sonner@2.0.3';

interface SimpleRateManagementProps {
  currentEmployee: Employee | null;
}

export const SimpleRateManagement: React.FC<SimpleRateManagementProps> = ({ currentEmployee }) => {
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [editingRates, setEditingRates] = useState<Record<string, { buy: string; sell: string }>>({});

  useEffect(() => {
    const loadData = () => {
      setCurrencies(getCurrencies());
    };
    loadData();
  }, []);

  useEffect(() => {
    const initialRates: Record<string, { buy: string; sell: string }> = {};
    currencies.forEach(currency => {
      if (currency.currency_code !== 'KGS') {
        initialRates[currency.currency_code] = {
          buy: currency.rate_buy.toString(),
          sell: currency.rate_sell.toString(),
        };
      }
    });
    setEditingRates(initialRates);
  }, [currencies]);

  const handleRateChange = (currencyCode: string, type: 'buy' | 'sell', value: string) => {
    setEditingRates(prev => ({
      ...prev,
      [currencyCode]: {
        ...prev[currencyCode],
        [type]: value,
      },
    }));
  };

  const handleSaveRates = () => {
    if (!currentEmployee || currentEmployee.role !== 'admin') {
      toast.error('Only administrators can update exchange rates');
      return;
    }

    const updatedCurrencies = currencies.map(currency => {
      if (currency.currency_code === 'KGS') {
        return currency;
      }

      const editedRates = editingRates[currency.currency_code];
      if (!editedRates) return currency;

      const newBuyRate = parseFloat(editedRates.buy);
      const newSellRate = parseFloat(editedRates.sell);

      if (isNaN(newBuyRate) || isNaN(newSellRate) || newBuyRate <= 0 || newSellRate <= 0) {
        toast.error(`Invalid rates for ${currency.currency_code}`);
        return currency;
      }

      if (newBuyRate >= newSellRate) {
        toast.error(`Buy rate must be lower than sell rate for ${currency.currency_code}`);
        return currency;
      }

      return {
        ...currency,
        rate_buy: newBuyRate,
        rate_sell: newSellRate,
        last_updated: new Date().toISOString(),
      };
    });

    saveCurrencies(updatedCurrencies);
    setCurrencies(updatedCurrencies);
    toast.success('Exchange rates updated successfully');
  };

  const calculateSpread = (buyRate: number, sellRate: number): string => {
    const spread = ((sellRate - buyRate) / buyRate * 100).toFixed(2);
    return `${spread}%`;
  };

  const getEditedRate = (currencyCode: string, type: 'buy' | 'sell'): string => {
    return editingRates[currencyCode]?.[type] || '0';
  };

  if (currentEmployee?.role !== 'admin') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Exchange Rate Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">
            Only administrators can access rate management
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Exchange Rate Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Currency</TableHead>
                <TableHead>Buy Rate</TableHead>
                <TableHead>Sell Rate</TableHead>
                <TableHead>Spread</TableHead>
                <TableHead>Last Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currencies
                .filter(currency => currency.currency_code !== 'KGS')
                .map(currency => {
                  const editedBuyRate = parseFloat(getEditedRate(currency.currency_code, 'buy'));
                  const editedSellRate = parseFloat(getEditedRate(currency.currency_code, 'sell'));
                  
                  return (
                    <TableRow key={currency.currency_code}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{currency.currency_code}</div>
                          <div className="text-sm text-muted-foreground">{currency.name}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.0001"
                          value={getEditedRate(currency.currency_code, 'buy')}
                          onChange={(e) => handleRateChange(currency.currency_code, 'buy', e.target.value)}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.0001"
                          value={getEditedRate(currency.currency_code, 'sell')}
                          onChange={(e) => handleRateChange(currency.currency_code, 'sell', e.target.value)}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        {!isNaN(editedBuyRate) && !isNaN(editedSellRate) && editedBuyRate > 0 && editedSellRate > 0
                          ? calculateSpread(editedBuyRate, editedSellRate)
                          : '-'}
                      </TableCell>
                      <TableCell className="text-sm">
                        {formatDateTime(currency.last_updated)}
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSaveRates}>
            <Save className="h-4 w-4 mr-2" />
            Save Rates
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};