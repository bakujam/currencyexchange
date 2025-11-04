import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
  Database, 
  Code,
  Play,
  Download,
  FileText,
  CheckCircle,
  Clock
} from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';

export default function DatabaseDemo() {
  const [dbState, dbActions] = useDatabase();
  const [demoResults, setDemoResults] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const addResult = (message: string) => {
    setDemoResults(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
  };

  const runBasicDemo = async () => {
    setIsRunning(true);
    setDemoResults([]);
    
    addResult('🚀 Запуск демонстрации основных операций с базой данных...');
    
    try {
      // 1. Check current data
      addResult(`📊 Текущее состояние: ${dbState.currencies.length} валют, ${dbState.transactions.length} транзакций`);
      
      // 2. Add test transaction
      const testTransaction = {
        transaction_id: `demo_${Date.now()}`,
        customer_name: 'Тестовый клиент',
        from_currency: 'USD',
        to_currency: 'KGS',
        from_amount: 100,
        to_amount: 8620,
        exchange_rate: 86.20,
        profit_amount: 170,
        employee_id: '2',
        timestamp: new Date().toISOString()
      };
      
      addResult('💰 Добавление тестовой транзакции...');
      const success = await dbActions.addTransaction(testTransaction);
      
      if (success) {
        addResult('✅ Транзакция успешно добавлена в базу данных');
        addResult(`📈 Новое количество транзакций: ${dbState.transactions.length + 1}`);
      } else {
        addResult('❌ Ошибка при добавлении транзакции');
      }
      
      // 3. Test data retrieval
      addResult('🔍 Тестирование получения данных по дате...');
      const today = new Date().toISOString().split('T')[0];
      const todayTransactions = dbActions.getTransactionsByDateRange(today, today);
      addResult(`📅 Транзакций за сегодня: ${todayTransactions.length}`);
      
      // 4. Test data export
      addResult('💾 Тестирование экспорта данных...');
      const exportData = dbActions.exportDatabase();
      if (exportData) {
        addResult(`📦 Данные экспортированы: ${exportData.length} байт`);
      }
      
      addResult('🎉 Демонстрация завершена успешно!');
      
    } catch (error) {
      addResult(`❌ Ошибка во время демонстрации: ${error}`);
    }
    
    setIsRunning(false);
  };

  const runPerformanceTest = async () => {
    setIsRunning(true);
    setDemoResults([]);
    
    addResult('⚡ Запуск теста производительности...');
    
    const startTime = performance.now();
    
    // Test multiple operations
    for (let i = 0; i < 10; i++) {
      const testTransaction = {
        transaction_id: `perf_test_${i}_${Date.now()}`,
        customer_name: `Тестовый клиент ${i + 1}`,
        from_currency: 'USD',
        to_currency: 'KGS',
        from_amount: Math.random() * 1000,
        to_amount: Math.random() * 86000,
        exchange_rate: 86.20,
        profit_amount: Math.random() * 100,
        employee_id: '2',
        timestamp: new Date().toISOString()
      };
      
      await dbActions.addTransaction(testTransaction);
      addResult(`✅ Транзакция ${i + 1}/10 добавлена`);
    }
    
    const endTime = performance.now();
    const duration = Math.round(endTime - startTime);
    
    addResult(`⏱️ 10 транзакций обработано за ${duration}мс`);
    addResult(`🚀 Средняя скорость: ${Math.round(duration / 10)}мс на транзакцию`);
    addResult('📊 Производительность localStorage отличная для локальных приложений!');
    
    setIsRunning(false);
  };

  const clearResults = () => {
    setDemoResults([]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Code className="h-6 w-6 text-primary" />
        <div>
          <h1>Демонстрация базы данных</h1>
          <p className="text-muted-foreground">
            Практические примеры работы с localStorage базой данных
          </p>
        </div>
      </div>

      <Tabs defaultValue="basic" className="space-y-6">
        <TabsList className="grid grid-cols-3 w-full max-w-md">
          <TabsTrigger value="basic">Основы</TabsTrigger>
          <TabsTrigger value="performance">Производительность</TabsTrigger>
          <TabsTrigger value="sql">SQL Примеры</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5" />
                Основные операции
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Демонстрация основных операций с базой данных: добавление транзакций, 
                получение данных, экспорт.
              </p>
              
              <div className="flex gap-2">
                <Button 
                  onClick={runBasicDemo} 
                  disabled={isRunning}
                  className="flex items-center gap-2"
                >
                  {isRunning ? <Clock className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  Запустить демо
                </Button>
                <Button variant="outline" onClick={clearResults}>
                  Очистить результаты
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Тест производительности
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Тестирование скорости обработки множественных транзакций в localStorage.
              </p>
              
              <div className="flex gap-2">
                <Button 
                  onClick={runPerformanceTest} 
                  disabled={isRunning}
                  className="flex items-center gap-2"
                >
                  {isRunning ? <Clock className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  Запустить тест
                </Button>
                <Button variant="outline" onClick={clearResults}>
                  Очистить результаты
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sql" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                SQL Примеры
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Примеры SQL запросов, которые были бы использованы в настоящей SQLite базе данных.
              </p>
              
              <div className="space-y-4">
                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Создание таблицы транзакций:</h4>
                  <pre className="text-sm overflow-x-auto">
{`CREATE TABLE transactions (
  transaction_id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  from_currency TEXT NOT NULL,
  to_currency TEXT NOT NULL,
  from_amount REAL NOT NULL,
  to_amount REAL NOT NULL,
  exchange_rate REAL NOT NULL,
  profit_amount REAL NOT NULL,
  employee_id TEXT NOT NULL,
  timestamp TEXT NOT NULL
);`}
                  </pre>
                </div>

                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Получение транзакций за день:</h4>
                  <pre className="text-sm overflow-x-auto">
{`SELECT t.*, e.name as employee_name 
FROM transactions t 
LEFT JOIN employees e ON t.employee_id = e.employee_id 
WHERE DATE(t.timestamp) = DATE('now')
ORDER BY t.timestamp DESC;`}
                  </pre>
                </div>

                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Расчет прибыли по валютам:</h4>
                  <pre className="text-sm overflow-x-auto">
{`SELECT 
  from_currency,
  to_currency,
  COUNT(*) as transaction_count,
  SUM(profit_amount) as total_profit
FROM transactions 
GROUP BY from_currency, to_currency
ORDER BY total_profit DESC;`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Results Section */}
      {demoResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Результаты выполнения
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-black text-green-400 p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto">
              {demoResults.map((result, index) => (
                <div key={index} className="mb-1">
                  {result}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Database State */}
      <Card>
        <CardHeader>
          <CardTitle>Текущее состояние базы данных</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-semibold text-blue-600">{dbState.currencies.length}</div>
              <div className="text-sm text-muted-foreground">Валют</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-semibold text-green-600">{dbState.transactions.length}</div>
              <div className="text-sm text-muted-foreground">Транзакций</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-semibold text-purple-600">{dbState.employees.length}</div>
              <div className="text-sm text-muted-foreground">Сотрудников</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-semibold text-orange-600">{dbState.cashBalances.length}</div>
              <div className="text-sm text-muted-foreground">Валютных касс</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}