import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Activate = () => {
    const { token } = useParams();
    const [status, setStatus] = useState('activating');
    const navigate = useNavigate();

    useEffect(() => {
        const activateAccount = async () => {
            try {
                const res = await api.put(`/auth/activate/${token}`);
                // If API returns token, we could auto-login, but safer to ask user to login or use the token.
                // My controller sends token!
                if (res.data.token) {
                    localStorage.setItem('token', res.data.token);
                    // Force refresh or update context (would need a method in context to set token)
                    // Ideally, context should listen to localstorage or have a setToken method exposed.
                    // For now, let's redirect to dashboard which will pick it up or just redirect to login for clarity.
                    setStatus('success');
                    toast.success('Account activated successfully!');
                    // Wait a bit then navigate
                    setTimeout(() => {
                        navigate('/');
                        window.location.reload(); // To pick up token in context
                    }, 2000);
                }
            } catch (err) {
                setStatus('error');
                toast.error(err.response?.data?.error || 'Activation failed');
            }
        };
        activateAccount();
    }, [token, navigate]);

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md text-center">
                <h2 className="text-2xl font-bold mb-4">Account Activation</h2>
                {status === 'activating' && <p>Activating your account...</p>}
                {status === 'success' && (
                    <div>
                        <p className="text-green-600 mb-4">Your account has been activated!</p>
                        <p className="text-sm">Redirecting to dashboard...</p>
                    </div>
                )}
                {status === 'error' && (
                    <div>
                        <p className="text-red-600 mb-4">Activation failed or token expired.</p>
                        <Link to="/login" className="text-blue-600 hover:underline">
                            Go to Login
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Activate;
