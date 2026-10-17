import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthScreenSkeleton from "./AuthScreenSkeleton";

export default function RoleProtectedRoute({ allowedRoles = [], children }) {
    const { user, authLoading } = useAuth();
    const location = useLocation();

    if (authLoading) {
        return <AuthScreenSkeleton />;
    }

    if (!user) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    if (!allowedRoles.includes(user.role)) {
        return <Navigate to="/feed" replace />;
    }

    return children;
}