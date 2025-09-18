import { pool } from './database.js';

export async function seedDatabase() {
  try {
    const connection = await pool.getConnection();
    
    // Check if employees already exist
    const [existing] = await connection.execute('SELECT COUNT(*) as count FROM employees');
    const count = (existing as any[])[0].count;
    
    if (count > 0) {
      console.log('Database already has employees, skipping seed');
      connection.release();
      return;
    }
    
    console.log('Seeding database with sample data...');
    
    await connection.beginTransaction();
    
    try {
      // Insert sample employees
      const employees = [
        {
          employeeCode: 'EMP001',
          name: 'Alice Johnson',
          email: 'alice.johnson@company.com',
          phone: '1234567890',
          dateOfJoining: '2022-01-15',
          status: 'active',
          department: 'HR'
        },
        {
          employeeCode: 'EMP002',
          name: 'Bob Smith',
          email: 'bob.smith@company.com',
          phone: '0987654321',
          dateOfJoining: '2021-11-20',
          status: 'active',
          department: 'IT'
        },
        {
          employeeCode: 'EMP003',
          name: 'Charlie Brown',
          email: 'charlie.brown@company.com',
          phone: '1122334455',
          dateOfJoining: '2023-03-10',
          status: 'active',
          department: 'Finance'
        },
        {
          employeeCode: 'EMP004',
          name: 'Diana Wilson',
          email: 'diana.wilson@company.com',
          phone: '5566778899',
          dateOfJoining: '2022-06-01',
          status: 'active',
          department: 'Marketing'
        }
      ];
      
      const employeeIds = [];
      
      for (const emp of employees) {
        const [result] = await connection.execute(
          'INSERT INTO employees (employee_code, name, email, phone, date_of_joining, status, department) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [emp.employeeCode, emp.name, emp.email, emp.phone, emp.dateOfJoining, emp.status, emp.department]
        );
        employeeIds.push((result as any).insertId);
      }
      
      // Insert sample salary configurations
      const salaryConfigs = [
        { basicPay: 60000, hra: 40, allowance: 15, pf: 12, tax: 20 },
        { basicPay: 85000, hra: 50, allowance: 20, pf: 12, tax: 30 },
        { basicPay: 45000, hra: 40, allowance: 10, pf: 12, tax: 15 },
        { basicPay: 70000, hra: 45, allowance: 18, pf: 12, tax: 25 }
      ];
      
      for (let i = 0; i < employeeIds.length; i++) {
        const config = salaryConfigs[i];
        await connection.execute(
          'INSERT INTO salary_configs (employee_id, basic_pay, hra_percentage, allowance_percentage, pf_percentage, tax_percentage) VALUES (?, ?, ?, ?, ?, ?)',
          [employeeIds[i], config.basicPay, config.hra, config.allowance, config.pf, config.tax]
        );
      }
      
      await connection.commit();
      console.log(`✅ Successfully seeded database with ${employees.length} employees`);
      
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}