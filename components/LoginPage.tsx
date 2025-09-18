
import React, { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { authAPI } from '../services/api';
import { DollarSignIcon } from './icons';

const MAX_LOGIN_ATTEMPTS = 5;

const LoginPage: React.FC = () => {
    const [email, setEmail] = useState('admin@zenith.com');
    const [password, setPassword] = useState('password123');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [loginAttempts, setLoginAttempts] = useState(0);
    const [isLocked, setIsLocked] = useState(false);
    const navigate = useNavigate();
    const { login } = useAuth();

    useEffect(() => {
        if (loginAttempts >= MAX_LOGIN_ATTEMPTS) {
            setIsLocked(true);
            const timer = setTimeout(() => {
                setIsLocked(false);
                setLoginAttempts(0);
                setError('Account unlocked. You can try again.');
            }, 30000); // Lock for 30 seconds
            return () => clearTimeout(timer);
        }
    }, [loginAttempts]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (isLocked) {
            setError('Account is temporarily locked due to too many failed login attempts.');
            return;
        }
        setIsLoading(true);
        setError('');

        try {
            const response = await authAPI.login(email, password);
            if (response.success && response.token) {
                login(response.token);
                navigate('/');
            }
        } catch (err: any) {
            setLoginAttempts(prev => prev + 1);
            const attemptsLeft = MAX_LOGIN_ATTEMPTS - (loginAttempts + 1);
            if (attemptsLeft > 0) {
                setError(`Invalid credentials. ${attemptsLeft} attempts remaining.`);
            } else {
                setError('Account locked for 30 seconds.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-lg">
                <div className="text-center">
                    
                    <h2 className="text-3xl font-bold text-gray-900">Payroll Management</h2>
                </div>
                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    <div className="rounded-md shadow-sm -space-y-px">
                        <div>
                            <label htmlFor="email-address" className="sr-only">Email address</label>
                            <input
                                id="email-address"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                                placeholder="Email address (admin@zenith.com)"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="password" className="sr-only">Password</label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                                placeholder="Password (password123)"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>
                    
                    {error && <p className="text-sm text-red-600 text-center">{error}</p>}

                    <div>
                        <button
                            type="submit"
                            disabled={isLoading || isLocked}
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-300 disabled:cursor-not-allowed"
                        >
                            {isLoading ? 'Signing in...' : 'Sign in'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default LoginPage;
