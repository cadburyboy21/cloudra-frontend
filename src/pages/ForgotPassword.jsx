import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { toast } from 'react-toastify';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [sent, setSent] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/auth/forgotpassword', { email });
            setSent(true);
            toast.success('Reset link sent to email');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Error sending email');
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-center mb-6">Reset Password</h2>
                {!sent ? (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <p className="text-gray-600 text-sm">Enter your email to receive a reset link.</p>
                        <input
                            type="email"
                            required
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Email address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <button
                            type="submit"
                            className="w-full py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                            Send Reset Link
                        </button>
                        <div className="text-center mt-4">
                            <Link to="/login" className="text-blue-600 text-sm hover:underline">Back to Login</Link>
                        </div>
                    </form>
                ) : (
                    <div className="text-center">
                        <p className="text-green-600 mb-4">Email sent! Check your inbox.</p>
                        <Link to="/login" className="text-blue-600 hover:underline">Return to Login</Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ForgotPassword;
