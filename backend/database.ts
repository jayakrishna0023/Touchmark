import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'payrollmanagement',
  port: parseInt(process.env.DB_PORT || '3306'),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create connection pool
export const pool = mysql.createPool(dbConfig);

// Initialize database and create tables
export async function initializeDatabase() {
  try {
    const connection = await pool.getConnection();
    
    // Create database if it doesn't exist (using regular query, not prepared statement)
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``);
    await connection.query(`USE \`${dbConfig.database}\``);
    
    // Create users table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('admin', 'hr') DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Create employees table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS employees (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(20) NOT NULL,
        date_of_joining DATE NOT NULL,
        status ENUM('active', 'inactive') DEFAULT 'active',
        department ENUM('HR', 'IT', 'Finance', 'Marketing', 'Sales') DEFAULT 'HR',
        deleted_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Create salary_configs table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS salary_configs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id INT NOT NULL,
        basic_pay DECIMAL(10, 2) NOT NULL,
        hra_percentage DECIMAL(5, 2) NOT NULL DEFAULT 0,
        allowance_percentage DECIMAL(5, 2) NOT NULL DEFAULT 0,
        pf_percentage DECIMAL(5, 2) NOT NULL DEFAULT 0,
        tax_percentage DECIMAL(5, 2) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        UNIQUE KEY unique_employee_salary (employee_id)
      )
    `);
    
    // Create payroll_records table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS payroll_records (
        id INT AUTO_INCREMENT PRIMARY KEY,
        month VARCHAR(7) NOT NULL,
        generated_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Create payroll_entries table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS payroll_entries (
        id INT AUTO_INCREMENT PRIMARY KEY,
        payroll_record_id INT NOT NULL,
        employee_id INT NOT NULL,
        employee_name VARCHAR(255) NOT NULL,
        basic_pay DECIMAL(10, 2) NOT NULL,
        hra DECIMAL(10, 2) NOT NULL,
        allowance DECIMAL(10, 2) NOT NULL,
        gross_salary DECIMAL(10, 2) NOT NULL,
        pf_deduction DECIMAL(10, 2) NOT NULL,
        tax_deduction DECIMAL(10, 2) NOT NULL,
        total_deductions DECIMAL(10, 2) NOT NULL,
        net_salary DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      )
    `);
    
    connection.release();
    console.log('Database initialized successfully');
    
    // Create default admin user if not exists
    await createDefaultAdminUser();
    
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

// Create default admin user
async function createDefaultAdminUser() {
  try {
    const connection = await pool.getConnection();
    
    // Check if admin user already exists
    const [rows] = await connection.execute(
      'SELECT id FROM users WHERE email = ?',
      ['admin@zenith.com']
    );
    
    if ((rows as any[]).length === 0) {
      const bcrypt = await import('bcryptjs');
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      await connection.execute(
        'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
        ['admin@zenith.com', hashedPassword, 'admin']
      );
      
      console.log('Default admin user created: admin@zenith.com / password123');
    }
    
    connection.release();
  } catch (error) {
    console.error('Error creating default admin user:', error);
  }
}

// Test database connection
export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log('Database connection successful');
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}