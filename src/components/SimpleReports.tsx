import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { FileBarChart, Download, Calendar, DollarSign } from 'lucide-react';
import { Transaction, CashBalance, Currency, Employee } from '../types';
import { getTransactions, getCashBalances, getCurrencies, getEmployees } from '../utils/storage';
import { calculateShiftProfit, formatCurrency, formatDateTime } from '../utils/calculations';

interface SimpleReportsProps {
  refreshTrigger?: number;
}

export const SimpleReports: React.FC<SimpleReportsProps> = ({ refreshTrigger }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cashBalances, setCashBalances] = useState<CashBalance[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const loadData = () => {
      setTransactions(getTransactions());
      setCashBalances(getCashBalances());
      setCurrencies(getCurrencies());
      setEmployees(getEmployees());
    };

    loadData();
  }, [refreshTrigger]);

  const getDailyTransactions = (date: string): Transaction[] => {
    const targetDate = new Date(date);
    return transactions.filter(t => {
      const transactionDate = new Date(t.date_time);
      return transactionDate.toDateString() === targetDate.toDateString();
    });
  };

  const dailyTransactions = getDailyTransactions(selectedDate);
  const dailyProfit = calculateShiftProfit(dailyTransactions);
  const totalProfit = calculateShiftProfit(transactions);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileBarChart className="h-5 w-5" />
          Reports & Analytics
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="daily">Daily Report</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Transactions</p>
                      <p className="text-2xl font-bold">{transactions.length}</p>
                    </div>
                    <Calendar className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Profit</p>
                      <p className="text-2xl font-bold">{formatCurrency(totalProfit, 'KGS')}</p>
                    </div>
                    <DollarSign className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Today's Transactions</p>
                      <p className="text-2xl font-bold">{getDailyTransactions(new Date().toISOString().split('T')[0]).length}</p>
                    </div>
                    <FileBarChart className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Current Cash Balances</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {cashBalances.map(balance => (
                    <div key={balance.currency_code} className="flex justify-between items-center p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{balance.currency_code}</p>
                        <p className="text-sm text-muted-foreground">
                          {currencies.find(c => c.currency_code === balance.currency_code)?.name}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatCurrency(balance.amount_in_cash, balance.currency_code)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="daily" className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="space-y-2">
                <Label htmlFor="report-date">Select Date</Label>
                <Input
                  id="report-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-40"
                />
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Daily Summary - {new Date(selectedDate).toLocaleDateString()}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Transactions</p>
                    <p className="text-xl font-medium">{dailyTransactions.length}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Daily Profit</p>
                    <p className="text-xl font-medium">{formatCurrency(dailyProfit, 'KGS')}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-medium">Transaction Breakdown</h4>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Exchanges:</span>
                      <span className="ml-2 font-medium">{dailyTransactions.filter(t => t.type === 'exchange').length}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Deposits:</span>
                      <span className="ml-2 font-medium">{dailyTransactions.filter(t => t.type === 'deposit').length}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Withdrawals:</span>
                      <span className="ml-2 font-medium">{dailyTransactions.filter(t => t.type === 'withdrawal').length}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};