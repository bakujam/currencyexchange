import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Textarea } from './ui/textarea';
import { PiggyBank, Plus, Minus, History, User, TrendingUp, TrendingDown } from 'lucide-react';
import { ClientDeposit, ClientDepositTransaction, Currency, Employee, Transaction } from '../types';

interface ClientDepositsProps {
  currencies: Currency[];
  currentEmployee: Employee;
  onTransaction: (transaction: Transaction) => void;
}

export default function ClientDeposits({ currencies, currentEmployee, onTransaction }: ClientDepositsProps) {
  const [deposits, setDeposits] = useState<ClientDeposit[]>([]);
  const [selectedDeposit, setSelectedDeposit] = useState<ClientDeposit | null>(null);
  
  // New deposit form
  const [newClientName, setNewClientName] = useState('');
  const [newCurrency, setNewCurrency] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [notes, setNotes] = useState('');
  
  // Transaction form
  const [transactionAmount, setTransactionAmount] = useState('');
  const [transactionNotes, setTransactionNotes] = useState('');

  // Load deposits from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('clientDeposits');
    if (stored) {
      setDeposits(JSON.parse(stored));
    }
  }, []);

  // Save deposits to localStorage
  const saveDeposits = (updatedDeposits: ClientDeposit[]) => {
    setDeposits(updatedDeposits);
    localStorage.setItem('clientDeposits', JSON.stringify(updatedDeposits));
  };

  const formatCurrency = (amount: number, currencyCode: string): string => {
    if (currencyCode === 'KGS') {
      return `${amount.toFixed(2)} сом`;
    }
    return `${currencyCode} ${amount.toFixed(2)}`;
  };

  const formatDateTime = (dateString: string): string => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  const handleNewDeposit = () => {
    if (!newClientName.trim() || !newCurrency || !newAmount) {
      alert('Пожалуйста, заполните все поля');
      return;
    }

    const amount = parseFloat(newAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Неверная сумма');
      return;
    }

    const depositId = `DEP_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const transactionId = `DEPTXN_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const now = new Date().toISOString();

    const depositTransaction: ClientDepositTransaction = {
      transaction_id: transactionId,
      type: 'deposit',
      amount,
      date_time: now,
      employee_id: currentEmployee.employee_id,
      notes: notes.trim() || undefined,
    };

    const newDeposit: ClientDeposit = {
      deposit_id: depositId,
      client_name: newClientName.trim(),
      currency_code: newCurrency,
      total_amount: amount,
      available_amount: amount,
      created_date: now,
      last_updated: now,
      transactions: [depositTransaction],
    };

    // Add to cash register
    const cashTransaction: Transaction = {
      transaction_id: transactionId,
      employee_id: currentEmployee.employee_id,
      customer_name: newClientName.trim(),
      from_currency: newCurrency,
      to_currency: newCurrency,
      from_amount: amount,
      to_amount: amount,
      rate: 1,
      fee: 0,
      date_time: now,
      type: 'client_deposit',
      notes: `Депозит клиента: ${notes.trim() || 'Без примечаний'}`,
    };

    onTransaction(cashTransaction);
    saveDeposits([...deposits, newDeposit]);

    // Reset form
    setNewClientName('');
    setNewCurrency('');
    setNewAmount('');
    setNotes('');

    alert(`Депозит клиента ${newClientName} успешно создан`);
  };

  const handleWithdrawal = () => {
    if (!selectedDeposit || !transactionAmount) {
      alert('Пожалуйста, введите сумму');
      return;
    }

    const amount = parseFloat(transactionAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Неверная сумма');
      return;
    }

    if (amount > selectedDeposit.available_amount) {
      alert(`Недостаточно средств. Доступно: ${formatCurrency(selectedDeposit.available_amount, selectedDeposit.currency_code)}`);
      return;
    }

    const transactionId = `DEPWD_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const now = new Date().toISOString();

    const depositTransaction: ClientDepositTransaction = {
      transaction_id: transactionId,
      type: 'withdrawal',
      amount,
      date_time: now,
      employee_id: currentEmployee.employee_id,
      notes: transactionNotes.trim() || undefined,
    };

    // Update deposit
    const updatedDeposit: ClientDeposit = {
      ...selectedDeposit,
      available_amount: selectedDeposit.available_amount - amount,
      last_updated: now,
      transactions: [...selectedDeposit.transactions, depositTransaction],
    };

    // Remove from cash register
    const cashTransaction: Transaction = {
      transaction_id: transactionId,
      employee_id: currentEmployee.employee_id,
      customer_name: selectedDeposit.client_name,
      from_currency: selectedDeposit.currency_code,
      to_currency: selectedDeposit.currency_code,
      from_amount: amount,
      to_amount: amount,
      rate: 1,
      fee: 0,
      date_time: now,
      type: 'client_withdrawal',
      notes: `Изъятие депозита: ${transactionNotes.trim() || 'Без примечаний'}`,
    };

    onTransaction(cashTransaction);

    const updatedDeposits = deposits.map(d => 
      d.deposit_id === selectedDeposit.deposit_id ? updatedDeposit : d
    );
    saveDeposits(updatedDeposits);
    setSelectedDeposit(updatedDeposit);

    // Reset form
    setTransactionAmount('');
    setTransactionNotes('');

    alert(`Изъятие завершено: ${formatCurrency(amount, selectedDeposit.currency_code)}`);
  };

  const handleAdditionalDeposit = () => {
    if (!selectedDeposit || !transactionAmount) {
      alert('Пожалуйста, введите сумму');
      return;
    }

    const amount = parseFloat(transactionAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Неверная сумма');
      return;
    }

    const transactionId = `DEPADD_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const now = new Date().toISOString();

    const depositTransaction: ClientDepositTransaction = {
      transaction_id: transactionId,
      type: 'deposit',
      amount,
      date_time: now,
      employee_id: currentEmployee.employee_id,
      notes: transactionNotes.trim() || undefined,
    };

    // Update deposit
    const updatedDeposit: ClientDeposit = {
      ...selectedDeposit,
      total_amount: selectedDeposit.total_amount + amount,
      available_amount: selectedDeposit.available_amount + amount,
      last_updated: now,
      transactions: [...selectedDeposit.transactions, depositTransaction],
    };

    // Add to cash register
    const cashTransaction: Transaction = {
      transaction_id: transactionId,
      employee_id: currentEmployee.employee_id,
      customer_name: selectedDeposit.client_name,
      from_currency: selectedDeposit.currency_code,
      to_currency: selectedDeposit.currency_code,
      from_amount: amount,
      to_amount: amount,
      rate: 1,
      fee: 0,
      date_time: now,
      type: 'client_deposit',
      notes: `Дополнительный депозит: ${transactionNotes.trim() || 'Без примечаний'}`,
    };

    onTransaction(cashTransaction);

    const updatedDeposits = deposits.map(d => 
      d.deposit_id === selectedDeposit.deposit_id ? updatedDeposit : d
    );
    saveDeposits(updatedDeposits);
    setSelectedDeposit(updatedDeposit);

    // Reset form
    setTransactionAmount('');
    setTransactionNotes('');

    alert(`Дополнительный депозит принят: ${formatCurrency(amount, selectedDeposit.currency_code)}`);
  };

  const getTotalDepositsByCurrency = () => {
    const totals: Record<string, number> = {};
    deposits.forEach(deposit => {
      if (!totals[deposit.currency_code]) {
        totals[deposit.currency_code] = 0;
      }
      totals[deposit.currency_code] += deposit.available_amount;
    });
    return totals;
  };

  const totals = getTotalDepositsByCurrency();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5" />
            Депозиты клиентов
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Управление депозитами клиентов. Клиенты могут оставлять деньги на хранение и забирать их позже.
          </p>
        </CardHeader>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Всего депозитов</div>
            <div className="text-2xl font-semibold">{deposits.length}</div>
          </CardContent>
        </Card>
        {Object.entries(totals).map(([currency, amount]) => (
          <Card key={currency}>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Доступно {currency}</div>
              <div className="text-2xl font-semibold">{formatCurrency(amount, currency)}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="new" className="w-full">
        <TabsList>
          <TabsTrigger value="new">Новый депозит</TabsTrigger>
          <TabsTrigger value="manage">Управление депозитами</TabsTrigger>
        </TabsList>

        {/* New Deposit Tab */}
        <TabsContent value="new">
          <Card>
            <CardHeader>
              <CardTitle>Создать новый депозит</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Имя клиента *</Label>
                  <Input
                    placeholder="Введите имя клиента"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Валюта *</Label>
                  <Select value={newCurrency} onValueChange={setNewCurrency}>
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
                </div>
              </div>

              <div className="space-y-2">
                <Label>Сумма *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Введите сумму"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Примечания</Label>
                <Textarea
                  placeholder="Дополнительная информация (необязательно)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>

              <Button onClick={handleNewDeposit} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Создать депозит
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Manage Deposits Tab */}
        <TabsContent value="manage" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Deposits List */}
            <Card>
              <CardHeader>
                <CardTitle>Список депозитов</CardTitle>
              </CardHeader>
              <CardContent>
                {deposits.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    Депозитов пока нет
                  </p>
                ) : (
                  <div className="space-y-2">
                    {deposits.map(deposit => (
                      <div
                        key={deposit.deposit_id}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedDeposit?.deposit_id === deposit.deposit_id
                            ? 'border-primary bg-primary/5'
                            : 'hover:border-primary/50'
                        }`}
                        onClick={() => setSelectedDeposit(deposit)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <span className="font-medium">{deposit.client_name}</span>
                          </div>
                          <Badge>{deposit.currency_code}</Badge>
                        </div>
                        <div className="text-sm space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Доступно:</span>
                            <span className="font-medium text-green-600">
                              {formatCurrency(deposit.available_amount, deposit.currency_code)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Всего:</span>
                            <span>{formatCurrency(deposit.total_amount, deposit.currency_code)}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Создан: {formatDateTime(deposit.created_date)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Deposit Details */}
            <div className="space-y-4">
              {selectedDeposit ? (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle>Операции с депозитом</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-3 bg-muted rounded-lg">
                        <div className="font-medium mb-2">{selectedDeposit.client_name}</div>
                        <div className="text-sm space-y-1">
                          <div className="flex justify-between">
                            <span>Валюта:</span>
                            <Badge>{selectedDeposit.currency_code}</Badge>
                          </div>
                          <div className="flex justify-between">
                            <span>Доступно:</span>
                            <span className="font-medium text-green-600">
                              {formatCurrency(selectedDeposit.available_amount, selectedDeposit.currency_code)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Сумма</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Введите сумму"
                          value={transactionAmount}
                          onChange={(e) => setTransactionAmount(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Примечания</Label>
                        <Textarea
                          placeholder="Дополнительная информация"
                          value={transactionNotes}
                          onChange={(e) => setTransactionNotes(e.target.value)}
                          rows={2}
                        />
                      </div>

                      <div className="flex gap-2">
                        <Button
                          onClick={handleWithdrawal}
                          variant="destructive"
                          className="flex-1"
                          disabled={!transactionAmount || selectedDeposit.available_amount === 0}
                        >
                          <Minus className="h-4 w-4 mr-2" />
                          Изъять
                        </Button>
                        <Button
                          onClick={handleAdditionalDeposit}
                          className="flex-1"
                          disabled={!transactionAmount}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Добавить
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Transaction History */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <History className="h-4 w-4" />
                        История операций
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedDeposit.transactions.map(txn => (
                          <div key={txn.transaction_id} className="p-2 border rounded text-sm">
                            <div className="flex justify-between items-center mb-1">
                              <div className="flex items-center gap-2">
                                {txn.type === 'deposit' ? (
                                  <TrendingUp className="h-3 w-3 text-green-600" />
                                ) : (
                                  <TrendingDown className="h-3 w-3 text-red-600" />
                                )}
                                <span className={txn.type === 'deposit' ? 'text-green-600' : 'text-red-600'}>
                                  {txn.type === 'deposit' ? 'Пополнение' : 'Изъятие'}
                                </span>
                              </div>
                              <span className="font-medium">
                                {formatCurrency(txn.amount, selectedDeposit.currency_code)}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {formatDateTime(txn.date_time)}
                            </div>
                            {txn.notes && (
                              <div className="text-xs mt-1">{txn.notes}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    Выберите депозит для управления
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
