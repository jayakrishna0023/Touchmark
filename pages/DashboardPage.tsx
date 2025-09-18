import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { UsersIcon, CogIcon, DocumentTextIcon } from '../components/icons';
import { Link } from 'react-router-dom';

interface DashboardStats {
    activeEmployeeCount: number;
}

const StatCard: React.FC<{
    to: string;
    icon: React.ElementType;
    title: string;
    description: string;
    value?: string;
    buttonText: string;
}> = ({ to, icon: Icon, title, description, value, buttonText }) => {
    // Define button colors based on button text
    const getButtonStyles = (text: string) => {
        switch (text) {
            case 'View All':
                return 'bg-blue-600 text-white hover:bg-blue-700';
            case 'Configure':
                return 'bg-green-500 text-white hover:bg-green-600';
            case 'Run Payroll':
                return 'bg-orange-500 text-white hover:bg-orange-600';
            default:
                return 'bg-gray-800 text-white hover:bg-gray-900';
        }
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-md flex flex-col justify-between transition-all hover:shadow-xl hover:scale-105">
            <div>
                <div className="flex items-start mb-4">
                    <div className="bg-gray-100 rounded-md p-3 mr-4">
                        <Icon className="w-6 h-6 text-gray-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
                      <p className="text-sm text-gray-500">{description}</p>
                    </div>
                </div>
                
                {value && <p className="text-4xl font-bold text-gray-900 my-4">{value}</p>}
            </div>
            <Link 
                to={to} 
                className={`w-full mt-auto text-center px-4 py-2 rounded-md transition-colors ${getButtonStyles(buttonText)}`}
            >
                {buttonText}
            </Link>
        </div>
    );
};


const DashboardPage: React.FC = () => {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                setLoading(true);
                setError(null);
                
                // First check if backend is reachable
                try {
                    const healthResponse = await fetch('http://localhost:3001/api/health');
                    if (!healthResponse.ok) {
                        throw new Error('Backend server is not responding');
                    }
                } catch (healthError) {
                    throw new Error('Cannot connect to backend server. Please make sure the server is running on port 3001.');
                }
                
                const data = await api.getDashboardStats();
                console.log('Dashboard stats received:', data);
                setStats({ activeEmployeeCount: data.activeEmployeeCount });
            } catch (err: any) {
                console.error('Dashboard stats error:', err);
                setError(err.message || 'Failed to load dashboard data.');
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center p-8">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center p-8">
                <div className="text-center">
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        <p className="font-bold">Error</p>
                        <p>{error}</p>
                        <button 
                            onClick={() => window.location.reload()} 
                            className="mt-2 bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
                        >
                            Retry
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard 
                    to="/employees"
                    icon={UsersIcon}
                    title="Employees"
                    description="Total active employees"
                    value={stats?.activeEmployeeCount.toString() || '0'}
                    buttonText="View All"
                />
                <StatCard 
                    to="/salary-setup"
                    icon={CogIcon}
                    title="Salary Setup"
                    description="Configure salary structures"
                    buttonText="Configure"
                />
                <StatCard 
                    to="/payroll"
                    icon={DocumentTextIcon}
                    title="Payroll"
                    description="Process payroll for the current period"
                    buttonText="Run Payroll"
                />
            </div>
        </div>
    );
};

export default DashboardPage;