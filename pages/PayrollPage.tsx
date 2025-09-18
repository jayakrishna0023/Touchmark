import React, { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import type { PayrollRecord, PayslipData } from '../types';
import { XIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon } from '../components/icons';

const PayslipBody: React.FC<{ payslipData: PayslipData }> = ({ payslipData }) => {
    const formatCurrency = (value: number) => value.toFixed(2).replace('.', ',');
    
    const Row: React.FC<{ label: string; value: string; isBold?: boolean; className?: string }> = ({ label, value, isBold, className }) => (
        <div className={`flex justify-between py-2 ${className}`}>
            <p className={isBold ? 'font-semibold text-gray-800' : ''}>{label}</p>
            <p className={`font-mono ${isBold ? 'font-semibold text-gray-800' : ''}`}>{value}</p>
        </div>
    );

    return (
        <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Summary</h2>
            <div className="text-md text-gray-600 space-y-4">
                <div>
                    <Row label="Basic Salary" value={formatCurrency(payslipData.salaryConfig.basic)} />
                    <Row label="Housing Allowance" value={formatCurrency(payslipData.calculations.hra)} />
                    <Row label="Transport Allowance" value={formatCurrency(payslipData.calculations.allowance)} />
                    <Row label="Gross Earnings" value={formatCurrency(payslipData.grossSalary)} isBold />
                </div>
                <div>
                    <Row label="Tax" value={formatCurrency(payslipData.calculations.tax)} />
                    <Row label="Social Security" value={formatCurrency(payslipData.calculations.pf)} />
                    <Row label="Total Deductions" value={formatCurrency(payslipData.deductions)} isBold />
                </div>
                <div className="pt-4">
                     <div className="flex justify-between text-xl font-bold text-gray-900 pt-4 border-t">
                        <p>Net Pay</p>
                        <p className="font-mono">{formatCurrency(payslipData.netSalary)}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};


const PayslipModal: React.FC<{
  payslipData: PayslipData;
  onClose: () => void;
}> = ({ payslipData, onClose }) => {
    
    const handlePrint = () => {
        const printContents = document.getElementById('payslip-content')?.innerHTML;
        const pageTitle = `Payslip - ${payslipData.employee.name} - ${payslipData.month}`;
        if(printContents) {
            const printWindow = window.open('', '_blank');
            printWindow?.document.write(`<html><head><title>${pageTitle}</title><script src="https://cdn.tailwindcss.com"></script></head><body>`);
            printWindow?.document.write(printContents);
            printWindow?.document.write('</body></html>');
            printWindow?.document.close();
            printWindow?.print();
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
             <div id="payslip-content" className="hidden">
                  <PayslipBody payslipData={payslipData} />
             </div>
             
             <div className="bg-white rounded-lg shadow-xl w-full max-w-md relative">
                 <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10">
                    <XIcon className="w-5 h-5" />
                 </button>
                 
                 <PayslipBody payslipData={payslipData} />

                 <div className="px-8 pb-8 text-center">
                     <div className="inline-block p-1 border border-gray-300 rounded-lg">
                        <button onClick={handlePrint} className="px-6 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 font-semibold">
                            Download Payslip (PDF)
                        </button>
                     </div>
                 </div>
            </div>
        </div>
    );
};

const PayrollPage: React.FC = () => {
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [payrollRecord, setPayrollRecord] = useState<PayrollRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payslipData, setPayslipData] = useState<PayslipData | null>(null);
  const navigate = useNavigate();

  const handleRunPayroll = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPayrollRecord(null);

    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const selectedDate = new Date(year, month - 1);
    
    if (selectedDate > today) {
        setError("Cannot run payroll for a future month.");
        setLoading(false);
        return;
    }

    try {
      const record = await api.runPayroll(year, month);
      setPayrollRecord(record);
    } catch (err: any) {
      setError(err.message || 'Failed to run payroll.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleViewPayslip = async (employeeId: string) => {
      const monthStr = `${year}-${String(month).padStart(2, '0')}`;
      const data = await api.getPayslipData(monthStr, employeeId);
      if(data) setPayslipData(data);
      else alert("Could not load payslip data.")
  };

  const handleViewOverallSummary = () => {
    if (!payrollRecord) return;
    
    // Create a summary view
    const summaryContent = generateSummaryHTML(payrollRecord);
    const summaryWindow = window.open('', '_blank', 'width=800,height=600');
    
    if (summaryWindow) {
      summaryWindow.document.write(`
        <html>
          <head>
            <title>Payroll Summary - ${currentMonthLabel}</title>
            <script src="https://cdn.tailwindcss.com"></script>
          </head>
          <body class="bg-gray-100 p-8">
            ${summaryContent}
          </body>
        </html>
      `);
      summaryWindow.document.close();
    }
  };

  const handleDownloadSummary = () => {
    if (!payrollRecord) return;
    
    // Generate CSV content
    const csvContent = generateCSVContent(payrollRecord);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `payroll-summary-${year}-${String(month).padStart(2, '0')}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const generateSummaryHTML = (record: PayrollRecord): string => {
    const totalGross = record.entries.reduce((sum, entry) => sum + entry.grossSalary, 0);
    const totalDeductions = record.entries.reduce((sum, entry) => sum + entry.deductions, 0);
    const totalNet = record.entries.reduce((sum, entry) => sum + entry.netSalary, 0);
    
    return `
      <div class="bg-white rounded-lg shadow-lg p-8 max-w-4xl mx-auto">
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-gray-800">Payroll Summary</h1>
          <p class="text-lg text-gray-600">${currentMonthLabel}</p>
          <p class="text-sm text-gray-500">Generated on ${new Date().toLocaleDateString()}</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div class="bg-blue-50 p-4 rounded-lg text-center">
            <h3 class="text-sm font-medium text-blue-600">Total Employees</h3>
            <p class="text-2xl font-bold text-blue-800">${record.entries.length}</p>
          </div>
          <div class="bg-green-50 p-4 rounded-lg text-center">
            <h3 class="text-sm font-medium text-green-600">Total Gross</h3>
            <p class="text-2xl font-bold text-green-800">$${totalGross.toLocaleString('en-US')}</p>
          </div>
          <div class="bg-red-50 p-4 rounded-lg text-center">
            <h3 class="text-sm font-medium text-red-600">Total Deductions</h3>
            <p class="text-2xl font-bold text-red-800">$${totalDeductions.toLocaleString('en-US')}</p>
          </div>
          <div class="bg-purple-50 p-4 rounded-lg text-center">
            <h3 class="text-sm font-medium text-purple-600">Total Net Pay</h3>
            <p class="text-2xl font-bold text-purple-800">$${totalNet.toLocaleString('en-US')}</p>
          </div>
        </div>
        
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Gross Salary</th>
                <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Deductions</th>
                <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Net Salary</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              ${record.entries.map(entry => `
                <tr>
                  <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${entry.employeeName}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">$${entry.grossSalary.toLocaleString('en-US')}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">$${entry.deductions.toLocaleString('en-US')}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-900">$${entry.netSalary.toLocaleString('en-US')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  const generateCSVContent = (record: PayrollRecord): string => {
    const headers = ['Employee Name', 'Gross Salary', 'Deductions', 'Net Salary'];
    const rows = record.entries.map(entry => [
      entry.employeeName,
      entry.grossSalary.toString(),
      entry.deductions.toString(),
      entry.netSalary.toString()
    ]);
    
    const totalGross = record.entries.reduce((sum, entry) => sum + entry.grossSalary, 0);
    const totalDeductions = record.entries.reduce((sum, entry) => sum + entry.deductions, 0);
    const totalNet = record.entries.reduce((sum, entry) => sum + entry.netSalary, 0);
    
    const csvContent = [
      `Payroll Summary - ${currentMonthLabel}`,
      `Generated on: ${new Date().toLocaleDateString()}`,
      '',
      headers.join(','),
      ...rows.map(row => row.join(',')),
      '',
      `Total Employees: ${record.entries.length}`,
      `Total Gross: ${totalGross}`,
      `Total Deductions: ${totalDeductions}`,
      `Total Net Pay: ${totalNet}`
    ].join('\n');
    
    return csvContent;
  };

  const handleMonthChange = (increment: number) => {
        const newDate = new Date(year, month - 1 + increment);
        setYear(newDate.getFullYear());
        setMonth(newDate.getMonth() + 1);
        setPayrollRecord(null);
        setError(null);
  };
  
  const currentMonthLabel = new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' });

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
            <div className="bg-gray-800 p-4 sm:p-6 rounded-lg shadow-lg max-w-4xl mx-auto text-white">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
                    <div className="flex items-center space-x-2">
                        <button onClick={() => handleMonthChange(-1)} className="p-2 rounded-full hover:bg-gray-700" aria-label="Previous month">
                          <ChevronLeftIcon className="w-5 h-5"/>
                        </button>
                        <span className="font-semibold text-lg whitespace-nowrap">Month: {currentMonthLabel}</span>
                        <button onClick={() => handleMonthChange(1)} className="p-2 rounded-full hover:bg-gray-700" aria-label="Next month">
                          <ChevronRightIcon className="w-5 h-5"/>
                        </button>
                    </div>
                    
                    <button
                        onClick={handleRunPayroll}
                        disabled={loading}
                        className="px-5 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-500 disabled:bg-gray-400 font-semibold w-full sm:w-auto"
                    >
                        {loading ? 'Generating...' : 'Generate Payroll'}
                    </button>
                </div>

                {error && <p className="mb-4 text-sm text-red-500 text-center">{error}</p>}
                
                <h2 className="text-xl font-bold mb-4">Payroll Run Summary</h2>

                <div className="overflow-x-auto">
                    <div className="min-w-full">
                        {/* Header */}
                        <div className="flex px-4 py-3 text-sm font-semibold text-gray-400 uppercase tracking-wider">
                            <div className="flex-1">Employee Name</div>
                            <div className="w-32 text-right">Gross Salary</div>
                            <div className="w-32 text-right">Deductions</div>
                            <div className="w-32 text-right">Net Salary</div>
                            <div className="w-12 text-right"></div>
                        </div>
                        {/* Body */}
                        <div className="text-gray-200">
                            {payrollRecord && payrollRecord.entries.length > 0 ? (
                                payrollRecord.entries.map(entry => (
                                    <tr key={entry.employeeId} className="flex items-center px-4 py-4 border-t border-gray-700">
                                        <td className="flex-1 font-medium">{entry.employeeName}</td>
                                        <td className="w-32 text-right">${entry.grossSalary.toLocaleString('en-US')}</td>
                                        <td className="w-32 text-right">${entry.deductions.toLocaleString('en-US')}</td>
                                        <td className="w-32 text-right font-semibold">${entry.netSalary.toLocaleString('en-US')}</td>
                                        <td className="w-12 text-right">
                                            <button onClick={() => handleViewPayslip(entry.employeeId)} className="text-gray-400 hover:text-white">
                                               <ChevronUpIcon className="w-4 h-4"/>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <div className="text-center py-8 text-gray-400">
                                    {loading ? 'Loading...' : 'Run payroll to see the summary.'}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                
                {/* Overall Summary Actions - Show only when payroll is generated */}
                {payrollRecord && payrollRecord.entries.length > 0 && (
                    <div className="mt-6 pt-4 border-t border-gray-700">
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                            <div className="text-sm text-gray-300">
                                <p>Total Employees: {payrollRecord.entries.length}</p>
                                <p>Total Gross: ${payrollRecord.entries.reduce((sum, entry) => sum + entry.grossSalary, 0).toLocaleString('en-US')}</p>
                                <p>Total Net: ${payrollRecord.entries.reduce((sum, entry) => sum + entry.netSalary, 0).toLocaleString('en-US')}</p>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => handleViewOverallSummary()}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-semibold"
                                >
                                    View Overall Summary
                                </button>
                                <button
                                    onClick={() => handleDownloadSummary()}
                                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 font-semibold"
                                >
                                    Download Summary
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
            {payslipData && <PayslipModal payslipData={payslipData} onClose={() => setPayslipData(null)} />}
        </div>
    </div>
  );
};

export default PayrollPage;