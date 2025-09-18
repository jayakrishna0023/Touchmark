import express from 'express';
import { pool } from '../database.js';
import { authenticateToken } from '../middleware/auth.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';

const router = express.Router();

// Run payroll for a specific month
router.post('/run', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { year, month } = req.body;
    
    if (!year || !month) {
      return res.status(400).json({ error: 'Year and month are required' });
    }
    
    const monthStr = `${year}-${String(month).padStart(2, '0')}`;
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Check if payroll for this month already exists and delete it to allow regeneration
      const [existing] = await connection.execute(
        'SELECT id FROM payroll_records WHERE month = ?',
        [monthStr]
      );
      
      if ((existing as any[]).length > 0) {
        const existingRecord = (existing as any[])[0];
        // Delete existing payroll entries first
        await connection.execute(
          'DELETE FROM payroll_entries WHERE payroll_record_id = ?',
          [existingRecord.id]
        );
        // Delete existing payroll record
        await connection.execute(
          'DELETE FROM payroll_records WHERE id = ?',
          [existingRecord.id]
        );
      }
      
      // Get active employees with salary configs (excluding soft-deleted)
      const [employees] = await connection.execute(`
        SELECT 
          e.id,
          e.name,
          sc.basic_pay,
          sc.hra_percentage,
          sc.allowance_percentage,
          sc.pf_percentage,
          sc.tax_percentage
        FROM employees e
        INNER JOIN salary_configs sc ON e.id = sc.employee_id
        WHERE e.status = 'active' AND e.deleted_at IS NULL
      `);
      
      const activeEmployees = employees as any[];
      
      if (activeEmployees.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ error: 'No active employees with salary configuration found' });
      }
      
      // Create payroll record
      const [payrollResult] = await connection.execute(
        'INSERT INTO payroll_records (month) VALUES (?)',
        [monthStr]
      );
      
      const payrollRecordId = (payrollResult as any).insertId;
      
      // Calculate and insert payroll entries
      const entries = [];
      
      for (const emp of activeEmployees) {
        const basicPay = parseFloat(emp.basic_pay);
        const hra = basicPay * (parseFloat(emp.hra_percentage) / 100);
        const allowance = basicPay * (parseFloat(emp.allowance_percentage) / 100);
        const grossSalary = basicPay + hra + allowance;
        
        const pfDeduction = grossSalary * (parseFloat(emp.pf_percentage) / 100);
        const taxDeduction = grossSalary * (parseFloat(emp.tax_percentage) / 100);
        const totalDeductions = pfDeduction + taxDeduction;
        
        const netSalary = grossSalary - totalDeductions;
        
        await connection.execute(
          `INSERT INTO payroll_entries 
           (payroll_record_id, employee_id, employee_name, basic_pay, hra, allowance, 
            gross_salary, pf_deduction, tax_deduction, total_deductions, net_salary)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            payrollRecordId,
            emp.id,
            emp.name,
            basicPay,
            hra,
            allowance,
            grossSalary,
            pfDeduction,
            taxDeduction,
            totalDeductions,
            netSalary
          ]
        );
        
        entries.push({
          employeeId: emp.id.toString(),
          employeeName: emp.name,
          grossSalary: parseFloat(grossSalary.toFixed(2)),
          deductions: parseFloat(totalDeductions.toFixed(2)),
          netSalary: parseFloat(netSalary.toFixed(2))
        });
      }
      
      await connection.commit();
      connection.release();
      
      res.json({
        success: true,
        payrollRecord: {
          month: monthStr,
          generatedOn: new Date().toISOString(),
          entries
        }
      });
      
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
    
  } catch (error) {
    console.error('Error running payroll:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get payroll record for a specific month
router.get('/record/:month', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { month } = req.params;
    const connection = await pool.getConnection();
    
    const [records] = await connection.execute(`
      SELECT 
        pr.month,
        pr.generated_on,
        pe.employee_id,
        pe.employee_name,
        pe.gross_salary,
        pe.total_deductions as deductions,
        pe.net_salary
      FROM payroll_records pr
      LEFT JOIN payroll_entries pe ON pr.id = pe.payroll_record_id
      WHERE pr.month = ?
      ORDER BY pe.employee_name
    `, [month]);
    
    connection.release();
    
    const recordRows = records as any[];
    
    if (recordRows.length === 0) {
      return res.status(404).json({ error: 'Payroll record not found' });
    }
    
    const payrollRecord = {
      month: recordRows[0].month,
      generatedOn: recordRows[0].generated_on,
      entries: recordRows.map(row => ({
        employeeId: row.employee_id.toString(),
        employeeName: row.employee_name,
        grossSalary: parseFloat(row.gross_salary),
        deductions: parseFloat(row.deductions),
        netSalary: parseFloat(row.net_salary)
      }))
    };
    
    res.json(payrollRecord);
    
  } catch (error) {
    console.error('Error fetching payroll record:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get payslip data for specific employee and month
router.get('/payslip/:month/:employeeId', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { month, employeeId } = req.params;
    const connection = await pool.getConnection();
    
    const [rows] = await connection.execute(`
      SELECT 
        pr.month,
        pe.*,
        e.employee_code,
        e.name,
        e.email,
        e.phone,
        e.date_of_joining,
        e.status,
        sc.basic_pay,
        sc.hra_percentage,
        sc.allowance_percentage,
        sc.pf_percentage,
        sc.tax_percentage
      FROM payroll_records pr
      INNER JOIN payroll_entries pe ON pr.id = pe.payroll_record_id
      INNER JOIN employees e ON pe.employee_id = e.id
      INNER JOIN salary_configs sc ON e.id = sc.employee_id
      WHERE pr.month = ? AND pe.employee_id = ?
    `, [month, employeeId]);
    
    connection.release();
    
    const payslipRows = rows as any[];
    
    if (payslipRows.length === 0) {
      return res.status(404).json({ error: 'Payslip data not found' });
    }
    
    const row = payslipRows[0];
    
    const payslipData = {
      employeeId: row.employee_id.toString(),
      employeeName: row.employee_name,
      grossSalary: parseFloat(row.gross_salary),
      deductions: parseFloat(row.total_deductions),
      netSalary: parseFloat(row.net_salary),
      employee: {
        id: row.employee_id.toString(),
        employeeCode: row.employee_code,
        name: row.name,
        email: row.email,
        phone: row.phone,
        dateOfJoining: row.date_of_joining.toISOString().split('T')[0],
        status: row.status,
        salaryConfig: {
          basic: parseFloat(row.basic_pay),
          hraPercentage: parseFloat(row.hra_percentage),
          allowancePercentage: parseFloat(row.allowance_percentage),
          pfPercentage: parseFloat(row.pf_percentage),
          taxPercentage: parseFloat(row.tax_percentage)
        }
      },
      month: row.month,
      salaryConfig: {
        basic: parseFloat(row.basic_pay),
        hraPercentage: parseFloat(row.hra_percentage),
        allowancePercentage: parseFloat(row.allowance_percentage),
        pfPercentage: parseFloat(row.pf_percentage),
        taxPercentage: parseFloat(row.tax_percentage)
      },
      calculations: {
        hra: parseFloat(row.hra),
        allowance: parseFloat(row.allowance),
        pf: parseFloat(row.pf_deduction),
        tax: parseFloat(row.tax_deduction)
      }
    };
    
    res.json(payslipData);
    
  } catch (error) {
    console.error('Error fetching payslip data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all payroll records (summary)
router.get('/records', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const connection = await pool.getConnection();
    
    const [records] = await connection.execute(`
      SELECT 
        pr.month,
        pr.generated_on,
        COUNT(pe.id) as employee_count,
        SUM(pe.net_salary) as total_net_salary
      FROM payroll_records pr
      LEFT JOIN payroll_entries pe ON pr.id = pe.payroll_record_id
      GROUP BY pr.id, pr.month, pr.generated_on
      ORDER BY pr.month DESC
    `);
    
    connection.release();
    
    const payrollRecords = (records as any[]).map(row => ({
      month: row.month,
      generatedOn: row.generated_on,
      employeeCount: row.employee_count,
      totalNetSalary: parseFloat(row.total_net_salary || 0)
    }));
    
    res.json(payrollRecords);
    
  } catch (error) {
    console.error('Error fetching payroll records:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;