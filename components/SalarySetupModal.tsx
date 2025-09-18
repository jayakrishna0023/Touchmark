import React, { useState, FormEvent } from 'react';
import { XIcon } from './icons';
import { api } from '../services/api';
import type { Employee, SalaryConfig } from '../types';

interface SalarySetupModalProps {
  employee: Employee;
  onClose: () => void;
  onSave: () => void;
}

const SalarySetupModal: React.FC<SalarySetupModalProps> = ({ employee, onClose, onSave }) => {
  const initialFormState = {
    basic: '0',
    hraPercentage: '0',
    allowancePercentage: '0',
    pfPercentage: '0',
    taxPercentage: '0',
  };

  const [formData, setFormData] = useState(initialFormState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    const basicPay = parseFloat(formData.basic);
    if (isNaN(basicPay) || basicPay <= 0) {
      newErrors.basic = "Basic Pay must be a positive number.";
    }
    
    ['hraPercentage', 'allowancePercentage', 'pfPercentage', 'taxPercentage'].forEach(key => {
      const val = parseFloat(formData[key as keyof typeof formData]);
      if (isNaN(val) || val < 0 || val > 100) {
        newErrors[key] = "Percentage must be between 0 and 100.";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    
    setIsLoading(true);
    try {
      const salaryConfig: SalaryConfig = {
        basic: parseFloat(formData.basic),
        hraPercentage: parseFloat(formData.hraPercentage),
        allowancePercentage: parseFloat(formData.allowancePercentage),
        pfPercentage: parseFloat(formData.pfPercentage),
        taxPercentage: parseFloat(formData.taxPercentage),
      };

      await api.updateEmployeeSalary(employee.id, salaryConfig);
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
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex justify-between items-center">
          <div>
            <h3 className="text-xl font-semibold">Setup Salary Configuration</h3>
            <p className="text-sm text-gray-600 mt-1">
              Configure salary for {employee.name} ({employee.employeeCode}) - {employee.department}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <XIcon />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-6">
            <h4 className="text-lg font-medium text-gray-700">Salary Components</h4>
            
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Basic Pay ($)</label>
                <input
                  type="number"
                  name="basic"
                  value={formData.basic}
                  onChange={handleChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter basic pay amount"
                />
                {errors.basic && <p className="text-red-500 text-xs mt-1">{errors.basic}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">HRA (%)</label>
                  <input
                    type="number"
                    name="hraPercentage"
                    value={formData.hraPercentage}
                    onChange={handleChange}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0-100"
                  />
                  {errors.hraPercentage && <p className="text-red-500 text-xs mt-1">{errors.hraPercentage}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Allowance (%)</label>
                  <input
                    type="number"
                    name="allowancePercentage"
                    value={formData.allowancePercentage}
                    onChange={handleChange}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0-100"
                  />
                  {errors.allowancePercentage && <p className="text-red-500 text-xs mt-1">{errors.allowancePercentage}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">PF (%)</label>
                  <input
                    type="number"
                    name="pfPercentage"
                    value={formData.pfPercentage}
                    onChange={handleChange}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0-100"
                  />
                  {errors.pfPercentage && <p className="text-red-500 text-xs mt-1">{errors.pfPercentage}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Tax (%)</label>
                  <input
                    type="number"
                    name="taxPercentage"
                    value={formData.taxPercentage}
                    onChange={handleChange}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0-100"
                  />
                  {errors.taxPercentage && <p className="text-red-500 text-xs mt-1">{errors.taxPercentage}</p>}
                </div>
              </div>
            </div>

            {errors.form && <p className="text-red-500 text-sm">{errors.form}</p>}
          </div>
          
          <div className="pt-6 flex justify-end space-x-3 border-t mt-8">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-6 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={isLoading} 
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-300"
            >
              {isLoading ? 'Saving...' : 'Save Salary Configuration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SalarySetupModal;