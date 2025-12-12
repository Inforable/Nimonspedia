import { useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useNavigate } from 'react-router-dom';

const LoginAdmin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const { login } = useAdminAuth();
    const navigate = useNavigate();

    const validatePassword = (pwd) => {
        const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        return regex.test(pwd);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!validatePassword(password)) {
            setError('Password harus min 8 karakter, mengandung huruf besar, kecil, angka, dan simbol.');
            return; 
        }

        setIsLoading(true);

        try {
            const result = await login(email, password);
        
            if (result.success) {
                navigate('/admin'); 
            } else {
                setError(result.message || 'Email atau password salah'); // Pesan readable
            }
        } catch (err) {
            setError('Terjadi kesalahan pada server');
        } finally {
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
                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"} 
                                required
                                className="form-control"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 px-3 flex items-center text-sm text-gray-500 hover:text-gray-700"
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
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