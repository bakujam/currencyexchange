import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { 
  Database, 
  Server, 
  Globe,
  CheckCircle,
  XCircle,
  Code,
  FileText,
  Zap,
  Shield
} from 'lucide-react';

export default function SQLiteInfo() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Database className="h-6 w-6 text-primary" />
        <div>
          <h1>О базах данных SQLite</h1>
          <p className="text-muted-foreground">
            Понимание SQLite и его применения в веб-приложениях
          </p>
        </div>
      </div>

      {/* What is SQLite */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Что такое SQLite?
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>
            SQLite — это встраиваемая SQL база данных, которая хранит всю базу данных в одном файле. 
            Это самая распространенная база данных в мире, используемая в миллиардах устройств.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                Преимущества SQLite
              </h4>
              <ul className="space-y-1 text-sm text-muted-foreground ml-6">
                <li>• Не требует сервера</li>
                <li>• Нулевая конфигурация</li>
                <li>• Один файл = вся база данных</li>
                <li>• Очень быстрая</li>
                <li>• Поддержка транзакций ACID</li>
                <li>• Кроссплатформенная</li>
                <li>• Открытый исходный код</li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-500" />
                Ограничения
              </h4>
              <ul className="space-y-1 text-sm text-muted-foreground ml-6">
                <li>• Не для высоконагруженных приложений</li>
                <li>• Один писатель одновременно</li>
                <li>• Размер базы до 281 ТБ</li>
                <li>• Нет встроенной репликации</li>
                <li>• Ограниченные типы данных</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Use Cases */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Где используется SQLite?
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <Globe className="h-8 w-8 mx-auto mb-2 text-blue-500" />
              <h4>Веб-браузеры</h4>
              <p className="text-sm text-muted-foreground">
                Chrome, Firefox, Safari используют SQLite для хранения истории, закладок, кэша
              </p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <Server className="h-8 w-8 mx-auto mb-2 text-green-500" />
              <h4>Мобильные приложения</h4>
              <p className="text-sm text-muted-foreground">
                iOS и Android используют SQLite как основную встроенную базу данных
              </p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <FileText className="h-8 w-8 mx-auto mb-2 text-purple-500" />
              <h4>Встроенные системы</h4>
              <p className="text-sm text-muted-foreground">
                IoT устройства, роутеры, телевизоры, автомобили
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Implementation in Browser */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="h-5 w-5" />
            SQLite в браузере
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>
            Для работы SQLite в браузере используется библиотека <code className="bg-muted px-1 rounded">sql.js</code>, 
            которая компилирует SQLite в WebAssembly (WASM).
          </p>

          <div className="space-y-3">
            <h4>Варианты реализации:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="secondary">sql.js + WASM</Badge>
                </div>
                <ul className="text-sm space-y-1">
                  <li>• Полная совместимость с SQLite</li>
                  <li>• Работает в памяти браузера</li>
                  <li>• Сохранение в localStorage/IndexedDB</li>
                  <li>• Требует загрузки WASM файла (~1.5MB)</li>
                </ul>
              </div>

              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline">LocalStorage Fallback</Badge>
                </div>
                <ul className="text-sm space-y-1">
                  <li>• Простая JSON структура данных</li>
                  <li>• Быстрая инициализация</li>
                  <li>• Не требует внешних библиотек</li>
                  <li>• Ограниченные возможности SQL</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Current Implementation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Текущая реализация
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Database className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-900 dark:text-blue-100">
                  LocalStorage База данных (Fallback)
                </h4>
                <p className="text-blue-700 dark:text-blue-300 text-sm mt-1">
                  В данный момент приложение использует fallback реализацию на основе localStorage 
                  для избежания проблем с WASM в браузерной среде. Это обеспечивает стабильную работу 
                  и все необходимые функции базы данных.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <h4>Возможности текущей реализации:</h4>
            <ul className="grid grid-cols-2 gap-1 text-sm">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-3 w-3 text-green-500" />
                Транзакции
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-3 w-3 text-green-500" />
                Экспорт/импорт данных
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-3 w-3 text-green-500" />
                Фильтрация по датам
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-3 w-3 text-green-500" />
                Отчеты и аналитика
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-3 w-3 text-green-500" />
                Управление валютами
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-3 w-3 text-green-500" />
                Движения денежных средств
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Production Considerations */}
      <Card>
        <CardHeader>
          <CardTitle>Рекомендации для продакшена</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <h4 className="font-medium text-yellow-900 dark:text-yellow-100 mb-2">
              Для реального использования рекомендуется:
            </h4>
            <ul className="text-yellow-800 dark:text-yellow-200 text-sm space-y-1">
              <li>• Использовать серверную базу данных (PostgreSQL, MySQL)</li>
              <li>• Настроить API для работы с данными</li>
              <li>• Добавить аутентификацию и авторизацию</li>
              <li>• Реализовать резервное копирование</li>
              <li>• Настроить SSL/HTTPS</li>
              <li>• Добавить логирование и мониторинг</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}