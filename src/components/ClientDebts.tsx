import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { CreditCard, Plus, DollarSign, AlertCircle, CheckCircle, User, History } from 'lucide-react';
import { ClientDebt, DebtPayment, Currency, Employee, Transaction } from '../types';

interface ClientDebtsProps {
  currencies: Currency[];
  currentEmployee: Employee;
  onTransaction: (transaction: Transaction) => void;
}

export default function ClientDebts({ currencies, currentEmployee, onTransaction }: ClientDebtsProps) {
  const [debts, setDebts] = useState<ClientDebt[]>([]);
  const [selectedDebt, setSelectedDebt] = useState<ClientDebt | null>(null);
  
  // New debt form
  const [newClientName, setNewClientName] = useState('');
  const [newCurrency, setNewCurrency] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newNotes, setNewNotes] = useState('');
  
  // Payment form
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Load debts from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('clientDebts');
    if (stored) {
      setDebts(JSON.parse(stored));
    }
  }, []);

  // Save debts to localStorage
  const saveDebts = (updatedDebts: ClientDebt[]) => {
    setDebts(updatedDebts);
    localStorage.setItem('clientDebts', JSON.stringify(updatedDebts));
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

  const handleNewDebt = () => {
    if (!newClientName.trim() || !newCurrency || !newAmount) {
      alert('Пожалуйста, заполните все обязательные поля');
      return;
    }

    const amount = parseFloat(newAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Неверная сумма');
      return;
    }

    const debtId = `DEBT_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const transactionId = `DEBTTXN_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const now = new Date().toISOString();

    const newDebt: ClientDebt = {
      debt_id: debtId,
      client_name: newClientName.trim(),
      currency_code: newCurrency,
      original_amount: amount,
      remaining_amount: amount,
      created_date: now,
      last_updated: now,
      employee_id: currentEmployee.employee_id,
      payments: [],
      notes: newNotes.trim() || undefined,
    };

    // Record debt issue transaction (money given to client)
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
      type: 'debt_issue',
      notes: `Выдан долг: ${newNotes.trim() || 'Без примечаний'}`,
    };

    onTransaction(cashTransaction);
    saveDebts([...debts, newDebt]);

    // Reset form
    setNewClientName('');
    setNewCurrency('');
    setNewAmount('');
    setNewNotes('');

    alert(`Долг для ${newClientName} успешно зарегистрирован`);
  };

  const handlePayment = () => {
    if (!selectedDebt || !paymentAmount) {
      alert('Пожалуйста, введите сумму');
      return;
    }

    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Неверная сумма');
      return;
    }

    if (amount > selectedDebt.remaining_amount) {
      alert(`Сумма превышает остаток долга. Остаток: ${formatCurrency(selectedDebt.remaining_amount, selectedDebt.currency_code)}`);
      return;
    }

    const paymentId = `DEBTPAY_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const transactionId = `DEBTPAYTXN_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const now = new Date().toISOString();

    const payment: DebtPayment = {
      payment_id: paymentId,
      amount,
      date_time: now,
      employee_id: currentEmployee.employee_id,
      notes: paymentNotes.trim() || undefined,
    };

    // Update debt
    const updatedDebt: ClientDebt = {
      ...selectedDebt,
      remaining_amount: selectedDebt.remaining_amount - amount,
      last_updated: now,
      payments: [...selectedDebt.payments, payment],
    };

    // Record debt payment transaction (money received from client)
    const cashTransaction: Transaction = {
      transaction_id: transactionId,
      employee_id: currentEmployee.employee_id,
      customer_name: selectedDebt.client_name,
      from_currency: selectedDebt.currency_code,
      to_currency: selectedDebt.currency_code,
      from_amount: amount,
      to_amount: amount,
      rate: 1,
      fee: 0,
      date_time: now,
      type: 'debt_payment',
      notes: `Погашение долга: ${paymentNotes.trim() || 'Без примечаний'}`,
    };

    onTransaction(cashTransaction);

    const updatedDebts = debts.map(d => 
      d.debt_id === selectedDebt.debt_id ? updatedDebt : d
    );
    saveDebts(updatedDebts);
    setSelectedDebt(updatedDebt);

    // Reset form
    setPaymentAmount('');
    setPaymentNotes('');

    if (updatedDebt.remaining_amount === 0) {
      alert(`Долг полностью погашен!`);
    } else {
      alert(`Платеж принят: ${formatCurrency(amount, selectedDebt.currency_code)}. Остаток: ${formatCurrency(updatedDebt.remaining_amount, selectedDebt.currency_code)}`);
    }
  };

  const getTotalDebtsByCurrency = () => {
    const totals: Record<string, { count: number; amount: number }> = {};
    debts.forEach(debt => {
      if (!totals[debt.currency_code]) {
        totals[debt.currency_code] = { count: 0, amount: 0 };
      }
      if (debt.remaining_amount > 0) {
        totals[debt.currency_code].count++;
        totals[debt.currency_code].amount += debt.remaining_amount;
      }
    });
    return totals;
  };

  const activeDebts = debts.filter(d => d.remaining_amount > 0);
  const paidDebts = debts.filter(d => d.remaining_amount === 0);
  const totals = getTotalDebtsByCurrency();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Долги клиентов
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Учет долгов клиентов. Регистрируйте выданные в долг суммы и отслеживайте погашения.
          </p>
        </CardHeader>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Активных долгов</div>
            <div className="text-2xl font-semibold text-red-600">{activeDebts.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Погашенных долгов</div>
            <div className="text-2xl font-semibold text-green-600">{paidDebts.length}</div>
          </CardContent>
        </Card>
        {Object.entries(totals).map(([currency, data]) => (
          <Card key={currency}>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Долг в {currency}</div>
              <div className="text-2xl font-semibold text-red-600">
                {formatCurrency(data.amount, currency)}
              </div>
              <div className="text-xs text-muted-foreground">{data.count} клиентов</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="new" className="w-full">
        <TabsList>
          <TabsTrigger value="new">Новый долг</TabsTrigger>
          <TabsTrigger value="active">Активные долги</TabsTrigger>
          <TabsTrigger value="paid">Погашенные</TabsTrigger>
        </TabsList>

        {/* New Debt Tab */}
        <TabsContent value="new">
          <Card>
            <CardHeader>
              <CardTitle>Зарегистрировать новый долг</CardTitle>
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
                <Label>Сумма долга *</Label>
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
                  placeholder="Причина выдачи долга, условия возврата и т.д."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                <AlertCircle className="h-4 w-4 inline mr-2" />
                Внимание: Эта сумма будет вычтена из кассы
              </div>

              <Button onClick={handleNewDebt} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Зарегистрировать долг
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Active Debts Tab */}
        <TabsContent value="active" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Debts List */}
            <Card>
              <CardHeader>
                <CardTitle>Список активных долгов</CardTitle>
              </CardHeader>
              <CardContent>
                {activeDebts.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    Активных долгов нет
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeDebts.map(debt => (
                      <div
                        key={debt.debt_id}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedDebt?.debt_id === debt.debt_id
                            ? 'border-primary bg-primary/5'
                            : 'hover:border-primary/50'
                        }`}
                        onClick={() => setSelectedDebt(debt)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <span className="font-medium">{debt.client_name}</span>
                          </div>
                          <Badge variant="destructive">{debt.currency_code}</Badge>
                        </div>
                        <div className="text-sm space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Остаток:</span>
                            <span className="font-medium text-red-600">
                              {formatCurrency(debt.remaining_amount, debt.currency_code)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Изначально:</span>
                            <span>{formatCurrency(debt.original_amount, debt.currency_code)}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Выдан: {formatDateTime(debt.created_date)}
                          </div>
                          {debt.notes && (
                            <div className="text-xs mt-2 p-2 bg-muted rounded">
                              {debt.notes}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Form */}
            <div className="space-y-4">
              {selectedDebt && selectedDebt.remaining_amount > 0 ? (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle>Принять платеж</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-3 bg-muted rounded-lg">
                        <div className="font-medium mb-2">{selectedDebt.client_name}</div>
                        <div className="text-sm space-y-1">
                          <div className="flex justify-between">
                            <span>Валюта:</span>
                            <Badge variant="destructive">{selectedDebt.currency_code}</Badge>
                          </div>
                          <div className="flex justify-between">
                            <span>Остаток долга:</span>
                            <span className="font-medium text-red-600">
                              {formatCurrency(selectedDebt.remaining_amount, selectedDebt.currency_code)}
                            </span>
                          </div>
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Погашено:</span>
                            <span>
                              {formatCurrency(
                                selectedDebt.original_amount - selectedDebt.remaining_amount,
                                selectedDebt.currency_code
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Сумма платежа</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Введите сумму"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setPaymentAmount((selectedDebt.remaining_amount / 2).toFixed(2))}
                          >
                            50%
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setPaymentAmount(selectedDebt.remaining_amount.toFixed(2))}
                          >
                            Полностью
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Примечания</Label>
                        <Textarea
                          placeholder="Дополнительная информация о платеже"
                          value={paymentNotes}
                          onChange={(e) => setPaymentNotes(e.target.value)}
                          rows={2}
                        />
                      </div>

                      <Button
                        onClick={handlePayment}
                        className="w-full"
                        disabled={!paymentAmount}
                      >
                        <DollarSign className="h-4 w-4 mr-2" />
                        Принять платеж
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Payment History */}
                  {selectedDebt.payments.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <History className="h-4 w-4" />
                          История платежей
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {selectedDebt.payments.map(payment => (
                            <div key={payment.payment_id} className="p-2 border rounded text-sm">
                              <div className="flex justify-between items-center mb-1">
                                <div className="flex items-center gap-2">
                                  <CheckCircle className="h-3 w-3 text-green-600" />
                                  <span>Платеж</span>
                                </div>
                                <span className="font-medium text-green-600">
                                  {formatCurrency(payment.amount, selectedDebt.currency_code)}
                                </span>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {formatDateTime(payment.date_time)}
                              </div>
                              {payment.notes && (
                                <div className="text-xs mt-1">{payment.notes}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    {selectedDebt ? 'Долг полностью погашен' : 'Выберите долг для управления'}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Paid Debts Tab */}
        <TabsContent value="paid">
          <Card>
            <CardHeader>
              <CardTitle>Погашенные долги</CardTitle>
            </CardHeader>
            <CardContent>
              {paidDebts.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Погашенных долгов пока нет
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {paidDebts.map(debt => (
                    <div key={debt.debt_id} className="p-4 border rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span className="font-medium">{debt.client_name}</span>
                        </div>
                        <Badge variant="secondary">{debt.currency_code}</Badge>
                      </div>
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Сумма:</span>
                          <span className="font-medium">
                            {formatCurrency(debt.original_amount, debt.currency_code)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Платежей:</span>
                          <span>{debt.payments.length}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Выдан: {formatDateTime(debt.created_date)}
                        </div>
                        <div className="text-xs text-green-600">
                          Погашен: {formatDateTime(debt.last_updated)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
