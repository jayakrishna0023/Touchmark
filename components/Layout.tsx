import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { MenuIcon, UserCircleIcon, LogoutIcon } from './icons';

const Header: React.FC = () => {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="bg-white shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center">
                         <button className="md:hidden mr-4 text-gray-500" aria-label="Open menu">
                             <MenuIcon />
                         </button>
                        <a href="#/" className="flex items-center text-xl font-bold text-gray-800">
                            Payroll Management
                        </a>
                    </div>
                    <div className="flex items-center space-x-2 sm:space-x-4">
                        <UserCircleIcon className="w-8 h-8 text-gray-400"/>
                        <button
                            onClick={handleLogout}
                            className="inline-flex items-center px-2 sm:px-3 py-2 border border-transparent text-sm font-medium rounded-md text-gray-700 hover:bg-gray-100 focus:outline-none"
                        >
                            <LogoutIcon className="mr-0 sm:mr-2 h-5 w-5" />
                            <span className="hidden sm:inline">Logout</span>
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
};


const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-100">
      <Header />
      <main className="py-10">
        <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
           {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
