import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useUserContext } from '../../context/UserContext';

const ProtectedRoute = ({ children, requireAdmin = false }) => {
    const { user: adminUser, loading: adminLoading } = useAdminAuth();
    const { user: regularUser, loading: userLoading } = useUserContext();
    const location = useLocation();

    // Determine which context to use based on route
    const isAdminRoute = location.pathname.startsWith('/admin');
    
    // For admin routes, use AdminAuthContext
    if (isAdminRoute) {
        if (adminLoading) {
            return (
                <div className="min-h-screen flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
                </div>
            );
        }

        if (!adminUser || adminUser.role !== 'ADMIN') {
            return <Navigate to="/admin/login" state={{ from: location }} replace />;
        }

        return children;
    }

    // For regular routes, use UserContext
    if (userLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
            </div>
        );
    }

    if (!regularUser) {
        // Redirect to login page (you might want to create a login page for regular users)
        return <Navigate to="/" state={{ from: location }} replace />;
    }

    // If requireAdmin is true, check if user has admin role
    if (requireAdmin && regularUser.role !== 'ADMIN') {
        return <Navigate to="/" replace />;
    }

    return children;
};

export default ProtectedRoute;