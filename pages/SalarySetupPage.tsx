import React, { useState, useEffect, useCallback, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import type { Employee } from '../types';
import { EditIcon, XIcon, ChevronLeftIcon } from '../components/icons';

const SalarySetupForm: React.FC<{
  employee: Employee;
  onClose: () => void;
  onSave: () => void;
}> = ({ employee, onClose, onSave }) => {
    const initialFormState = {
        basic: employee.salaryConfig?.basic.toString() || '0',
        hraPercentage: employee.salaryConfig?.hraPercentage.toString() || '0',
        allowancePercentage: employee.salaryConfig?.allowancePercentage.toString() || '0',
        pfPercentage: employee.salaryConfig?.pfPercentage.toString() || '0',
        taxPercentage: employee.salaryConfig?.taxPercentage.toString() || '0',
    };
    const [formData, setFormData] = useState(initialFormState);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(false);

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        const basicPay = parseFloat(formData.basic);
        if (isNaN(basicPay) || basicPay <= 0) newErrors.basic = "Basic Pay must be a positive number.";
        
        ['hraPercentage', 'allowancePercentage', 'pfPercentage', 'taxPercentage'].forEach(key => {
            const val = parseFloat(formData[key as keyof typeof formData]);
            if (isNaN(val) || val < 0 || val > 100) newErrors[key] = "Must be between 0-100.";
        });

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    
    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        
        setIsLoading(true);
        try {
            const salaryConfig = {
                basic: parseFloat(formData.basic),
                hraPercentage: parseFloat(formData.hraPercentage),
                allowancePercentage: parseFloat(formData.allowancePercentage),
                pfPercentage: parseFloat(formData.pfPercentage),
                taxPercentage: parseFloat(formData.taxPercentage),
            };
            await api.updateEmployee(employee.id, { salaryConfig });
            onSave();
            onClose();
        } catch (error: any) {
            setErrors({ form: error.message || 'An unknown error occurred.' });
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        // Allow empty string or valid numbers (including decimals)
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const FormInputRow: React.FC<{ name: keyof typeof formData, label: string }> = ({ name, label }) => (
      <div className="sm:flex items-center justify-between">
          <label htmlFor={name} className="block text-md font-medium text-gray-600 sm:w-1/3">{label}</label>
          <div className="mt-1 sm:mt-0 sm:w-2/3">
            <input
                type="number"
                step="0.01"
                min="0"
                id={name}
                name={name}
                value={formData[name]}
                onChange={handleChange}
                className="block w-full text-right border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-gray-500 focus:border-gray-500"
            />
            {errors[name] && <p className="text-red-500 text-xs mt-1 text-right">{errors[name]}</p>}
          </div>
      </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="p-5 border-b flex justify-between items-center">
                    <h3 className="text-xl font-semibold text-gray-800">Salary Setup</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><XIcon className="w-5 h-5"/></button>
                </div>
                <form onSubmit={handleSubmit} className="p-6">
                    <p className="text-center text-gray-600 mb-6">Editing for: <span className="font-bold">{employee.name}</span></p>
                    <div className="space-y-5">
                      <FormInputRow name="basic" label="Basic Pay" />
                      <FormInputRow name="hraPercentage" label="HRA %" />
                      <FormInputRow name="allowancePercentage" label="Allowance %" />
                      <FormInputRow name="pfPercentage" label="PF %" />
                      <FormInputRow name="taxPercentage" label="Tax %" />
                    </div>
                    {errors.form && <p className="text-red-500 text-sm mt-4">{errors.form}</p>}
                    <div className="pt-8 flex justify-end space-x-4">
                        <button type="button" onClick={onClose} className="px-6 py-2 text-gray-800 rounded-md hover:bg-gray-100 font-medium">Cancel</button>
                        <button type="submit" disabled={isLoading} className="px-6 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 disabled:bg-gray-400 font-medium">
                            {isLoading ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};


const SalarySetupPage: React.FC = () => {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const navigate = useNavigate();

    const fetchEmployees = useCallback(async () => {
        try {
            setLoading(true);
            const data = await api.getEmployees();
            setEmployees(data);
            setFilteredEmployees(data);
        } catch (err) {
            setError("Failed to fetch employee data.");
        } finally {
            setLoading(false);
        }
    }, []);

    // Filter employees based on search term and filters
    useEffect(() => {
        let filtered = employees;

        // Search filter
        if (searchTerm) {
            filtered = filtered.filter(employee =>
                employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employeeCode.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Department filter
        if (departmentFilter) {
            filtered = filtered.filter(employee => employee.department === departmentFilter);
        }

        // Status filter
        if (statusFilter) {
            filtered = filtered.filter(employee => employee.status === statusFilter);
        }

        setFilteredEmployees(filtered);
    }, [employees, searchTerm, departmentFilter, statusFilter]);

    useEffect(() => {
        fetchEmployees();
    }, [fetchEmployees]);

    const handleEdit = (employee: Employee) => {
        setEditingEmployee(employee);
    };

    if (loading) return <div>Loading...</div>;
    if (error) return <div className="text-red-500">{error}</div>;

    return (
      <div>
        <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center mb-6 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
            <ChevronLeftIcon className="w-5 h-5 mr-1" />
            Back
        </button>
        <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-gray-800">Salary Setup Overview</h2>
            
            {/* Search and Filter Controls */}
            <div className="bg-white p-4 rounded-lg shadow-sm border">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
                        <input
                            type="text"
                            placeholder="Search by name, email, or code..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                        <select
                            value={departmentFilter}
                            onChange={(e) => setDepartmentFilter(e.target.value)}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
                        >
                            <option value="">All Departments</option>
                            <option value="HR">HR</option>
                            <option value="IT">IT</option>
                            <option value="Finance">Finance</option>
                            <option value="Marketing">Marketing</option>
                            <option value="Sales">Sales</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
                        >
                            <option value="">All Status</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                </div>
                {(searchTerm || departmentFilter || statusFilter) && (
                    <div className="mt-3 flex items-center justify-between">
                        <span className="text-sm text-gray-600">
                            Showing {filteredEmployees.length} of {employees.length} employees
                        </span>
                        <button
                            onClick={() => {
                                setSearchTerm('');
                                setDepartmentFilter('');
                                setStatusFilter('');
                            }}
                            className="text-sm text-gray-600 hover:text-gray-800"
                        >
                            Clear all filters
                        </button>
                    </div>
                )}
            </div>
             <div className="bg-white shadow-md rounded-lg overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Employee Name', 'Basic Pay', 'HRA %', 'Allowance %', 'PF %', 'Tax %', 'Actions'].map(header => (
                        <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredEmployees.map(employee => (
                      <tr key={employee.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{employee.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">${employee.salaryConfig?.basic.toLocaleString() || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{employee.salaryConfig?.hraPercentage || 'N/A'}%</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{employee.salaryConfig?.allowancePercentage || 'N/A'}%</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{employee.salaryConfig?.pfPercentage || 'N/A'}%</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{employee.salaryConfig?.taxPercentage || 'N/A'}%</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button onClick={() => handleEdit(employee)} className="text-blue-600 hover:text-blue-900 flex items-center">
                                <EditIcon className="w-4 h-4 mr-1" /> Edit
                            </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
            </div>
        </div>

        {editingEmployee && (
            <SalarySetupForm 
                employee={editingEmployee}
                onClose={() => setEditingEmployee(null)}
                onSave={fetchEmployees}
            />
        )}
      </div>
    );
};

export default SalarySetupPage;