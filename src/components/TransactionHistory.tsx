import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { History, Search, Filter, Download, Eye } from 'lucide-react';
import { Transaction, Employee } from '../types';

interface TransactionHistoryProps {
  transactions: Transaction[];
  employees: Employee[];
  currentEmployee: Employee;
}

export default function TransactionHistory({ 
  transactions, 
  employees, 
  currentEmployee 
}: TransactionHistoryProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedEmployee, setSelectedEmployee] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  const formatCurrency = (amount: number, currencyCode: string): string => {
    if (currencyCode === 'KGS') {
      return `${amount.toFixed(2)} сом`;
    }
    return `${currencyCode} ${amount.toFixed(2)}`;
  };

  const formatDateTime = (dateString: string): string => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(transaction => {
      // Search by customer name or transaction ID
      const searchMatch = !searchTerm || 
        transaction.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transaction.transaction_id.toLowerCase().includes(searchTerm.toLowerCase());

      // Employee filter
      const employeeMatch = selectedEmployee === 'all' || 
        transaction.employee_id === selectedEmployee;

      // Type filter
      const typeMatch = selectedType === 'all' || 
        transaction.type === selectedType;

      // Date range filter
      const transactionDate = new Date(transaction.date_time);
      const fromDate = dateFrom ? new Date(dateFrom) : null;
      const toDate = dateTo ? new Date(dateTo + 'T23:59:59') : null;
      
      const dateMatch = (!fromDate || transactionDate >= fromDate) && 
        (!toDate || transactionDate <= toDate);

      // For non-admin users, only show their own transactions
      const accessMatch = currentEmployee.role === 'admin' || 
        transaction.employee_id === currentEmployee.employee_id;

      return searchMatch && employeeMatch && typeMatch && dateMatch && accessMatch;
    });
  }, [transactions, searchTerm, selectedEmployee, selectedType, dateFrom, dateTo, currentEmployee]);

  const sortedTransactions = useMemo(() => {
    return [...filteredTransactions].sort((a, b) => 
      new Date(b.date_time).getTime() - new Date(a.date_time).getTime()
    );
  }, [filteredTransactions]);

  const exportToCSV = () => {
    const headers = [
      'Transaction ID',
      'Date/Time',
      'Employee',
      'Customer',
      'Type',
      'From Currency',
      'From Amount',
      'To Currency',
      'To Amount',
      'Rate',
      'Fee',
      'Profit'
    ];

    const csvData = sortedTransactions.map(transaction => [
      transaction.transaction_id,
      formatDateTime(transaction.date_time),
      employees.find(e => e.employee_id === transaction.employee_id)?.name || 'Unknown',
      transaction.customer_name || 'N/A',
      transaction.type,
      transaction.from_currency,
      transaction.from_amount.toString(),
      transaction.to_currency,
      transaction.to_amount.toString(),
      transaction.rate.toString(),
      transaction.fee.toString(),
      (transaction.fee * 10).toFixed(2) // Approximate profit
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedEmployee('all');
    setSelectedType('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            История транзакций
            <Badge variant="secondary" className="ml-auto">
              {sortedTransactions.length} транзакций
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4" />
            Фильтры
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div className="space-y-2">
              <Label>Поиск</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Имя клиента или ID транзакции"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Employee Filter */}
            {currentEmployee.role === 'admin' && (
              <div className="space-y-2">
                <Label>Сотрудник</Label>
                <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                  <SelectTrigger>
                    <SelectValue placeholder="Все сотрудники" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Все сотрудники</SelectItem>
                    {employees.map(employee => (
                      <SelectItem key={employee.employee_id} value={employee.employee_id}>
                        {employee.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Type Filter */}
            <div className="space-y-2">
              <Label>Тип транзакции</Label>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger>
                  <SelectValue placeholder="Все типы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все типы</SelectItem>
                  <SelectItem value="exchange">Обмен</SelectItem>
                  <SelectItem value="deposit">Внесение</SelectItem>
                  <SelectItem value="withdrawal">Изъятие</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Range */}
            <div className="space-y-2">
              <Label>Диапазон дат</Label>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  placeholder="С"
                />
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  placeholder="По"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={clearFilters}>
              Очистить фильтры
            </Button>
            <Button variant="outline" onClick={exportToCSV} disabled={sortedTransactions.length === 0}>
              <Download className="h-4 w-4 mr-2" />
              Экспорт CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <CardContent className="p-0">
          {sortedTransactions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Транзакции по вашим критериям не найдены
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Дата/Время</TableHead>
                    <TableHead>Клиент</TableHead>
                    {currentEmployee.role === 'admin' && <TableHead>Сотрудник</TableHead>}
                    <TableHead>Тип</TableHead>
                    <TableHead>От</TableHead>
                    <TableHead>До</TableHead>
                    <TableHead>Курс</TableHead>
                    <TableHead>Комиссия/Прибыль</TableHead>
                    <TableHead>Действия</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedTransactions.map(transaction => (
                    <TableRow key={transaction.transaction_id}>
                      <TableCell className="text-sm">
                        {formatDateTime(transaction.date_time)}
                      </TableCell>
                      <TableCell>
                        {transaction.customer_name ? (
                          <div>
                            <div className="font-medium">{transaction.customer_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {transaction.transaction_id.split('_')[2]?.substring(0, 6)}...
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Системная операция</span>
                        )}
                      </TableCell>
                      {currentEmployee.role === 'admin' && (
                        <TableCell>
                          {employees.find(e => e.employee_id === transaction.employee_id)?.name || 'Неизвестно'}
                        </TableCell>
                      )}
                      <TableCell>
                        <Badge variant={
                          transaction.type === 'exchange' ? 'default' :
                          transaction.type === 'deposit' || transaction.type === 'client_deposit' || transaction.type === 'debt_payment' ? 'secondary' : 'destructive'
                        }>
                          {transaction.type === 'exchange' ? 'Обмен' : 
                           transaction.type === 'deposit' ? 'Внесение' :
                           transaction.type === 'withdrawal' ? 'Изъятие' :
                           transaction.type === 'client_deposit' ? 'Депозит' :
                           transaction.type === 'client_withdrawal' ? 'Изъ. депозита' :
                           transaction.type === 'debt_issue' ? 'Выдача долга' :
                           transaction.type === 'debt_payment' ? 'Погашение' : transaction.type}
                        </Badge>
                        {transaction.manual_rate && (
                          <Badge variant="outline" className="ml-1 text-xs">Ручной курс</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {formatCurrency(transaction.from_amount, transaction.from_currency)}
                          </div>
                          <div className="text-xs text-muted-foreground">{transaction.from_currency}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {transaction.type === 'exchange' ? (
                          <div>
                            <div className="font-medium">
                              {formatCurrency(transaction.to_amount, transaction.to_currency)}
                            </div>
                            <div className="text-xs text-muted-foreground">{transaction.to_currency}</div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {transaction.type === 'exchange' ? (
                          <div>
                            <div>{transaction.rate.toFixed(4)}</div>
                            {transaction.manual_rate && (
                              <div className="text-xs text-yellow-600">ручной</div>
                            )}
                          </div>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        {transaction.fee > 0 ? (
                          <div>
                            <div className="text-green-600 font-medium">
                              {formatCurrency(transaction.fee, 'KGS')}
                            </div>
                            <div className="text-xs text-muted-foreground">комиссия</div>
                          </div>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedTransaction(transaction)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transaction Detail Modal */}
      {selectedTransaction && (
        <Card className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>Детали транзакции</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>ID транзакции</Label>
                  <p className="font-mono text-sm">{selectedTransaction.transaction_id}</p>
                </div>
                <div>
                  <Label>Дата и время</Label>
                  <p>{formatDateTime(selectedTransaction.date_time)}</p>
                </div>
                <div>
                  <Label>Имя клиента</Label>
                  <p>{selectedTransaction.customer_name || 'Не указано'}</p>
                </div>
                <div>
                  <Label>Сотрудник</Label>
                  <p>{employees.find(e => e.employee_id === selectedTransaction.employee_id)?.name || 'Неизвестно'}</p>
                </div>
                <div>
                  <Label>Тип транзакции</Label>
                  <div className="flex gap-2">
                    <Badge variant={
                      selectedTransaction.type === 'exchange' ? 'default' :
                      selectedTransaction.type === 'deposit' || selectedTransaction.type === 'client_deposit' || selectedTransaction.type === 'debt_payment' ? 'secondary' : 'destructive'
                    }>
                      {selectedTransaction.type === 'exchange' ? 'Обмен' : 
                       selectedTransaction.type === 'deposit' ? 'Внесение' :
                       selectedTransaction.type === 'withdrawal' ? 'Изъятие' :
                       selectedTransaction.type === 'client_deposit' ? 'Депозит клиента' :
                       selectedTransaction.type === 'client_withdrawal' ? 'Изъятие депозита' :
                       selectedTransaction.type === 'debt_issue' ? 'Выдача долга' :
                       selectedTransaction.type === 'debt_payment' ? 'Погашение долга' : selectedTransaction.type}
                    </Badge>
                    {selectedTransaction.manual_rate && (
                      <Badge variant="outline">Ручной курс</Badge>
                    )}
                  </div>
                </div>
                <div>
                  <Label>Курс обмена</Label>
                  <p>{selectedTransaction.rate.toFixed(4)}</p>
                </div>
                <div>
                  <Label>Валюта и сумма (от)</Label>
                  <p>{formatCurrency(selectedTransaction.from_amount, selectedTransaction.from_currency)}</p>
                </div>
                <div>
                  <Label>Валюта и сумма (до)</Label>
                  <p>{formatCurrency(selectedTransaction.to_amount, selectedTransaction.to_currency)}</p>
                </div>
                <div>
                  <Label>Комиссия</Label>
                  <p className="text-green-600">{formatCurrency(selectedTransaction.fee, 'KGS')}</p>
                </div>
                <div>
                  <Label>Расчетная прибыль</Label>
                  <p className="text-blue-600">{formatCurrency(selectedTransaction.fee * 10, 'KGS')}</p>
                </div>
              </div>
              {selectedTransaction.notes && (
                <div className="col-span-2 p-3 bg-muted rounded">
                  <Label>Примечания</Label>
                  <p className="text-sm mt-1">{selectedTransaction.notes}</p>
                </div>
              )}
              <div className="flex justify-end">
                <Button onClick={() => setSelectedTransaction(null)}>
                  Закрыть
                </Button>
              </div>
            </CardContent>
          </Card>
        </Card>
      )}
    </div>
  );
}