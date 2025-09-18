
import React, { useState, useEffect, useCallback, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import type { Employee } from '../types';
import { EditIcon, TrashIcon, XIcon, ChevronLeftIcon } from '../components/icons';
import SalarySetupModal from '../components/SalarySetupModal';

const EmployeeForm: React.FC<{
  employee?: Employee | null;
  onClose: () => void;
  onSave: () => void;
  onSalarySetup?: (employee: Employee) => void;
  existingCodes: string[];
}> = ({ employee, onClose, onSave, onSalarySetup, existingCodes }) => {
    const initialFormState = {
        employeeCode: '', name: '', email: '', phone: '', dateOfJoining: '', status: 'active', department: 'HR',
    };
    const [formData, setFormData] = useState(initialFormState);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (employee) {
            setFormData({
                employeeCode: employee.employeeCode,
                name: employee.name,
                email: employee.email,
                phone: employee.phone,
                dateOfJoining: employee.dateOfJoining,
                status: employee.status,
                department: employee.department || 'HR',
            });
        } else {
            setFormData(initialFormState);
        }
    }, [employee]);

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!formData.employeeCode.trim()) newErrors.employeeCode = "Employee Code is required.";
        else if (existingCodes.includes(formData.employeeCode) && (!employee || employee.employeeCode !== formData.employeeCode)) {
            newErrors.employeeCode = "Employee Code must be unique.";
        }
        if (!formData.name.trim()) newErrors.name = "Name is required.";
        if (!/^\S+@\S+\.\S+$/.test(formData.email)) newErrors.email = "Invalid email format.";
        if (!/^\d{10,15}$/.test(formData.phone)) newErrors.phone = "Phone must be 10-15 digits.";
        if (!formData.dateOfJoining) newErrors.dateOfJoining = "Date of Joining is required.";
        else if (new Date(formData.dateOfJoining) > new Date()) newErrors.dateOfJoining = "Date of Joining cannot be in the future.";
        if (!formData.department) newErrors.department = "Department is required.";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        
        setIsLoading(true);
        try {
            const employeeData = {
                employeeCode: formData.employeeCode,
                name: formData.name,
                email: formData.email,
                phone: formData.phone,
                dateOfJoining: formData.dateOfJoining,
                status: formData.status as 'active' | 'inactive',
                department: formData.department as 'HR' | 'IT' | 'Finance' | 'Marketing' | 'Sales',
            };

            if (employee) {
                await api.updateEmployee(employee.id, employeeData);
                onSave();
                onClose();
            } else {
                const newEmployee = await api.addEmployee(employeeData);
                onSave();
                onClose();
                // Open salary setup modal for new employee
                if (onSalarySetup) {
                    onSalarySetup(newEmployee);
                }
            }
        } catch (error: any) {
            setErrors({ form: error.message || 'An unknown error occurred.' });
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b flex justify-between items-center">
                    <h3 className="text-xl font-semibold">{employee ? 'Edit Employee' : 'Add New Employee'}</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><XIcon /></button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <h4 className="text-lg font-medium text-gray-700">Personal Details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {Object.entries({employeeCode: "Employee Code", name: "Full Name", email: "Email Address", phone: "Phone Number", dateOfJoining: "Date of Joining", status: "Status", department: "Department"}).map(([key, label]) => (
                             <div key={key}>
                                <label className="block text-sm font-medium text-gray-700">{label}</label>
                                {key === 'status' ? (
                                    <select name={key} value={formData[key as keyof typeof formData]} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                ) : key === 'department' ? (
                                    <select name={key} value={formData[key as keyof typeof formData]} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                        <option value="HR">HR</option>
                                        <option value="IT">IT</option>
                                        <option value="Finance">Finance</option>
                                        <option value="Marketing">Marketing</option>
                                        <option value="Sales">Sales</option>
                                    </select>
                                ) : (
                                    <input type={key === 'dateOfJoining' ? 'date' : key === 'email' ? 'email' : 'text'} name={key} value={formData[key as keyof typeof formData]} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                                )}
                                {errors[key] && <p className="text-red-500 text-xs mt-1">{errors[key]}</p>}
                            </div>
                        ))}
                    </div>

                    {errors.form && <p className="text-red-500 text-sm">{errors.form}</p>}
                    
                    <div className="pt-6 flex justify-end space-x-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">Cancel</button>
                        <button type="submit" disabled={isLoading} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-300">
                            {isLoading ? 'Saving...' : 'Save Employee'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const EmployeesPage: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);
  const [salarySetupEmployee, setSalarySetupEmployee] = useState<Employee | null>(null);
  const navigate = useNavigate();

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getEmployees();
      setEmployees(data);
    } catch (err) {
      setError("Failed to fetch employees.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleAdd = () => {
    setSelectedEmployee(null);
    setIsModalOpen(true);
  };
  
  const handleEdit = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
      if(window.confirm('Are you sure you want to delete this employee?')) {
          try {
              await api.deleteEmployee(id);
              fetchEmployees();
          } catch (error: any) {
              setError(error.message || 'Failed to delete employee.');
          }
      }
  };

  const handleSalarySetup = (employee: Employee) => {
    setSalarySetupEmployee(employee);
    setIsSalaryModalOpen(true);
  };

  const handleSalaryModalClose = () => {
    setIsSalaryModalOpen(false);
    setSalarySetupEmployee(null);
  };

  const handleSalarySave = () => {
    fetchEmployees(); // Refresh employee list to show updated salary config
  };

  if (loading) return <div>Loading employees...</div>;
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
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold text-gray-800">Employees List</h2>
            <button onClick={handleAdd} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                Add Employee
            </button>
          </div>
          <div className="bg-white shadow-md rounded-lg overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {['Code', 'Name', 'Email', 'Phone', 'Department', 'Date of Joining', 'Status', 'Actions'].map(header => (
                    <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {employees.map(employee => (
                  <tr key={employee.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{employee.employeeCode}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{employee.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{employee.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{employee.phone}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {employee.department}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{employee.dateOfJoining}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${employee.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {employee.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button onClick={() => handleEdit(employee)} className="text-blue-600 hover:text-blue-900"><EditIcon /></button>
                      <button onClick={() => handleDelete(employee.id)} className="text-red-600 hover:text-red-900"><TrashIcon /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {isModalOpen && <EmployeeForm employee={selectedEmployee} onClose={() => setIsModalOpen(false)} onSave={fetchEmployees} onSalarySetup={handleSalarySetup} existingCodes={employees.map(e => e.employeeCode)}/>}
          {isSalaryModalOpen && salarySetupEmployee && (
            <SalarySetupModal 
              employee={salarySetupEmployee} 
              onClose={handleSalaryModalClose} 
              onSave={handleSalarySave} 
            />
          )}
        </div>
    </div>
  );
};

export default EmployeesPage;