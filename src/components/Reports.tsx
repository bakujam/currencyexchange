import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { 
  CalendarDays, TrendingUp, Wallet, Users, DollarSign, BarChart3, 
  Download, Save, FolderOpen, Trash2, Eye, PiggyBank, CreditCard,
  ArrowUpRight, ArrowDownRight, RefreshCw, Clock, User
} from 'lucide-react';
import { Transaction, Employee } from '../types';

interface ReportsProps {
  transactions: Transaction[];
  employees: Employee[];
}

interface DetailedReport {
  report_id: string;
  date: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  totalTransactions: number;
  totalProfit: number;
  
  // Transaction breakdown by type
  transactionsByType: Record<string, {
    count: number;
    totalAmount: number;
    profit: number;
  }>;
  
  // Exchange specific
  currenciesSold: Record<string, {
    amount: number;
    count: number;
    profit: number;
  }>;
  currenciesBought: Record<string, {
    amount: number;
    count: number;
    profit: number;
  }>;
  
  // Deposits and debts
  clientDeposits: {
    totalDeposited: number;
    totalWithdrawn: number;
    netFlow: number;
    byCurrency: Record<string, { deposited: number; withdrawn: number }>;
  };
  
  clientDebts: {
    totalIssued: number;
    totalPaid: number;
    netFlow: number;
    byCurrency: Record<string, { issued: number; paid: number }>;
  };
  
  // Cash management
  cashManagement: {
    deposited: number;
    withdrawn: number;
    netChange: number;
    byCurrency: Record<string, { deposited: number; withdrawn: number }>;
  };
  
  // Employee stats
  topEmployees: Array<{
    employeeId: string;
    employeeName: string;
    transactionCount: number;
    totalProfit: number;
    byType: Record<string, number>;
  }>;
  
  // Clients
  customerCount: number;
  topCustomers: Array<{
    name: string;
    transactionCount: number;
    totalVolume: number;
  }>;
  
  // Manual rate transactions
  manualRateTransactions: {
    count: number;
    totalAmount: number;
  };
}

interface SavedReport {
  report_id: string;
  name: string;
  dateRange: string;
  createdAt: string;
  data: DetailedReport;
}

