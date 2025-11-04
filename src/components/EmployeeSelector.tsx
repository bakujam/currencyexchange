import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { User, LogIn, LogOut } from 'lucide-react';
import { Employee } from '../types';
import { getEmployees, getCurrentEmployee, setCurrentEmployee } from '../utils/storage';

interface EmployeeSelectorProps {
  currentEmployee: Employee | null;
  onEmployeeChange: (employee: Employee | null) => void;
}

export const EmployeeSelector: React.FC<EmployeeSelectorProps> = ({
  currentEmployee,
  onEmployeeChange,
}) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');

  useEffect(() => {
    setEmployees(getEmployees());
  }, []);

  const handleLogin = () => {
    if (!selectedEmployeeId) return;
    
    const employee = employees.find(e => e.employee_id === selectedEmployeeId);
    if (employee) {
      setCurrentEmployee(employee);
      onEmployeeChange(employee);
    }
  };

  const handleLogout = () => {
    setCurrentEmployee(null);
    onEmployeeChange(null);
    setSelectedEmployeeId('');
  };

  const getRoleColor = (role: string) => {
    return role === 'admin' ? 'destructive' : 'secondary';
  };

  if (currentEmployee) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Current Session
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div>
                <p className="font-medium">{currentEmployee.name}</p>
                <Badge variant={getRoleColor(currentEmployee.role)}>
                  {currentEmployee.role}
                </Badge>
              </div>
            </div>
            <Button onClick={handleLogout} variant="outline" size="sm">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Employee Login
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
            <SelectTrigger>
              <SelectValue placeholder="Select employee" />
            </SelectTrigger>
            <SelectContent>
              {employees.map(employee => (
                <SelectItem key={employee.employee_id} value={employee.employee_id}>
                  <div className="flex items-center gap-2">
                    <span>{employee.name}</span>
                    <Badge variant={getRoleColor(employee.role)} className="text-xs">
                      {employee.role}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button 
          onClick={handleLogin} 
          disabled={!selectedEmployeeId}
          className="w-full"
        >
          <LogIn className="h-4 w-4 mr-2" />
          Login
        </Button>

        <div className="text-sm text-muted-foreground">
          <p className="mb-2">Available employees:</p>
          {employees.map(employee => (
            <div key={employee.employee_id} className="flex items-center justify-between py-1">
              <span>{employee.name}</span>
              <Badge variant={getRoleColor(employee.role)} className="text-xs">
                {employee.role}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};