import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/auth';

const ProtectedRoute = () => {
    const { user, token, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div>
                <h2>
                    Loading...
                </h2>
            </div>
        )
    }

    if (!user && !token) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