export default function Reports({ transactions, employees }: ReportsProps) {
  const [startDate, setStartDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [viewMode, setViewMode] = useState<'current' | 'saved'>('current');
  const [selectedSavedReport, setSelectedSavedReport] = useState<SavedReport | null>(null);

  // Load saved reports from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('savedReports');
    if (stored) {
      setSavedReports(JSON.parse(stored));
    }
  }, []);

  const formatCurrency = (amount: number, currencyCode: string = 'KGS'): string => {
    if (currencyCode === 'KGS') {
      return `${amount.toFixed(2)} сом`;
    }
    return `${currencyCode} ${amount.toFixed(2)}`;
  };

  const formatDateTime = (dateString: string): string => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  const getTransactionTypeName = (type: string): string => {
    const names: Record<string, string> = {
      'exchange': 'Обмен валют',
      'deposit': 'Внесение в кассу',
      'withdrawal': 'Изъятие из кассы',
      'client_deposit': 'Депозит клиента',
      'client_withdrawal': 'Изъятие депозита',
      'debt_issue': 'Выдача долга',
      'debt_payment': 'Погашение долга'
    };
    return names[type] || type;
  };

  const generateDetailedReport = useMemo((): DetailedReport => {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const periodTransactions = transactions.filter(t => {
      const transactionDate = new Date(t.date_time);
      return transactionDate >= start && transactionDate <= end;
    });

    // Initialize tracking objects
    const transactionsByType: Record<string, { count: number; totalAmount: number; profit: number }> = {};
    const currenciesSold: Record<string, { amount: number; count: number; profit: number }> = {};
    const currenciesBought: Record<string, { amount: number; count: number; profit: number }> = {};
    const employeeStats: Record<string, { 
      transactionCount: number; 
      totalProfit: number;
      byType: Record<string, number>;
    }> = {};
    const customerStats: Record<string, { count: number; volume: number }> = {};
    
    const clientDeposits = {
      totalDeposited: 0,
      totalWithdrawn: 0,
      netFlow: 0,
      byCurrency: {} as Record<string, { deposited: number; withdrawn: number }>
    };
    
    const clientDebts = {
      totalIssued: 0,
      totalPaid: 0,
      netFlow: 0,
      byCurrency: {} as Record<string, { issued: number; paid: number }>
    };
    
    const cashManagement = {
      deposited: 0,
      withdrawn: 0,
      netChange: 0,
      byCurrency: {} as Record<string, { deposited: number; withdrawn: number }>
    };

    let totalProfit = 0;
    let manualRateCount = 0;
    let manualRateAmount = 0;

    periodTransactions.forEach(transaction => {
      // Track by type
      if (!transactionsByType[transaction.type]) {
        transactionsByType[transaction.type] = { count: 0, totalAmount: 0, profit: 0 };
      }
      transactionsByType[transaction.type].count++;
      transactionsByType[transaction.type].totalAmount += transaction.from_amount;
      transactionsByType[transaction.type].profit += transaction.fee || 0;

      // Track profit
      const profit = transaction.fee || 0;
      totalProfit += profit;

      // Track manual rate transactions
      if (transaction.manual_rate) {
        manualRateCount++;
        manualRateAmount += transaction.from_amount;
      }

      // Track employee stats
      if (!employeeStats[transaction.employee_id]) {
        employeeStats[transaction.employee_id] = { 
          transactionCount: 0, 
          totalProfit: 0,
          byType: {}
        };
      }
      employeeStats[transaction.employee_id].transactionCount++;
      employeeStats[transaction.employee_id].totalProfit += profit;
      employeeStats[transaction.employee_id].byType[transaction.type] = 
        (employeeStats[transaction.employee_id].byType[transaction.type] || 0) + 1;

      // Track customers
      if (transaction.customer_name) {
        if (!customerStats[transaction.customer_name]) {
          customerStats[transaction.customer_name] = { count: 0, volume: 0 };
        }
        customerStats[transaction.customer_name].count++;
        customerStats[transaction.customer_name].volume += transaction.from_amount;
      }

      // Process by transaction type
      if (transaction.type === 'exchange') {
        // Track currencies sold (what we gave to customer)
        if (!currenciesSold[transaction.to_currency]) {
          currenciesSold[transaction.to_currency] = { amount: 0, count: 0, profit: 0 };
        }
        currenciesSold[transaction.to_currency].amount += transaction.to_amount;
        currenciesSold[transaction.to_currency].count++;
        currenciesSold[transaction.to_currency].profit += profit;

        // Track currencies bought (what customer gave us)
        if (!currenciesBought[transaction.from_currency]) {
          currenciesBought[transaction.from_currency] = { amount: 0, count: 0, profit: 0 };
        }
        currenciesBought[transaction.from_currency].amount += transaction.from_amount;
        currenciesBought[transaction.from_currency].count++;
        currenciesBought[transaction.from_currency].profit += profit;
      } 
      else if (transaction.type === 'client_deposit') {
        clientDeposits.totalDeposited += transaction.from_amount;
        if (!clientDeposits.byCurrency[transaction.from_currency]) {
          clientDeposits.byCurrency[transaction.from_currency] = { deposited: 0, withdrawn: 0 };
        }
        clientDeposits.byCurrency[transaction.from_currency].deposited += transaction.from_amount;
      }
      else if (transaction.type === 'client_withdrawal') {
        clientDeposits.totalWithdrawn += transaction.from_amount;
        if (!clientDeposits.byCurrency[transaction.from_currency]) {
          clientDeposits.byCurrency[transaction.from_currency] = { deposited: 0, withdrawn: 0 };
        }
        clientDeposits.byCurrency[transaction.from_currency].withdrawn += transaction.from_amount;
      }
      else if (transaction.type === 'debt_issue') {
        clientDebts.totalIssued += transaction.from_amount;
        if (!clientDebts.byCurrency[transaction.from_currency]) {
          clientDebts.byCurrency[transaction.from_currency] = { issued: 0, paid: 0 };
        }
        clientDebts.byCurrency[transaction.from_currency].issued += transaction.from_amount;
      }
      else if (transaction.type === 'debt_payment') {
        clientDebts.totalPaid += transaction.from_amount;
        if (!clientDebts.byCurrency[transaction.from_currency]) {
          clientDebts.byCurrency[transaction.from_currency] = { issued: 0, paid: 0 };
        }
        clientDebts.byCurrency[transaction.from_currency].paid += transaction.from_amount;
      }
      else if (transaction.type === 'deposit') {
        cashManagement.deposited += transaction.from_amount;
        if (!cashManagement.byCurrency[transaction.from_currency]) {
          cashManagement.byCurrency[transaction.from_currency] = { deposited: 0, withdrawn: 0 };
        }
        cashManagement.byCurrency[transaction.from_currency].deposited += transaction.from_amount;
      }
      else if (transaction.type === 'withdrawal') {
        cashManagement.withdrawn += transaction.from_amount;
        if (!cashManagement.byCurrency[transaction.from_currency]) {
          cashManagement.byCurrency[transaction.from_currency] = { deposited: 0, withdrawn: 0 };
        }
        cashManagement.byCurrency[transaction.from_currency].withdrawn += transaction.from_amount;
      }
    });

    // Calculate net flows
    clientDeposits.netFlow = clientDeposits.totalDeposited - clientDeposits.totalWithdrawn;
    clientDebts.netFlow = clientDebts.totalPaid - clientDebts.totalIssued;
    cashManagement.netChange = cashManagement.deposited - cashManagement.withdrawn;

    const topEmployees = Object.entries(employeeStats)
      .map(([employeeId, stats]) => ({
        employeeId,
        employeeName: employees.find(e => e.employee_id === employeeId)?.name || 'Unknown',
        transactionCount: stats.transactionCount,
        totalProfit: stats.totalProfit,
        byType: stats.byType,
      }))
      .sort((a, b) => b.totalProfit - a.totalProfit);

    const topCustomers = Object.entries(customerStats)
      .map(([name, stats]) => ({
        name,
        transactionCount: stats.count,
        totalVolume: stats.volume,
      }))
      .sort((a, b) => b.transactionCount - a.transactionCount)
      .slice(0, 10);

    return {
      report_id: `REP_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
      date: new Date().toISOString(),
      startDate,
      endDate,
      createdAt: new Date().toISOString(),
      totalTransactions: periodTransactions.length,
      totalProfit,
      transactionsByType,
      currenciesSold,
      currenciesBought,
      clientDeposits,
      clientDebts,
      cashManagement,
      topEmployees,
      customerCount: Object.keys(customerStats).length,
      topCustomers,
      manualRateTransactions: {
        count: manualRateCount,
        totalAmount: manualRateAmount
      }
    };
  }, [startDate, endDate, transactions, employees]);

  const currentReport = viewMode === 'saved' && selectedSavedReport 
    ? selectedSavedReport.data 
    : generateDetailedReport;

  const saveCurrentReport = () => {
    const reportName = prompt('Введите название отчета:', 
      `Отчет ${startDate === endDate ? startDate : `${startDate} - ${endDate}`}`);
    
    if (!reportName) return;

    const newSavedReport: SavedReport = {
      report_id: generateDetailedReport.report_id,
      name: reportName,
      dateRange: startDate === endDate ? startDate : `${startDate} - ${endDate}`,
      createdAt: new Date().toISOString(),
      data: generateDetailedReport
    };

    const updatedReports = [newSavedReport, ...savedReports];
    setSavedReports(updatedReports);
    localStorage.setItem('savedReports', JSON.stringify(updatedReports));
    
    alert('Отчет успешно сохранен!');
  };

  const deleteSavedReport = (reportId: string) => {
    if (!confirm('Вы уверены, что хотите удалить этот отчет?')) return;
    
    const updatedReports = savedReports.filter(r => r.report_id !== reportId);
    setSavedReports(updatedReports);
    localStorage.setItem('savedReports', JSON.stringify(updatedReports));
    
    if (selectedSavedReport?.report_id === reportId) {
      setSelectedSavedReport(null);
      setViewMode('current');
    }
  };

  const exportToCSV = () => {
    const csvRows: string[] = [];
    const report = currentReport;
    
    // Header
    csvRows.push('ДЕТАЛЬНЫЙ ОТЧЕТ ПО ОБМЕННОМУ ПУНКТУ');
    csvRows.push(`Период: ${report.startDate === report.endDate ? report.startDate : `${report.startDate} - ${report.endDate}`}`);
    csvRows.push(`Создан: ${formatDateTime(report.createdAt)}`);
    csvRows.push('');
    
    // Summary
    csvRows.push('ОБЩАЯ СВОДКА');
    csvRows.push(`Всего транзакций,${report.totalTransactions}`);
    csvRows.push(`Общая прибыль,${report.totalProfit.toFixed(2)} сом`);
    csvRows.push(`Уникальных клиентов,${report.customerCount}`);
    csvRows.push(`Транзакций с ручным курсом,${report.manualRateTransactions.count}`);
    csvRows.push('');
    
    // Transactions by type
    csvRows.push('ТРАНЗАКЦИИ ПО ТИПАМ');
    csvRows.push('Тип,Количество,Общая сумма,Прибыль');
    Object.entries(report.transactionsByType).forEach(([type, data]) => {
      csvRows.push(`${getTransactionTypeName(type)},${data.count},${data.totalAmount.toFixed(2)},${data.profit.toFixed(2)}`);
    });
    csvRows.push('');
    
    // Client deposits
    if (report.clientDeposits.totalDeposited > 0 || report.clientDeposits.totalWithdrawn > 0) {
      csvRows.push('ДЕПОЗИТЫ КЛИЕНТОВ');
      csvRows.push(`Всего принято,${report.clientDeposits.totalDeposited.toFixed(2)}`);
      csvRows.push(`Всего выдано,${report.clientDeposits.totalWithdrawn.toFixed(2)}`);
      csvRows.push(`Чистый поток,${report.clientDeposits.netFlow.toFixed(2)}`);
      csvRows.push('');
    }
    
    // Client debts
    if (report.clientDebts.totalIssued > 0 || report.clientDebts.totalPaid > 0) {
      csvRows.push('ДОЛГИ КЛИЕНТОВ');
      csvRows.push(`Выдано в долг,${report.clientDebts.totalIssued.toFixed(2)}`);
      csvRows.push(`Получено платежей,${report.clientDebts.totalPaid.toFixed(2)}`);
      csvRows.push(`Чистый поток,${report.clientDebts.netFlow.toFixed(2)}`);
      csvRows.push('');
    }
    
    // Employee Performance
    csvRows.push('ПРОИЗВОДИТЕЛЬНОСТЬ СОТРУДНИКОВ');
    csvRows.push('Сотрудник,Транзакции,Общая прибыль (сом)');
    report.topEmployees.forEach((employee) => {
      csvRows.push(`${employee.employeeName},${employee.transactionCount},${employee.totalProfit.toFixed(2)}`);
    });
    csvRows.push('');
    
    // Top customers
    if (report.topCustomers.length > 0) {
      csvRows.push('ТОП КЛИЕНТЫ');
      csvRows.push('Клиент,Транзакции,Общий объем');
      report.topCustomers.forEach((customer) => {
        csvRows.push(`${customer.name},${customer.transactionCount},${customer.totalVolume.toFixed(2)}`);
      });
    }
    
    // Create and download CSV
    const csvContent = csvRows.join('\n');
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const fileName = viewMode === 'saved' && selectedSavedReport
      ? `${selectedSavedReport.name.replace(/\s+/g, '_')}.csv`
      : `отчет_${report.startDate}_${report.endDate}.csv`;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Report Mode Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Детальные отчеты
            </div>
            <div className="flex gap-2">
              {viewMode === 'current' && (
                <>
                  <Button onClick={saveCurrentReport} variant="outline" size="sm">
                    <Save className="h-4 w-4 mr-2" />
                    Сохранить отчет
                  </Button>
                  <Button onClick={exportToCSV} variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Экспорт CSV
                  </Button>
                </>
              )}
              {viewMode === 'saved' && (
                <Button onClick={exportToCSV} variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Экспорт CSV
                </Button>
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'current' | 'saved')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="current">
                <CalendarDays className="h-4 w-4 mr-2" />
                Текущий отчет
              </TabsTrigger>
              <TabsTrigger value="saved">
                <FolderOpen className="h-4 w-4 mr-2" />
                Сохраненные отчеты ({savedReports.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="current" className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Дата начала</Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Дата окончания</Label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    min={startDate}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Быстрый выбор</Label>
                  <Select onValueChange={(value) => {
                    const today = new Date();
                    const todayStr = today.toISOString().split('T')[0];
                    if (value === 'today') {
                      setStartDate(todayStr);
                      setEndDate(todayStr);
                    } else if (value === 'week') {
                      const weekAgo = new Date(today);
                      weekAgo.setDate(weekAgo.getDate() - 7);
                      setStartDate(weekAgo.toISOString().split('T')[0]);
                      setEndDate(todayStr);
                    } else if (value === 'month') {
                      const monthAgo = new Date(today);
                      monthAgo.setMonth(monthAgo.getMonth() - 1);
                      setStartDate(monthAgo.toISOString().split('T')[0]);
                      setEndDate(todayStr);
                    }
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите период" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="today">Сегодня</SelectItem>
                      <SelectItem value="week">Последние 7 дней</SelectItem>
                      <SelectItem value="month">Последние 30 дней</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="saved" className="space-y-4 mt-4">
              {savedReports.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FolderOpen className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Нет сохраненных отчетов</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {savedReports.map(report => (
                    <Card 
                      key={report.report_id}
                      className={`cursor-pointer transition-colors ${
                        selectedSavedReport?.report_id === report.report_id 
                          ? 'border-primary bg-primary/5' 
                          : 'hover:border-primary/50'
                      }`}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-medium">{report.name}</h3>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSavedReport(report.report_id);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                        <div className="text-sm space-y-1">
                          <p className="text-muted-foreground">Период: {report.dateRange}</p>
                          <p className="text-xs text-muted-foreground">
                            Создан: {formatDateTime(report.createdAt)}
                          </p>
                          <p className="text-sm font-medium mt-2">
                            {report.data.totalTransactions} транзакций
                          </p>
                          <p className="text-sm text-green-600">
                            Прибыль: {formatCurrency(report.data.totalProfit)}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full mt-3"
                          onClick={() => setSelectedSavedReport(report)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Просмотреть
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {(viewMode === 'current' || (viewMode === 'saved' && selectedSavedReport)) && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-blue-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Всего транзакций</p>
                    <p className="text-xl font-semibold">{currentReport.totalTransactions}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Общая прибыль</p>
                    <p className="text-xl font-semibold text-green-600">
                      {formatCurrency(currentReport.totalProfit)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-purple-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Уникальных клиентов</p>
                    <p className="text-xl font-semibold">{currentReport.customerCount}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-yellow-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Средняя прибыль</p>
                    <p className="text-xl font-semibold">
                      {currentReport.totalTransactions > 0 
                        ? formatCurrency(currentReport.totalProfit / currentReport.totalTransactions)
                        : formatCurrency(0)
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Breakdown */}
          <Tabs defaultValue="types" className="w-full">
            <TabsList className="grid w-full grid-cols-7">
              <TabsTrigger value="types">По типам</TabsTrigger>
              <TabsTrigger value="currencies">Валюты</TabsTrigger>
              <TabsTrigger value="deposits">Депозиты</TabsTrigger>
              <TabsTrigger value="debts">Долги</TabsTrigger>
              <TabsTrigger value="employees">Сотрудники</TabsTrigger>
              <TabsTrigger value="customers">Клиенты</TabsTrigger>
              <TabsTrigger value="visits">Визиты клиентов</TabsTrigger>
            </TabsList>

            {/* Transactions by Type */}
            <TabsContent value="types">
              <Card>
                <CardHeader>
                  <CardTitle>Транзакции по типам</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Тип транзакции</TableHead>
                        <TableHead>Количество</TableHead>
                        <TableHead>Общая сумма</TableHead>
                        <TableHead>Прибыль</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Object.entries(currentReport.transactionsByType).map(([type, data]) => (
                        <TableRow key={type}>
                          <TableCell>
                            <Badge>{getTransactionTypeName(type)}</Badge>
                          </TableCell>
                          <TableCell>{data.count}</TableCell>
                          <TableCell>{data.totalAmount.toFixed(2)}</TableCell>
                          <TableCell className="text-green-600">
                            {formatCurrency(data.profit)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  
                  {currentReport.manualRateTransactions.count > 0 && (
                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
                      <p className="text-sm">
                        <strong>Транзакций с ручным курсом:</strong> {currentReport.manualRateTransactions.count} 
                        <span className="text-muted-foreground ml-2">
                          (общая сумма: {currentReport.manualRateTransactions.totalAmount.toFixed(2)})
                        </span>
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Currencies */}
            <TabsContent value="currencies">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ArrowDownRight className="h-5 w-5 text-red-500" />
                      Валюты проданные
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {Object.keys(currentReport.currenciesSold).length === 0 ? (
                      <p className="text-center text-muted-foreground py-4">
                        Валюты не продавались
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(currentReport.currenciesSold).map(([currency, data]) => (
                          <div key={currency} className="p-3 border rounded-lg">
                            <div className="flex justify-between items-center mb-2">
                              <Badge variant="destructive">{currency}</Badge>
                              <span className="text-sm text-muted-foreground">{data.count} транзакций</span>
                            </div>
                            <div className="text-sm space-y-1">
                              <div className="flex justify-between">
                                <span>Продано:</span>
                                <span className="font-medium">{formatCurrency(data.amount, currency)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Прибыль:</span>
                                <span className="font-medium text-green-600">
                                  {formatCurrency(data.profit)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ArrowUpRight className="h-5 w-5 text-green-500" />
                      Валюты купленные
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {Object.keys(currentReport.currenciesBought).length === 0 ? (
                      <p className="text-center text-muted-foreground py-4">
                        Валюты не покупались
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(currentReport.currenciesBought).map(([currency, data]) => (
                          <div key={currency} className="p-3 border rounded-lg">
                            <div className="flex justify-between items-center mb-2">
                              <Badge variant="secondary">{currency}</Badge>
                              <span className="text-sm text-muted-foreground">{data.count} транзакций</span>
                            </div>
                            <div className="text-sm space-y-1">
                              <div className="flex justify-between">
                                <span>Получено:</span>
                                <span className="font-medium">{formatCurrency(data.amount, currency)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Прибыль:</span>
                                <span className="font-medium text-green-600">
                                  {formatCurrency(data.profit)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Client Deposits */}
            <TabsContent value="deposits">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PiggyBank className="h-5 w-5" />
                    Анализ депозитов клиентов
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-medium text-green-600 mb-2">Принято депозитов</h3>
                      <p className="text-2xl font-semibold">
                        {formatCurrency(currentReport.clientDeposits.totalDeposited)}
                      </p>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-medium text-red-600 mb-2">Выдано клиентам</h3>
                      <p className="text-2xl font-semibold">
                        {formatCurrency(currentReport.clientDeposits.totalWithdrawn)}
                      </p>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-medium text-blue-600 mb-2">Чистый поток</h3>
                      <p className="text-2xl font-semibold">
                        {formatCurrency(currentReport.clientDeposits.netFlow)}
                      </p>
                    </div>
                  </div>

                  {Object.keys(currentReport.clientDeposits.byCurrency).length > 0 && (
                    <div>
                      <h3 className="font-medium mb-3">По валютам:</h3>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Валюта</TableHead>
                            <TableHead>Принято</TableHead>
                            <TableHead>Выдано</TableHead>
                            <TableHead>Чистый поток</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {Object.entries(currentReport.clientDeposits.byCurrency).map(([currency, data]) => (
                            <TableRow key={currency}>
                              <TableCell><Badge>{currency}</Badge></TableCell>
                              <TableCell className="text-green-600">
                                {formatCurrency(data.deposited, currency)}
                              </TableCell>
                              <TableCell className="text-red-600">
                                {formatCurrency(data.withdrawn, currency)}
                              </TableCell>
                              <TableCell className="font-medium">
                                {formatCurrency(data.deposited - data.withdrawn, currency)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Client Debts */}
            <TabsContent value="debts">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Анализ долгов клиентов
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-medium text-red-600 mb-2">Выдано в долг</h3>
                      <p className="text-2xl font-semibold">
                        {formatCurrency(currentReport.clientDebts.totalIssued)}
                      </p>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-medium text-green-600 mb-2">Получено платежей</h3>
                      <p className="text-2xl font-semibold">
                        {formatCurrency(currentReport.clientDebts.totalPaid)}
                      </p>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-medium text-blue-600 mb-2">Чистый поток</h3>
                      <p className="text-2xl font-semibold">
                        {formatCurrency(currentReport.clientDebts.netFlow)}
                      </p>
                    </div>
                  </div>

                  {Object.keys(currentReport.clientDebts.byCurrency).length > 0 && (
                    <div>
                      <h3 className="font-medium mb-3">По валютам:</h3>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Валюта</TableHead>
                            <TableHead>Выдано</TableHead>
                            <TableHead>Получено</TableHead>
                            <TableHead>Чистый поток</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {Object.entries(currentReport.clientDebts.byCurrency).map(([currency, data]) => (
                            <TableRow key={currency}>
                              <TableCell><Badge>{currency}</Badge></TableCell>
                              <TableCell className="text-red-600">
                                {formatCurrency(data.issued, currency)}
                              </TableCell>
                              <TableCell className="text-green-600">
                                {formatCurrency(data.paid, currency)}
                              </TableCell>
                              <TableCell className="font-medium">
                                {formatCurrency(data.paid - data.issued, currency)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Employees */}
            <TabsContent value="employees">
              <Card>
                <CardHeader>
                  <CardTitle>Производительность сотрудников</CardTitle>
                </CardHeader>
                <CardContent>
                  {currentReport.topEmployees.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4">
                      Нет данных о сотрудниках
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Сотрудник</TableHead>
                          <TableHead>Транзакции</TableHead>
                          <TableHead>Общая прибыль</TableHead>
                          <TableHead>Средняя прибыль</TableHead>
                          <TableHead>Типы операций</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentReport.topEmployees.map((employee, index) => (
                          <TableRow key={employee.employeeId}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {index === 0 && <span className="text-yellow-500">🏆</span>}
                                <span className="font-medium">{employee.employeeName}</span>
                              </div>
                            </TableCell>
                            <TableCell>{employee.transactionCount}</TableCell>
                            <TableCell className="text-green-600 font-medium">
                              {formatCurrency(employee.totalProfit)}
                            </TableCell>
                            <TableCell>
                              {formatCurrency(employee.totalProfit / employee.transactionCount)}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {Object.entries(employee.byType).map(([type, count]) => (
                                  <Badge key={type} variant="outline" className="text-xs">
                                    {getTransactionTypeName(type)}: {count}
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Top Customers */}
            <TabsContent value="customers">
              <Card>
                <CardHeader>
                  <CardTitle>Топ клиенты</CardTitle>
                </CardHeader>
                <CardContent>
                  {currentReport.topCustomers.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4">
                      Нет данных о клиентах
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>№</TableHead>
                          <TableHead>Клиент</TableHead>
                          <TableHead>Транзакции</TableHead>
                          <TableHead>Общий объем</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentReport.topCustomers.map((customer, index) => (
                          <TableRow key={customer.name}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell className="font-medium">{customer.name}</TableCell>
                            <TableCell>{customer.transactionCount}</TableCell>
                            <TableCell>{customer.totalVolume.toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Client Visit History */}
            <TabsContent value="visits">
              <ClientVisitHistory 
                transactions={transactions}
                startDate={currentReport.startDate}
                endDate={currentReport.endDate}
                formatCurrency={formatCurrency}
                formatDateTime={formatDateTime}
                getTransactionTypeName={getTransactionTypeName}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

// Client Visit History Component
interface ClientVisitHistoryProps {
  transactions: Transaction[];
  startDate: string;
  endDate: string;
  formatCurrency: (amount: number, currencyCode?: string) => string;
  formatDateTime: (dateString: string) => string;
  getTransactionTypeName: (type: string) => string;
}

function ClientVisitHistory({ 
  transactions, 
  startDate, 
  endDate,
  formatCurrency,
  formatDateTime,
  getTransactionTypeName
}: ClientVisitHistoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClient, setSelectedClient] = useState<string>('');

  // Filter transactions by date range
  const periodTransactions = useMemo(() => {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    return transactions
      .filter(t => {
        const transactionDate = new Date(t.date_time);
        return transactionDate >= start && transactionDate <= end && t.customer_name;
      })
      .sort((a, b) => new Date(b.date_time).getTime() - new Date(a.date_time).getTime());
  }, [transactions, startDate, endDate]);

  // Get unique clients
  const uniqueClients = useMemo(() => {
    const clients = new Set<string>();
    periodTransactions.forEach(t => {
      if (t.customer_name) clients.add(t.customer_name);
    });
    return Array.from(clients).sort();
  }, [periodTransactions]);

  // Filter transactions by search and selected client
  const filteredTransactions = useMemo(() => {
    return periodTransactions.filter(t => {
      const matchesSearch = !searchQuery || 
        t.customer_name?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesClient = !selectedClient || t.customer_name === selectedClient;
      return matchesSearch && matchesClient;
    });
  }, [periodTransactions, searchQuery, selectedClient]);

  // Group transactions by client
  const clientGroups = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    filteredTransactions.forEach(t => {
      if (t.customer_name) {
        if (!groups[t.customer_name]) {
          groups[t.customer_name] = [];
        }
        groups[t.customer_name].push(t);
      }
    });
    return groups;
  }, [filteredTransactions]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Детальная история визитов клиентов
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Подробная информация о всех визитах клиентов с указанием времени, сумм и операций
          </p>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="space-y-2">
              <Label>Поиск по имени клиента</Label>
              <Input
                placeholder="Введите имя клиента..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Фильтр по клиенту</Label>
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger>
                  <SelectValue placeholder="Все клиенты" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Все клиенты ({uniqueClients.length})</SelectItem>
                  {uniqueClients.map(client => (
                    <SelectItem key={client} value={client}>
                      {client}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-3 border rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">Всего визитов</p>
              <p className="text-2xl font-semibold">{filteredTransactions.length}</p>
            </div>
            <div className="p-3 border rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">Уникальных клиентов</p>
              <p className="text-2xl font-semibold">{Object.keys(clientGroups).length}</p>
            </div>
            <div className="p-3 border rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">Период</p>
              <p className="text-sm font-medium">
                {startDate === endDate ? startDate : `${startDate} - ${endDate}`}
              </p>
            </div>
          </div>

          {/* Client Groups */}
          {Object.keys(clientGroups).length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>Нет данных о визитах клиентов за выбранный период</p>
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(clientGroups).map(([clientName, clientTransactions]) => {
                const totalVolume = clientTransactions.reduce((sum, t) => sum + t.from_amount, 0);
                const totalProfit = clientTransactions.reduce((sum, t) => sum + (t.fee || 0), 0);
                
                return (
                  <Card key={clientName} className="border-2">
                    <CardHeader className="bg-muted/50">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <User className="h-5 w-5 text-primary" />
                            {clientName}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">
                            {clientTransactions.length} визит(ов) за период
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Общий объем</p>
                          <p className="font-semibold">{totalVolume.toFixed(2)}</p>
                          <p className="text-xs text-green-600">Прибыль: {formatCurrency(totalProfit)}</p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Дата и время</TableHead>
                            <TableHead>Тип операции</TableHead>
                            <TableHead>Принес</TableHead>
                            <TableHead>Получил</TableHead>
                            <TableHead>Курс</TableHead>
                            <TableHead>Прибыль</TableHead>
                            <TableHead>Примечания</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {clientTransactions.map(transaction => (
                            <TableRow key={transaction.transaction_id}>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Clock className="h-4 w-4 text-muted-foreground" />
                                  <span className="text-sm">
                                    {formatDateTime(transaction.date_time)}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={
                                  transaction.type === 'exchange' ? 'default' :
                                  transaction.type === 'client_deposit' ? 'secondary' :
                                  transaction.type === 'client_withdrawal' ? 'outline' :
                                  transaction.type === 'debt_issue' ? 'destructive' :
                                  'default'
                                }>
                                  {getTransactionTypeName(transaction.type)}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <ArrowUpRight className="h-3 w-3 text-green-600" />
                                  <span className="font-medium">
                                    {formatCurrency(transaction.from_amount, transaction.from_currency)}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                {transaction.to_currency && transaction.to_amount ? (
                                  <div className="flex items-center gap-1">
                                    <ArrowDownRight className="h-3 w-3 text-blue-600" />
                                    <span className="font-medium">
                                      {formatCurrency(transaction.to_amount, transaction.to_currency)}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  {transaction.manual_rate && (
                                    <Badge variant="outline" className="text-xs bg-yellow-50 mr-1">
                                      ручной
                                    </Badge>
                                  )}
                                  <span className="text-sm">
                                    {transaction.rate ? transaction.rate.toFixed(4) : '—'}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <span className="text-green-600 font-medium">
                                  {transaction.fee ? formatCurrency(transaction.fee) : '—'}
                                </span>
                              </TableCell>
                              <TableCell>
                                {transaction.notes ? (
                                  <span className="text-xs text-muted-foreground">
                                    {transaction.notes}
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                          {/* Client Summary Row */}
                          <TableRow className="bg-muted/30 font-semibold">
                            <TableCell colSpan={2}>ИТОГО за клиента:</TableCell>
                            <TableCell>{totalVolume.toFixed(2)}</TableCell>
                            <TableCell colSpan={2}>
                              {clientTransactions.length} операций
                            </TableCell>
                            <TableCell className="text-green-600">
                              {formatCurrency(totalProfit)}
                            </TableCell>
                            <TableCell></TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Export Button */}
          {filteredTransactions.length > 0 && (
            <div className="mt-6 flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  const csvRows: string[] = [];
                  csvRows.push('ДЕТАЛЬНЫЙ ОТЧЕТ О ВИЗИТАХ КЛИЕНТОВ');
                  csvRows.push(`Период: ${startDate === endDate ? startDate : `${startDate} - ${endDate}`}`);
                  csvRows.push('');
                  csvRows.push('Клиент,Дата и время,Тип операции,Принес,Валюта,Получил,Валюта,Курс,Прибыль,Примечания');
                  
                  filteredTransactions.forEach(t => {
                    csvRows.push(
                      `${t.customer_name},${formatDateTime(t.date_time)},${getTransactionTypeName(t.type)},` +
                      `${t.from_amount},${t.from_currency},${t.to_amount || ''},${t.to_currency || ''},` +
                      `${t.rate || ''},${t.fee || ''},"${t.notes || ''}"`
                    );
                  });
                  
                  const csvContent = csvRows.join('\n');
                  const BOM = '\uFEFF';
                  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `визиты_клиентов_${startDate}_${endDate}.csv`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="h-4 w-4 mr-2" />
                Экспорт визитов в CSV
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
