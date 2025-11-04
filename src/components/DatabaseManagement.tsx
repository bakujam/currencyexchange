import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
  Database, 
  Download, 
  Upload, 
  Trash2, 
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  FileText,
  HardDrive,
  Info
} from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { Employee } from '../types';
import SQLiteInfo from './SQLiteInfo';
import DatabaseDemo from './DatabaseDemo';

interface DatabaseManagementProps {
  currentEmployee: Employee;
}

export default function DatabaseManagement({ currentEmployee }: DatabaseManagementProps) {
  const [dbState, dbActions] = useDatabase();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  // Export database
  const handleExport = () => {
    setIsExporting(true);
    try {
      const data = dbActions.exportDatabase();
      if (data) {
        const blob = new Blob([data], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `currency_exchange_backup_${new Date().toISOString().split('T')[0]}.db`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Export error:', error);
      alert('Ошибка экспорта базы данных');
    } finally {
      setIsExporting(false);
    }
  };

  // Import database
  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const uint8Array = new Uint8Array(arrayBuffer);
        const success = await dbActions.importDatabase(uint8Array);
        
        if (success) {
          alert('База данных успешно импортирована');
        } else {
          alert('Ошибка импорта базы данных');
        }
      } catch (error) {
        console.error('Import error:', error);
        alert('Ошибка импорта базы данных');
      } finally {
        setIsImporting(false);
      }
    };

    reader.readAsArrayBuffer(file);
    event.target.value = ''; // Reset input
  };

  // Clear all data
  const handleClearData = async () => {
    try {
      const success = await dbActions.clearAllData();
      if (success) {
        alert('Все данные успешно очищены');
        setShowConfirmClear(false);
      } else {
        alert('Ошибка очистки данных');
      }
    } catch (error) {
      console.error('Clear data error:', error);
      alert('Ошибка очистки данных');
    }
  };

  // Calculate database statistics
  const getStats = () => {
    return {
      currencies: dbState.currencies.length,
      employees: dbState.employees.length,
      transactions: dbState.transactions.length,
      totalCashValue: dbState.cashBalances.reduce((sum, balance) => {
        const currency = dbState.currencies.find(c => c.currency_code === balance.currency_code);
        if (currency && currency.currency_code !== 'KGS') {
          return sum + (balance.amount_in_cash * currency.rate_sell);
        }
        return sum + balance.amount_in_cash;
      }, 0)
    };
  };

  const stats = getStats();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Database className="h-6 w-6 text-primary" />
        <div>
          <h1>Управление базой данных</h1>
          <p className="text-muted-foreground">
            Резервное копирование, восстановление и информация о SQLite
          </p>
        </div>
      </div>

      <Tabs defaultValue="management" className="space-y-6">
        <TabsList className="grid grid-cols-3 w-[600px]">
          <TabsTrigger value="management" className="flex items-center gap-2">
            <HardDrive className="h-4 w-4" />
            Управление
          </TabsTrigger>
          <TabsTrigger value="demo" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Демонстрация
          </TabsTrigger>
          <TabsTrigger value="info" className="flex items-center gap-2">
            <Info className="h-4 w-4" />
            О SQLite
          </TabsTrigger>
        </TabsList>

        <TabsContent value="management" className="space-y-6">

      {/* Database Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Статус базы данных
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            {dbState.isInitialized ? (
              <>
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span>База данных подключена</span>
                <Badge variant="secondary">Активна</Badge>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                <span>База данных не инициализирована</span>
                <Badge variant="destructive">Ошибка</Badge>
              </>
            )}
          </div>

          {dbState.error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-destructive text-sm">{dbState.error}</p>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t">
            <div className="text-center">
              <div className="text-2xl font-semibold">{stats.currencies}</div>
              <div className="text-sm text-muted-foreground">Валют</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-semibold">{stats.employees}</div>
              <div className="text-sm text-muted-foreground">Сотрудников</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-semibold">{stats.transactions}</div>
              <div className="text-sm text-muted-foreground">Транзакций</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-semibold">
                {stats.totalCashValue.toLocaleString('ru-RU', { maximumFractionDigits: 0 })}
              </div>
              <div className="text-sm text-muted-foreground">Сом в кассе</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Backup Operations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Резервное копирование
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Export */}
            <Button
              onClick={handleExport}
              disabled={isExporting || !dbState.isInitialized}
              className="flex-1"
            >
              {isExporting ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              Экспорт базы данных
            </Button>

            {/* Import */}
            <div className="flex-1">
              <Input
                type="file"
                accept=".db"
                onChange={handleImport}
                disabled={isImporting || !dbState.isInitialized}
                className="hidden"
                id="import-db"
              />
              <Label htmlFor="import-db" className="cursor-pointer">
                <Button
                  variant="outline"
                  disabled={isImporting || !dbState.isInitialized}
                  className="w-full"
                  asChild
                >
                  <span>
                    {isImporting ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4 mr-2" />
                    )}
                    Импорт базы данных
                  </span>
                </Button>
              </Label>
            </div>
          </div>

          <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
            <p><strong>Экспорт:</strong> Создает резервную копию всех данных в файле .db</p>
            <p><strong>Импорт:</strong> Восстанавливает данные из файла резервной копии</p>
          </div>
        </CardContent>
      </Card>

      {/* Data Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Управление данными
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              onClick={dbActions.refreshData}
              variant="outline"
              className="flex-1"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Обновить данные
            </Button>

            {!showConfirmClear ? (
              <Button
                onClick={() => setShowConfirmClear(true)}
                variant="destructive"
                className="flex-1"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Очистить все данные
              </Button>
            ) : (
              <div className="flex-1 space-y-2">
                <p className="text-sm text-destructive">Вы уверены? Это действие нельзя отменить!</p>
                <div className="flex gap-2">
                  <Button
                    onClick={handleClearData}
                    variant="destructive"
                    size="sm"
                  >
                    Да, очистить
                  </Button>
                  <Button
                    onClick={() => setShowConfirmClear(false)}
                    variant="outline"
                    size="sm"
                  >
                    Отмена
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="text-sm text-muted-foreground bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-3 rounded-md">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
              <div>
                <p className="font-medium text-yellow-800 dark:text-yellow-200">Внимание!</p>
                <p className="text-yellow-700 dark:text-yellow-300">
                  Очистка данных удалит все транзакции, но сохранит валюты и сотрудников.
                  Обязательно создайте резервную копию перед очисткой.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Technical Information */}
      <Card>
        <CardHeader>
          <CardTitle>Техническая информация</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Тип базы данных:</span>
            <span>localStorage (Browser)</span>
          </div>
          <div className="flex justify-between">
            <span>Хранилище:</span>
            <span>Браузер (LocalStorage)</span>
          </div>
          <div className="flex justify-between">
            <span>Автосохранение:</span>
            <span>Включено</span>
          </div>
          <div className="flex justify-between">
            <span>Последнее обновление:</span>
            <span>{new Date().toLocaleString('ru-RU')}</span>
          </div>
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="demo">
          <DatabaseDemo />
        </TabsContent>

        <TabsContent value="info">
          <SQLiteInfo />
        </TabsContent>
      </Tabs>
    </div>
  );
}