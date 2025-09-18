# Payroll Management

Payroll Management is a minimal, production-lean MVP for a comprehensive Payroll Management Application. It's designed for a single admin role, providing critical payroll and employee management functionalities in a clean, modern, and user-friendly interface.

This application is built as a single-page application (SPA) using **React**, **TypeScript**, and **Tailwind CSS**. It simulates a backend with an in-memory database, allowing for a full demonstration of its features without requiring a server setup.

## ✨ Features

- **Secure Authentication**: A dedicated login page with simulated user authentication (`admin@payroll.com` / `password123`). The session is persisted using local storage. Includes basic security like login attempt limits.
- **Intuitive Dashboard**: At-a-glance overview of key metrics, such as the number of active employees, and provides quick navigation to core modules.
- **Complete Employee Management**:
  - **Add, Edit, and Delete** employees through an intuitive modal form.
  - Comprehensive form validation to ensure data integrity.
  - View a paginated list of all employees with their status and key details.
- **Flexible Salary Configuration**:
  - Set up individual salary structures for each employee.
  - Define Basic Pay and percentage-based components like HRA, Allowances, Provident Fund (PF), and Tax.
- **Automated Payroll Processing**:
  - Select a specific month and year to run the payroll.
  - The system automatically calculates gross salary, total deductions, and net pay for all active employees.
  - Built-in checks to prevent running payroll for future months or for employees without a salary setup.
- **Payslip Generation**:
  - After running payroll, view a detailed summary for the period.
  - Generate and view individual, detailed payslips for each employee.
  - A "Download as PDF" option that uses the browser's print functionality to save a clean, formatted payslip.
- **Responsive Design**: The UI is fully responsive and works seamlessly on desktops, tablets, and mobile devices.

---

## 🚀 Getting Started

This project is configured to run directly in a modern web browser without any build steps.

### Prerequisites

- A modern web browser that supports ES6 modules (e.g., Chrome, Firefox, Safari, Edge).
- A local web server to serve the `index.html` file. The easiest way is to use a VS Code extension like **Live Server**.

### Running the Application

1.  **Clone the repository or download the source files.**
2.  **Open the project folder in your code editor (e.g., Visual Studio Code).**
3.  **Use a local web server to open `index.html`**.
    - If using the **Live Server** extension in VS Code, right-click on `index.html` and select "Open with Live Server".
    - This will open the application in your default browser.
4.  **Log in using the following credentials:**
    - **Email**: `admin@payroll.com`
    - **Password**: `password123`

---

## 🛠️ Tech Stack & Architecture

- **Frontend Framework**: [React](https://react.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Routing**: [React Router](https://reactrouter.com/)
- **State Management**: React Hooks (`useState`, `useContext`, `useEffect`)
- **API Simulation**: An in-memory API is defined in `services/api.ts` to simulate network latency and backend operations like data fetching, creation, updates, and deletion.

---

## 📂 Project Structure

The codebase is organized into logical directories to ensure clarity and maintainability.

```
/
├── components/          # Reusable React components (Layout, Modals, Icons, etc.)
├── pages/               # Top-level page components for each route
├── services/            # Simulated backend API and data logic
├── App.tsx              # Main application component with routing
├── index.tsx            # React application entry point
├── types.ts             # TypeScript type definitions for the application
├── index.html           # The main HTML file
└── metadata.json        # Application metadata
└── README.md            # This file
```

### Key Files

- **`App.tsx`**: Contains the main application structure, including the `AuthProvider` for handling authentication state and the `HashRouter` for defining all application routes (both public and protected).
- **`services/api.ts`**: Simulates a backend server. It holds the application's data (employees, payroll records) in memory and exports functions to interact with this data, complete with simulated delays to mimic real-world API calls.
- **`pages/EmployeesPage.tsx`**: Manages the employee list and the add/edit employee modal form, including all validation logic.
- **`pages/PayrollPage.tsx`**: Handles the logic for selecting a month, running the payroll calculation, displaying the summary, and generating individual payslips.
- **`types.ts`**: A central file for all TypeScript interfaces (`Employee`, `PayrollRecord`, `SalaryConfig`, etc.), ensuring type safety throughout the application.

---

## Workflow Guide

A typical admin workflow would be:

1.  **Login**: Access the system using the admin credentials.
2.  **Dashboard**: View the main dashboard for a quick summary.
3.  **Add Employees**: Navigate to the **Employees** page from the dashboard and add new employees, filling in their personal details and initial salary configuration.
4.  **Manage Salaries**: Go to the **Salary Setup** page to review and adjust salary components for existing employees as needed.
5.  **Run Payroll**: At the end of a pay period, navigate to the **Payroll** page. Select the correct month and click "Generate Payroll".
6.  **Review & Distribute**: Once the payroll is generated, review the summary. Click on an individual employee's record to view and download their payslip for distribution.

