import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthScreenSkeleton from "./AuthScreenSkeleton";

export default function PublicOnlyRoute({ children }) {
    const { user, authLoading } = useAuth();

    if (authLoading) {
        return <AuthScreenSkeleton />;
    }

    if (user) {
        return <Navigate to="/feed" replace />;
    }

    return children;
}