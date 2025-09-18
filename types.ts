
export interface SalaryConfig {
  basic: number;
  hraPercentage: number;
  allowancePercentage: number;
  pfPercentage: number;
  taxPercentage: number;
}

export interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  dateOfJoining: string; // YYYY-MM-DD
  status: 'active' | 'inactive';
  department: 'HR' | 'IT' | 'Finance' | 'Marketing' | 'Sales';
  salaryConfig?: SalaryConfig;
}

export interface PayrollEntry {
  employeeId: string;
  employeeName: string;
  grossSalary: number;
  deductions: number;
  netSalary: number;
}

export interface PayrollRecord {
  month: string; // YYYY-MM
  generatedOn: string;
  entries: PayrollEntry[];
}

export interface PayslipData extends PayrollEntry {
  employee: Employee;
  month: string;
  salaryConfig: SalaryConfig;
  calculations: {
    hra: number;
    allowance: number;
    pf: number;
    tax: number;
  };
}
