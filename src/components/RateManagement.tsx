import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { TrendingUp, TrendingDown, Settings, History, Save, AlertTriangle, Download } from 'lucide-react';
import { Currency, Employee } from '../types';

interface RateManagementProps {
  currencies: Currency[];
  currentEmployee: Employee;
  onUpdateRates: (updatedCurrencies: Currency[]) => void;
  onAddCurrency: (newCurrency: Currency) => void;
}

interface RateChange {
  currency_code: string;
  old_buy_rate: number;
  new_buy_rate: number;
  old_sell_rate: number;
  new_sell_rate: number;
  timestamp: string;
  employee_id: string;
}

export default function RateManagement({ 
  currencies, 
  currentEmployee, 
  onUpdateRates,
  onAddCurrency 
}: RateManagementProps) {
  const [editingRates, setEditingRates] = useState<Record<string, {
    rate_buy: string;
    rate_sell: string;
  }>>({});
  const [rateHistory, setRateHistory] = useState<RateChange[]>([]);
  
  // Add new currency state
  const [showAddCurrency, setShowAddCurrency] = useState(false);
  const [newCurrencyCode, setNewCurrencyCode] = useState('');
  const [newCurrencyName, setNewCurrencyName] = useState('');
  const [newBuyRate, setNewBuyRate] = useState('');
  const [newSellRate, setNewSellRate] = useState('');

  const formatCurrency = (amount: number): string => {
    return amount.toFixed(4);
  };

  const formatDateTime = (dateString: string): string => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  // Export to CSV function
  const exportToCSV = () => {
    const csvRows: string[] = [];
    
    // Header
    csvRows.push('Управление курсами валют');
    csvRows.push(`Экспортировано: ${new Date().toLocaleString('ru-RU')}`);
    csvRows.push('');
    
    // Current rates
    csvRows.push('ТЕКУЩИЕ КУРСЫ ВАЛЮТ');
    csvRows.push('Код валюты,Название,Курс покупки (сом),Курс продажи (сом),Спред (%),Прибыль с единицы (сом),Последнее обновление');
    
    currencies.forEach(currency => {
      if (currency.currency_code === 'KGS') {
        csvRows.push(`${currency.currency_code},${currency.name},1.0000,1.0000,0.00,0.0000,Базовая валюта`);
      } else {
        const spread = getSpreadInfo(currency.rate_buy, currency.rate_sell);
        csvRows.push(
          `${currency.currency_code},${currency.name},${currency.rate_buy.toFixed(4)},${currency.rate_sell.toFixed(4)},${spread.percentage.toFixed(2)},${spread.amount.toFixed(4)},${formatDateTime(currency.last_updated || new Date().toISOString())}`
        );
      }
    });
    
    csvRows.push('');
    
    // Rate change history
    if (rateHistory.length > 0) {
      csvRows.push('ИСТОРИЯ ИЗМЕНЕНИЯ КУРСОВ');
      csvRows.push('Дата/Время,Валюта,Старый курс покупки,Новый курс покупки,Изменение (%),Старый курс продажи,Новый курс продажи,Изменение (%),Изменил');
      
      rateHistory.forEach((change) => {
        const buyChange = getRateChange(change.old_buy_rate, change.new_buy_rate);
        const sellChange = getRateChange(change.old_sell_rate, change.new_sell_rate);
        csvRows.push(
          `${formatDateTime(change.timestamp)},${change.currency_code},${change.old_buy_rate.toFixed(4)},${change.new_buy_rate.toFixed(4)},${buyChange.isIncrease ? '+' : '-'}${buyChange.percentage.toFixed(2)},${change.old_sell_rate.toFixed(4)},${change.new_sell_rate.toFixed(4)},${sellChange.isIncrease ? '+' : '-'}${sellChange.percentage.toFixed(2)},${currentEmployee.name}`
        );
      });
    }
    
    // Create and download CSV
    const csvContent = csvRows.join('\n');
    const BOM = '\uFEFF'; // UTF-8 BOM for proper Russian characters in Excel
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `курсы_валют_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRateChange = (currencyCode: string, field: 'rate_buy' | 'rate_sell', value: string) => {
    setEditingRates(prev => ({
      ...prev,
      [currencyCode]: {
        ...prev[currencyCode],
        [field]: value
      }
    }));
  };

  const validateRates = (currencyCode: string): string | null => {
    const editing = editingRates[currencyCode];
    if (!editing) return null;

    const buyRate = parseFloat(editing.rate_buy);
    const sellRate = parseFloat(editing.rate_sell);

    if (isNaN(buyRate) || isNaN(sellRate)) {
      return 'Курсы должны быть числами';
    }

    if (buyRate <= 0 || sellRate <= 0) {
      return 'Курсы должны быть больше 0';
    }

    if (currencyCode !== 'KGS' && buyRate >= sellRate) {
      return 'Курс покупки должен быть меньше курса продажи';
    }

    const spread = sellRate - buyRate;
    const spreadPercentage = (spread / buyRate) * 100;

    if (currencyCode !== 'KGS' && spreadPercentage < 0.1) {
      return 'Спред слишком низкий, рекомендуется минимум 0.1%';
    }

    return null;
  };

  const validateNewCurrency = (): string | null => {
    if (!newCurrencyCode.trim()) return 'Введите код валюты';
    if (!newCurrencyName.trim()) return 'Введите название валюты';
    if (newCurrencyCode.length !== 3) return 'Код валюты должен состоять из 3 символов';
    if (currencies.find(c => c.currency_code === newCurrencyCode.toUpperCase())) {
      return 'Валюта с таким кодом уже существует';
    }
    
    const buyRate = parseFloat(newBuyRate);
    const sellRate = parseFloat(newSellRate);
    
    if (isNaN(buyRate) || isNaN(sellRate)) return 'Курсы должны быть числами';
    if (buyRate <= 0 || sellRate <= 0) return 'Курсы должны быть больше 0';
    if (buyRate >= sellRate) return 'Курс покупки должен быть меньше курса продажи';
    
    return null;
  };

  const handleAddCurrency = () => {
    const validation = validateNewCurrency();
    if (validation) {
      alert(validation);
      return;
    }

    const newCurrency: Currency = {
      currency_code: newCurrencyCode.toUpperCase(),
      name: newCurrencyName,
      rate_buy: parseFloat(newBuyRate),
      rate_sell: parseFloat(newSellRate),
      last_updated: new Date().toISOString(),
    };

    onAddCurrency(newCurrency);
    
    // Reset form
    setNewCurrencyCode('');
    setNewCurrencyName('');
    setNewBuyRate('');
    setNewSellRate('');
    setShowAddCurrency(false);
    
    alert(`Валюта ${newCurrency.currency_code} успешно добавлена`);
  };

  const saveRates = (currencyCode: string) => {
    const validation = validateRates(currencyCode);
    if (validation) {
      alert(validation);
      return;
    }

    const editing = editingRates[currencyCode];
    const oldCurrency = currencies.find(c => c.currency_code === currencyCode);
    
    if (!editing || !oldCurrency) return;

    const newBuyRate = parseFloat(editing.rate_buy);
    const newSellRate = parseFloat(editing.rate_sell);

    // Record rate change history
    const rateChange: RateChange = {
      currency_code: currencyCode,
      old_buy_rate: oldCurrency.rate_buy,
      new_buy_rate: newBuyRate,
      old_sell_rate: oldCurrency.rate_sell,
      new_sell_rate: newSellRate,
      timestamp: new Date().toISOString(),
      employee_id: currentEmployee.employee_id,
    };

    setRateHistory(prev => [rateChange, ...prev]);

    // Update currencies
    const updatedCurrencies = currencies.map(currency => {
      if (currency.currency_code === currencyCode) {
        return {
          ...currency,
          rate_buy: newBuyRate,
          rate_sell: newSellRate,
          last_updated: new Date().toISOString(),
        };
      }
      return currency;
    });

    onUpdateRates(updatedCurrencies);

    // Clear editing state
    setEditingRates(prev => {
      const newState = { ...prev };
      delete newState[currencyCode];
      return newState;
    });

    alert(`Курсы для ${currencyCode} успешно обновлены`);
  };

  const startEditing = (currency: Currency) => {
    setEditingRates(prev => ({
      ...prev,
      [currency.currency_code]: {
        rate_buy: currency.rate_buy.toString(),
        rate_sell: currency.rate_sell.toString(),
      }
    }));
  };

  const cancelEditing = (currencyCode: string) => {
    setEditingRates(prev => {
      const newState = { ...prev };
      delete newState[currencyCode];
      return newState;
    });
  };

  const getRateChange = (oldRate: number, newRate: number): { percentage: number; isIncrease: boolean } => {
    const change = ((newRate - oldRate) / oldRate) * 100;
    return {
      percentage: Math.abs(change),
      isIncrease: change > 0
    };
  };

  const getSpreadInfo = (buyRate: number, sellRate: number) => {
    const spread = sellRate - buyRate;
    const percentage = (spread / buyRate) * 100;
    return {
      amount: spread,
      percentage: percentage
    };
  };

  if (currentEmployee.role !== 'admin') {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Доступ ограничен</h3>
          <p className="text-muted-foreground">Только администраторы могут управлять курсами валют.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Управление курсами валют
            </div>
            <Button onClick={exportToCSV} variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Экспорт CSV
            </Button>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Управляйте курсами обмена валют. Изменения вступают в силу немедленно.
          </p>
        </CardHeader>
      </Card>

      <Tabs defaultValue="current" className="w-full">
        <TabsList>
          <TabsTrigger value="current">Текущие курсы</TabsTrigger>
          <TabsTrigger value="add">Добавить валюту</TabsTrigger>
          <TabsTrigger value="history">История изменений</TabsTrigger>
        </TabsList>

        <TabsContent value="current">
          <Card>
            <CardHeader>
              <CardTitle>Текущие курсы валют</CardTitle>
              <p className="text-sm text-muted-foreground">
                Курс покупки: курс по которому мы покупаем у клиентов | Курс продажи: курс по которому мы продаем клиентам
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {currencies.map(currency => {
                  const isEditing = editingRates[currency.currency_code];
                  const isKGS = currency.currency_code === 'KGS';
                  const validation = isEditing ? validateRates(currency.currency_code) : null;
                  
                  return (
                    <div key={currency.currency_code} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="font-medium flex items-center gap-2">
                            {currency.currency_code} - {currency.name}
                            {isKGS && <Badge variant="secondary">Базовая валюта</Badge>}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Последнее обновление: {formatDateTime(currency.last_updated || new Date().toISOString())}
                          </p>
                        </div>
                        {!isEditing && !isKGS && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEditing(currency)}
                          >
                            Изменить курсы
                          </Button>
                        )}
                      </div>

                      {isKGS ? (
                        <div className="text-center py-4 text-muted-foreground">
                          Базовая валюта - курсы всегда 1.0
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Buy Rate */}
                          <div className="space-y-2">
                            <Label>Курс покупки (мы покупаем)</Label>
                            {isEditing ? (
                              <Input
                                type="number"
                                step="0.0001"
                                value={isEditing.rate_buy}
                                onChange={(e) => handleRateChange(currency.currency_code, 'rate_buy', e.target.value)}
                                placeholder="Курс покупки"
                              />
                            ) : (
                              <div className="p-2 bg-green-50 border rounded">
                                <span className="font-medium text-green-700">
                                  {formatCurrency(currency.rate_buy)} сом
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Sell Rate */}
                          <div className="space-y-2">
                            <Label>Курс продажи (мы продаем)</Label>
                            {isEditing ? (
                              <Input
                                type="number"
                                step="0.0001"
                                value={isEditing.rate_sell}
                                onChange={(e) => handleRateChange(currency.currency_code, 'rate_sell', e.target.value)}
                                placeholder="Курс продажи"
                              />
                            ) : (
                              <div className="p-2 bg-red-50 border rounded">
                                <span className="font-medium text-red-700">
                                  {formatCurrency(currency.rate_sell)} сом
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Spread Info */}
                          <div className="space-y-2">
                            <Label>Спред и прибыль</Label>
                            <div className="p-2 bg-blue-50 border rounded">
                              {isEditing ? (
                                <div className="text-sm">
                                  <div>Предварительный расчет спреда</div>
                                  {!validation && isEditing.rate_buy && isEditing.rate_sell && (
                                    <div className="mt-1">
                                      {getSpreadInfo(parseFloat(isEditing.rate_buy), parseFloat(isEditing.rate_sell)).percentage.toFixed(2)}%
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="text-sm">
                                  <div className="font-medium text-blue-700">
                                    {getSpreadInfo(currency.rate_buy, currency.rate_sell).percentage.toFixed(2)}% спред
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {formatCurrency(getSpreadInfo(currency.rate_buy, currency.rate_sell).amount)} сом прибыли с единицы
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Editing Controls */}
                      {isEditing && (
                        <div className="mt-4 space-y-3">
                          {validation && (
                            <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                              {validation}
                            </div>
                          )}
                          <div className="flex gap-2">
                            <Button
                              onClick={() => saveRates(currency.currency_code)}
                              disabled={!!validation}
                              className="flex items-center gap-1"
                            >
                              <Save className="h-4 w-4" />
                              Сохранить изменения
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => cancelEditing(currency.currency_code)}
                            >
                              Отмена
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="add">
          <Card>
            <CardHeader>
              <CardTitle>Добавить новую валюту</CardTitle>
              <p className="text-sm text-muted-foreground">
                Добавьте новую валюту в систему обменного пункта
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Код валюты *</Label>
                  <Input
                    placeholder="Например: CNY"
                    value={newCurrencyCode}
                    onChange={(e) => setNewCurrencyCode(e.target.value.toUpperCase())}
                    maxLength={3}
                  />
                  <p className="text-xs text-muted-foreground">3 символа (ISO 4217)</p>
                </div>
                
                <div className="space-y-2">
                  <Label>Название валюты *</Label>
                  <Input
                    placeholder="Например: Китайский юань"
                    value={newCurrencyName}
                    onChange={(e) => setNewCurrencyName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Курс покупки (KGS) *</Label>
                  <Input
                    type="number"
                    step="0.0001"
                    placeholder="11.5000"
                    value={newBuyRate}
                    onChange={(e) => setNewBuyRate(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Курс по которому мы покупаем</p>
                </div>
                
                <div className="space-y-2">
                  <Label>Курс продажи (KGS) *</Label>
                  <Input
                    type="number"
                    step="0.0001"
                    placeholder="11.8000"
                    value={newSellRate}
                    onChange={(e) => setNewSellRate(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Курс по которому мы продаем</p>
                </div>
              </div>

              {newBuyRate && newSellRate && !isNaN(parseFloat(newBuyRate)) && !isNaN(parseFloat(newSellRate)) && (
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-medium text-blue-700 mb-2">Предварительный расчет</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Спред:</span>
                      <span className="ml-2 font-medium">
                        {((parseFloat(newSellRate) - parseFloat(newBuyRate)) / parseFloat(newBuyRate) * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Прибыль с 1 единицы:</span>
                      <span className="ml-2 font-medium">
                        {(parseFloat(newSellRate) - parseFloat(newBuyRate)).toFixed(4)} сом
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={handleAddCurrency}
                  disabled={!newCurrencyCode || !newCurrencyName || !newBuyRate || !newSellRate}
                >
                  Добавить валюту
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setNewCurrencyCode('');
                    setNewCurrencyName('');
                    setNewBuyRate('');
                    setNewSellRate('');
                  }}
                >
                  Очистить
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                История изменения курсов
              </CardTitle>
            </CardHeader>
            <CardContent>
              {rateHistory.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Изменений курсов пока не было
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Дата/Время</TableHead>
                      <TableHead>Валюта</TableHead>
                      <TableHead>Изменение курса покупки</TableHead>
                      <TableHead>Изменение курса продажи</TableHead>
                      <TableHead>Изменил</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rateHistory.map((change, index) => {
                      const buyChange = getRateChange(change.old_buy_rate, change.new_buy_rate);
                      const sellChange = getRateChange(change.old_sell_rate, change.new_sell_rate);
                      
                      return (
                        <TableRow key={index}>
                          <TableCell className="text-sm">
                            {formatDateTime(change.timestamp)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{change.currency_code}</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div>{formatCurrency(change.old_buy_rate)} → {formatCurrency(change.new_buy_rate)}</div>
                              <div className={`flex items-center gap-1 ${buyChange.isIncrease ? 'text-red-600' : 'text-green-600'}`}>
                                {buyChange.isIncrease ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                {buyChange.percentage.toFixed(2)}%
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div>{formatCurrency(change.old_sell_rate)} → {formatCurrency(change.new_sell_rate)}</div>
                              <div className={`flex items-center gap-1 ${sellChange.isIncrease ? 'text-red-600' : 'text-green-600'}`}>
                                {sellChange.isIncrease ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                {sellChange.percentage.toFixed(2)}%
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {currentEmployee.name}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}