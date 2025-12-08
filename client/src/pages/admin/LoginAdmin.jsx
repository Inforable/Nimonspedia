import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const LoginAdmin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        // login
        const result = await login(email, password);
    
        if (result.success) {
            navigate('/admin'); // Redirect ke dashboard
    } else {
            setError(result.message);
            setIsLoading(false);
        }
    };

    return (
        <div 
            className="min-h-screen flex items-center justify-center p-4"
            style={{ background: 'var(--color-bg-light)' }}
        >
            <div className="card w-full max-w-md">
        
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold" style={{ color: 'var(--color-primary)' }}>
                        Nimonspedia
                    </h1>
                    <p className="text-secondary mt-2">Admin Portal Access</p>
                </div>

                {/* Error Alert */}
                {error && (
                    <div 
                        className="mb-6 p-4 rounded-md text-sm"
                        style={{ 
                            background: 'var(--danger-light)', 
                            color: 'var(--danger-color)',
                            border: '1px solid var(--danger-color)'
                        }}
                    >
                        {error}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            required
                            className="form-control"
                            placeholder="admin@nimonspedia.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            required
                            className="form-control"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <button 
                        type="submit" 
                        className="btn btn-primary w-full"
                        disabled={isLoading}
                    >
                        {isLoading ? 'Processing...' : 'Sign In to Dashboard'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default LoginAdmin;