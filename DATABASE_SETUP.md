# TouchMark Payroll Management System - Database Setup

## Prerequisites

1. **MySQL Server** - Make sure MySQL is installed and running on your system
2. **Node.js** - Version 18 or higher
3. **Database Configuration** - Update `.env` file with your MySQL credentials

## Database Setup

### 1. Configure Database Connection

The `.env` file is already created with your specified credentials:
```
DB_USER=root
DB_PASSWORD=0023
DB_HOST=localhost
DB_NAME=payrollmanagement
DB_PORT=3306
```

### 2. Create Database (Optional)

The application will automatically create the database and tables when you start the server. However, if you want to create it manually:

```sql
CREATE DATABASE payrollmanagement;
USE payrollmanagement;
```

### 3. Start the Backend Server

```bash
npm run server
```

This will:
- Connect to MySQL database
- Create database if it doesn't exist
- Create all required tables (users, employees, salary_configs, payroll_records, payroll_entries)
- Create default admin user: `admin@zenith.com` / `password123`
- Start the API server on http://localhost:3001

### 4. Start the Frontend

In a new terminal:
```bash
npm run dev
```

This will start the React frontend on http://localhost:5173

## Database Schema

The system creates the following tables:

### `users`
- Authentication and user management
- Stores hashed passwords using bcrypt

### `employees`
- Employee personal information
- Links to salary configuration

### `salary_configs`
- Salary structure for each employee
- Basic pay and percentage-based allowances/deductions

### `payroll_records`
- Monthly payroll generation records

### `payroll_entries`
- Individual employee payroll calculations
- Links to payroll records and employees

## Default Admin User

- **Email**: admin@zenith.com
- **Password**: password123

## API Endpoints

### Authentication
- POST `/api/auth/login` - User login
- POST `/api/auth/register` - Create new user
- GET `/api/auth/verify` - Verify JWT token

### Employees
- GET `/api/employees` - Get all employees
- GET `/api/employees/:id` - Get single employee
- POST `/api/employees` - Create employee
- PUT `/api/employees/:id` - Update employee
- DELETE `/api/employees/:id` - Delete employee
- GET `/api/employees/stats/dashboard` - Dashboard statistics

### Payroll
- POST `/api/payroll/run` - Generate payroll
- GET `/api/payroll/record/:month` - Get payroll record
- GET `/api/payroll/payslip/:month/:employeeId` - Get payslip
- GET `/api/payroll/records` - Get all payroll summaries

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- SQL injection protection with parameterized queries
- CORS protection
- Environment variable security

## Production Deployment

For production:
1. Update JWT_SECRET in .env to a strong random string
2. Use a production MySQL database
3. Enable HTTPS
4. Update CORS settings for your domain
5. Consider rate limiting and additional security measures