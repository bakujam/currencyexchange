import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { Badge } from './components/ui/badge';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { 
  Calculator, 
  Wallet, 
  History, 
  Building2, 
  Settings, 
  BarChart3,
  User,
  LogOut,
  Menu,
  Mail,
  Lock,
  Database,
  Loader2,
  AlertCircle,
  PiggyBank,
  CreditCard
} from 'lucide-react';

// Import our custom components
import ExchangeCalculator from './components/ExchangeCalculator';
import CashManagement from './components/CashManagement';
import TransactionHistory from './components/TransactionHistory';
import Reports from './components/Reports';
import RateManagement from './components/RateManagement';
import DatabaseManagement from './components/DatabaseManagement';
import SQLiteInfo from './components/SQLiteInfo';
import ClientDeposits from './components/ClientDeposits';
import ClientDebts from './components/ClientDebts';

// Import types and database hook
import { Employee, Transaction } from './types';
import { useDatabase } from './hooks/useDatabase';

export default function App() {
  // Database hook
  const [dbState, dbActions] = useDatabase();
  
  // Local state management
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [currentPage, setCurrentPage] = useState<string>('exchange');
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Admin credentials (in real app, this would be handled securely)
  const ADMIN_CREDENTIALS = {
    email: 'admin123@gmail.com',
    code: '1234'
  };

  // Handle exchange transaction
  const handleExchange = async (transaction: Transaction) => {
    const success = await dbActions.addTransaction(transaction);
    if (!success) {
      alert('Ошибка при обработке транзакции');
    }
  };

  // Handle rate updates
  const handleRateUpdate = async (updatedCurrencies: any[]) => {
    const success = await dbActions.updateCurrencyRates(updatedCurrencies);
    if (!success) {
      alert('Ошибка при обновлении курсов валют');
    }
  };

  // Handle adding new currency
  const handleAddCurrency = async (newCurrency: any) => {
    const success = await dbActions.addCurrency(newCurrency);
    if (!success) {
      alert('Ошибка при добавлении новой валюты');
    }
  };

  // Admin login handler
  const handleAdminLogin = () => {
    if (adminEmail === ADMIN_CREDENTIALS.email && adminCode === ADMIN_CREDENTIALS.code) {
      const adminEmployee: Employee = {
        employee_id: '1',
        name: 'Администратор системы',
        role: 'admin',
        created_at: new Date().toISOString()
      };
      setCurrentEmployee(adminEmployee);
      setCurrentPage('reports');
      setShowAdminLogin(false);
      setAdminEmail('');
      setAdminCode('');
    } else {
      alert('Неверный email или код доступа');
    }
  };

  // Menu items based on user role
  const getMenuItems = () => {
    const baseItems = [
      { id: 'exchange', label: 'Обмен валют', icon: Calculator, adminOnly: false },
      { id: 'cash', label: 'Касса', icon: Wallet, adminOnly: false },
      { id: 'history', label: 'История', icon: History, adminOnly: false },
    ];

    const adminItems = [
      { id: 'deposits', label: 'Депозиты клиентов', icon: PiggyBank, adminOnly: true },
      { id: 'debts', label: 'Долги клиентов', icon: CreditCard, adminOnly: true },
      { id: 'reports', label: 'Отчеты', icon: BarChart3, adminOnly: true },
      { id: 'rates', label: 'Управление курсами', icon: Settings, adminOnly: true },
      { id: 'database', label: 'База данных', icon: Database, adminOnly: true },
    ];

    if (currentEmployee?.role === 'admin') {
      return [...baseItems, ...adminItems];
    }
    return baseItems;
  };

  // Render current page content
  const renderPageContent = () => {
    if (!currentEmployee) return null;

    switch (currentPage) {
      case 'exchange':
        return (
          <ExchangeCalculator
            currencies={dbState.currencies}
            cashBalances={dbState.cashBalances}
            currentEmployee={currentEmployee}
            onExchange={handleExchange}
          />
        );
      case 'cash':
        return (
          <CashManagement
            cashBalances={dbState.cashBalances}
            currencies={dbState.currencies}
          />
        );
      case 'history':
        return (
          <TransactionHistory
            transactions={dbState.transactions}
            employees={dbState.employees}
            currentEmployee={currentEmployee}
          />
        );
      case 'reports':
        return (
          <Reports
            transactions={dbState.transactions}
            employees={dbState.employees}
          />
        );
      case 'rates':
        return (
          <RateManagement
            currencies={dbState.currencies}
            currentEmployee={currentEmployee}
            onUpdateRates={handleRateUpdate}
            onAddCurrency={handleAddCurrency}
          />
        );
      case 'database':
        return (
          <DatabaseManagement
            currentEmployee={currentEmployee}
          />
        );
      case 'deposits':
        return (
          <ClientDeposits
            currencies={dbState.currencies}
            currentEmployee={currentEmployee}
            onTransaction={handleExchange}
          />
        );
      case 'debts':
        return (
          <ClientDebts
            currencies={dbState.currencies}
            currentEmployee={currentEmployee}
            onTransaction={handleExchange}
          />
        );
      default:
        return <div>Страница не найдена</div>;
    }
  };

  // Get page title
  const getPageTitle = () => {
    const menuItems = getMenuItems();
    const currentItem = menuItems.find(item => item.id === currentPage);
    return currentItem?.label || 'Обменный пункт';
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-40">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo and Title */}
            <div className="flex items-center gap-3">
              <Building2 className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-xl font-semibold">Обменный пункт валют</h1>
                <p className="text-sm text-muted-foreground">
                  Профессиональная система управления обменом валют
                </p>
              </div>
            </div>

            {/* User Info */}
            <div className="flex items-center gap-4">
              {currentEmployee && (
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-medium">{currentEmployee.name}</p>
                    <Badge variant={currentEmployee.role === 'admin' ? 'destructive' : 'secondary'}>
                      {currentEmployee.role === 'admin' ? 'Администратор' : 'Кассир'}
                    </Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentEmployee(null)}
                    className="hidden sm:flex"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Выйти
                  </Button>
                </div>
              )}
              {/* Mobile menu button */}
              <Button
                variant="outline"
                size="sm"
                className="sm:hidden"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                <Menu className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Database Status */}
      {dbState.error && (
        <div className="bg-destructive/10 border-destructive/20 border-b p-3">
          <div className="max-w-7xl mx-auto flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{dbState.error}</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={dbActions.refreshData}
              className="ml-auto"
            >
              Повторить
            </Button>
          </div>
        </div>
      )}

      {/* Loading Screen */}
      {dbState.isLoading && (
        <div className="flex-1 flex items-center justify-center min-h-[60vh]">
          <div className="text-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
            <div>
              <h3>Инициализация базы данных</h3>
              <p className="text-muted-foreground text-sm">
                Загрузка системы управления валютным обменом...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      {!dbState.isLoading && (
        <div className="flex">
          {/* Sidebar Navigation */}
          {currentEmployee && (
          <nav className={`
            ${isMobileMenuOpen ? 'block' : 'hidden'} sm:block
            w-full sm:w-64 border-r bg-card sm:sticky sm:top-20 sm:h-[calc(100vh-5rem)]
            absolute sm:relative z-30 sm:z-auto
          `}>
            <div className="p-4 space-y-2">
              <h2 className="text-sm font-medium text-muted-foreground mb-4 px-2">
                {getPageTitle()}
              </h2>
              {getMenuItems().map((item) => {
                const Icon = item.icon;
                return (
                  <Button
                    key={item.id}
                    variant={currentPage === item.id ? 'default' : 'ghost'}
                    className="w-full justify-start"
                    onClick={() => {
                      setCurrentPage(item.id);
                      setIsMobileMenuOpen(false);
                    }}
                  >
                    <Icon className="h-4 w-4 mr-3" />
                    {item.label}
                  </Button>
                );
              })}
              
              {/* Mobile logout button */}
              <div className="sm:hidden pt-4 border-t">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    setCurrentEmployee(null);
                    setIsMobileMenuOpen(false);
                  }}
                >
                  <LogOut className="h-4 w-4 mr-3" />
                  Выйти
                </Button>
              </div>
            </div>
          </nav>
        )}

          {/* Main Content Area */}
          <main className="flex-1 p-4 sm:p-6">
            {!currentEmployee ? (
            /* Login Screen */
            <div className="max-w-md mx-auto mt-20">
              {!showAdminLogin ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Вход в систему
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Выберите сотрудника</Label>
                      <Select
                        onValueChange={(value) => {
                          const employee = dbState.employees.find(e => e.employee_id === value);
                          if (employee) {
                            setCurrentEmployee(employee);
                            setCurrentPage('exchange');
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Выберите сотрудника" />
                        </SelectTrigger>
                        <SelectContent>
                          {dbState.employees.map((employee) => (
                            <SelectItem key={employee.employee_id} value={employee.employee_id}>
                              {employee.name} (Кассир)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="pt-4 border-t">
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setShowAdminLogin(true)}
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        Вход для администратора
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Lock className="h-5 w-5" />
                      Вход администратора
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Email администратора</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="email"
                          placeholder="admin123@gmail.com"
                          value={adminEmail}
                          onChange={(e) => setAdminEmail(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Код доступа</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="password"
                          placeholder="Введите код"
                          value={adminCode}
                          onChange={(e) => setAdminCode(e.target.value)}
                          className="pl-10"
                          onKeyPress={(e) => e.key === 'Enter' && handleAdminLogin()}
                        />
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button onClick={handleAdminLogin} className="flex-1">
                        Войти
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowAdminLogin(false);
                          setAdminEmail('');
                          setAdminCode('');
                        }}
                      >
                        Отмена
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Welcome Message */}
              <div className="text-center mt-8">
                <Building2 className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-lg font-semibold mb-2">
                  Добро пожаловать в систему обмена валют
                </h2>
                <p className="text-muted-foreground">
                  Войдите в систему для доступа к функциям обмена валют
                </p>
              </div>
            </div>
          ) : (
              /* Authenticated Content */
              <div className="max-w-7xl mx-auto">
                {renderPageContent()}
              </div>
            )}
          </main>
        </div>
      )}

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && currentEmployee && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 sm:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}