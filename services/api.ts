import type { Employee, PayrollRecord, PayrollEntry, PayslipData } from '../types';

const API_BASE_URL = 'http://localhost:3001/api';

// Get auth token from localStorage
const getAuthToken = (): string | null => {
  return localStorage.getItem('authToken');
};

// Create headers with auth token
const getAuthHeaders = () => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
};

// Handle API responses
const handleResponse = async (response: Response) => {
  if (!response.ok) {
    if (response.status === 401) {
      // Token expired or invalid, redirect to login
      localStorage.removeItem('authToken');
      window.location.hash = '/login';
      throw new Error('Session expired. Please login again.');
    }
    const error = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || 'API request failed');
  }
  return response.json();
};

// Authentication API
export const authAPI = {
  login: async (email: string, password: string) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(response);
  },

  register: async (email: string, password: string, role = 'admin') => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role })
    });
    return handleResponse(response);
  },

  verifyToken: async () => {
    const response = await fetch(`${API_BASE_URL}/auth/verify`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  }
};

export const api = {
  // Employee management
  getEmployees: async (): Promise<Employee[]> => {
    const response = await fetch(`${API_BASE_URL}/employees`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  getEmployee: async (id: string): Promise<Employee | undefined> => {
    const response = await fetch(`${API_BASE_URL}/employees/${id}`, {
      headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    return data;
  },

  addEmployee: async (employeeData: Omit<Employee, 'id'>): Promise<Employee> => {
    const response = await fetch(`${API_BASE_URL}/employees`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(employeeData)
    });
    const data = await handleResponse(response);
    return data.employee;
  },

  updateEmployee: async (id: string, employeeData: Partial<Employee>): Promise<Employee> => {
    const response = await fetch(`${API_BASE_URL}/employees/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(employeeData)
    });
    await handleResponse(response);
    // Return updated employee data by fetching it
    const updatedEmployee = await api.getEmployee(id);
    if (!updatedEmployee) {
      throw new Error('Employee not found after update');
    }
    return updatedEmployee;
  },

  updateEmployeeSalary: async (id: string, salaryConfig: any): Promise<Employee> => {
    const response = await fetch(`${API_BASE_URL}/employees/${id}/salary`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ salaryConfig })
    });
    await handleResponse(response);
    // Return updated employee data by fetching it
    const updatedEmployee = await api.getEmployee(id);
    if (!updatedEmployee) {
      throw new Error('Employee not found after update');
    }
    return updatedEmployee;
  },

  deleteEmployee: async (id: string): Promise<{ success: true }> => {
    const response = await fetch(`${API_BASE_URL}/employees/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    await handleResponse(response);
    return { success: true };
  },

  // Payroll management
  runPayroll: async (year: number, month: number): Promise<PayrollRecord> => {
    const response = await fetch(`${API_BASE_URL}/payroll/run`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ year, month })
    });
    const data = await handleResponse(response);
    return data.payrollRecord;
  },

  getPayrollRecord: async (month: string): Promise<PayrollRecord | undefined> => {
    const response = await fetch(`${API_BASE_URL}/payroll/record/${month}`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },
  
  getPayslipData: async (month: string, employeeId: string): Promise<PayslipData | undefined> => {
    const response = await fetch(`${API_BASE_URL}/payroll/payslip/${month}/${employeeId}`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  // Dashboard stats
  getDashboardStats: async (): Promise<{
    employeeCount: number;
    activeEmployeeCount: number;
    lastPayrollTotal: number;
    lastPayrollMonth: string | null;
  }> => {
    const response = await fetch(`${API_BASE_URL}/employees/stats/dashboard`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  // Get all payroll records summary
  getPayrollRecords: async () => {
    const response = await fetch(`${API_BASE_URL}/payroll/records`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  }
};