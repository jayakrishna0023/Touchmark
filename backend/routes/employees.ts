import express from 'express';
import { pool } from '../database.js';
import { authenticateToken } from '../middleware/auth.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';

const router = express.Router();

// Get all employees
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const connection = await pool.getConnection();
    
    const [rows] = await connection.execute(`
      SELECT 
        e.*,
        sc.basic_pay,
        sc.hra_percentage,
        sc.allowance_percentage,
        sc.pf_percentage,
        sc.tax_percentage
      FROM employees e
      LEFT JOIN salary_configs sc ON e.id = sc.employee_id
      WHERE e.deleted_at IS NULL
      ORDER BY e.created_at DESC
    `);
    
    connection.release();
    
    const employees = (rows as any[]).map(row => ({
      id: row.id.toString(),
      employeeCode: row.employee_code,
      name: row.name,
      email: row.email,
      phone: row.phone,
      dateOfJoining: row.date_of_joining.toISOString().split('T')[0],
      status: row.status,
      department: row.department,
      salaryConfig: row.basic_pay ? {
        basic: parseFloat(row.basic_pay),
        hraPercentage: parseFloat(row.hra_percentage),
        allowancePercentage: parseFloat(row.allowance_percentage),
        pfPercentage: parseFloat(row.pf_percentage),
        taxPercentage: parseFloat(row.tax_percentage)
      } : undefined
    }));
    
    res.json(employees);
    
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single employee
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();
    
    const [rows] = await connection.execute(`
      SELECT 
        e.*,
        sc.basic_pay,
        sc.hra_percentage,
        sc.allowance_percentage,
        sc.pf_percentage,
        sc.tax_percentage
      FROM employees e
      LEFT JOIN salary_configs sc ON e.id = sc.employee_id
      WHERE e.id = ? AND e.deleted_at IS NULL
    `, [id]);
    
    connection.release();
    
    const employees = rows as any[];
    if (employees.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    const row = employees[0];
    const employee = {
      id: row.id.toString(),
      employeeCode: row.employee_code,
      name: row.name,
      email: row.email,
      phone: row.phone,
      dateOfJoining: row.date_of_joining.toISOString().split('T')[0],
      status: row.status,
      department: row.department,
      salaryConfig: row.basic_pay ? {
        basic: parseFloat(row.basic_pay),
        hraPercentage: parseFloat(row.hra_percentage),
        allowancePercentage: parseFloat(row.allowance_percentage),
        pfPercentage: parseFloat(row.pf_percentage),
        taxPercentage: parseFloat(row.tax_percentage)
      } : undefined
    };
    
    res.json(employee);
    
  } catch (error) {
    console.error('Error fetching employee:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new employee
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { employeeCode, name, email, phone, dateOfJoining, status, department } = req.body;
    
    // Validation
    if (!employeeCode || !name || !email || !phone || !dateOfJoining) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Check if employee code or email already exists
      const [existing] = await connection.execute(
        'SELECT id FROM employees WHERE employee_code = ? OR email = ?',
        [employeeCode, email]
      );
      
      if ((existing as any[]).length > 0) {
        await connection.rollback();
        connection.release();
        return res.status(409).json({ error: 'Employee code or email already exists' });
      }
      
      // Insert employee
      const [result] = await connection.execute(
        'INSERT INTO employees (employee_code, name, email, phone, date_of_joining, status, department) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [employeeCode, name, email, phone, dateOfJoining, status || 'active', department || 'HR']
      );
      
      const insertResult = result as any;
      const employeeId = insertResult.insertId;
      
      await connection.commit();
      connection.release();
      
      res.status(201).json({
        success: true,
        employee: {
          id: employeeId.toString(),
          employeeCode,
          name,
          email,
          phone,
          dateOfJoining,
          status: status || 'active',
          department: department || 'HR'
        }
      });
      
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
    
  } catch (error) {
    console.error('Error creating employee:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update employee
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { employeeCode, name, email, phone, dateOfJoining, status, department } = req.body;
    
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Check if employee exists
      const [existing] = await connection.execute(
        'SELECT id FROM employees WHERE id = ?',
        [id]
      );
      
      if ((existing as any[]).length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({ error: 'Employee not found' });
      }
      
      // Check for duplicate employee code or email (excluding current employee)
      if (employeeCode || email) {
        const [duplicates] = await connection.execute(
          'SELECT id FROM employees WHERE (employee_code = ? OR email = ?) AND id != ?',
          [employeeCode, email, id]
        );
        
        if ((duplicates as any[]).length > 0) {
          await connection.rollback();
          connection.release();
          return res.status(409).json({ error: 'Employee code or email already exists' });
        }
      }
      
      // Update employee
      const updateFields = [];
      const updateValues = [];
      
      if (employeeCode) { updateFields.push('employee_code = ?'); updateValues.push(employeeCode); }
      if (name) { updateFields.push('name = ?'); updateValues.push(name); }
      if (email) { updateFields.push('email = ?'); updateValues.push(email); }
      if (phone) { updateFields.push('phone = ?'); updateValues.push(phone); }
      if (dateOfJoining) { updateFields.push('date_of_joining = ?'); updateValues.push(dateOfJoining); }
      if (status) { updateFields.push('status = ?'); updateValues.push(status); }
      if (department) { updateFields.push('department = ?'); updateValues.push(department); }
      
      if (updateFields.length > 0) {
        updateValues.push(id);
        await connection.execute(
          `UPDATE employees SET ${updateFields.join(', ')} WHERE id = ?`,
          updateValues
        );
      }
      
      await connection.commit();
      connection.release();
      
      res.json({ success: true, message: 'Employee updated successfully' });
      
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
    
  } catch (error) {
    console.error('Error updating employee:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete employee (soft delete)
router.delete('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();
    
    // Check if employee exists and is not already deleted
    const [existing] = await connection.execute(
      'SELECT id FROM employees WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    
    if ((existing as any[]).length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    // Soft delete by setting deleted_at timestamp
    const [result] = await connection.execute(
      'UPDATE employees SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );
    
    connection.release();
    
    const updateResult = result as any;
    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    res.json({ success: true, message: 'Employee deleted successfully' });
    
  } catch (error) {
    console.error('Error deleting employee:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get dashboard stats
router.get('/stats/dashboard', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const connection = await pool.getConnection();
    
    // Get employee counts
    const [employeeCounts] = await connection.execute(
      'SELECT COUNT(*) as total, SUM(CASE WHEN status = "active" THEN 1 ELSE 0 END) as active FROM employees WHERE deleted_at IS NULL'
    );
    
    // Get latest payroll info
    const [latestPayroll] = await connection.execute(`
      SELECT pr.month, SUM(pe.net_salary) as total
      FROM payroll_records pr
      LEFT JOIN payroll_entries pe ON pr.id = pe.payroll_record_id
      GROUP BY pr.id, pr.month
      ORDER BY pr.month DESC
      LIMIT 1
    `);
    
    connection.release();
    
    const counts = (employeeCounts as any[])[0];
    const payroll = (latestPayroll as any[])[0];
    
    res.json({
      employeeCount: counts.total,
      activeEmployeeCount: counts.active,
      lastPayrollTotal: payroll ? parseFloat(payroll.total) : 0,
      lastPayrollMonth: payroll ? payroll.month : null
    });
    
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update employee salary configuration
router.put('/:id/salary', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { salaryConfig } = req.body;
    
    if (!salaryConfig) {
      return res.status(400).json({ error: 'Salary configuration is required' });
    }
    
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Check if employee exists
      const [existing] = await connection.execute(
        'SELECT id FROM employees WHERE id = ?',
        [id]
      );
      
      if ((existing as any[]).length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({ error: 'Employee not found' });
      }
      
      // Check if salary config exists
      const [salaryExists] = await connection.execute(
        'SELECT id FROM salary_configs WHERE employee_id = ?',
        [id]
      );
      
      if ((salaryExists as any[]).length > 0) {
        // Update existing salary config
        await connection.execute(
          'UPDATE salary_configs SET basic_pay = ?, hra_percentage = ?, allowance_percentage = ?, pf_percentage = ?, tax_percentage = ? WHERE employee_id = ?',
          [
            salaryConfig.basic,
            salaryConfig.hraPercentage,
            salaryConfig.allowancePercentage,
            salaryConfig.pfPercentage,
            salaryConfig.taxPercentage,
            id
          ]
        );
      } else {
        // Insert new salary config
        await connection.execute(
          'INSERT INTO salary_configs (employee_id, basic_pay, hra_percentage, allowance_percentage, pf_percentage, tax_percentage) VALUES (?, ?, ?, ?, ?, ?)',
          [
            id,
            salaryConfig.basic,
            salaryConfig.hraPercentage,
            salaryConfig.allowancePercentage,
            salaryConfig.pfPercentage,
            salaryConfig.taxPercentage
          ]
        );
      }
      
      await connection.commit();
      connection.release();
      
      res.json({ success: true, message: 'Salary configuration updated successfully' });
      
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
    
  } catch (error) {
    console.error('Error updating salary configuration:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;