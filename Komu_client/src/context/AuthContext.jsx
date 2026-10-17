import { createContext, useContext, useEffect, useState, useCallback } from "react";
import API_BASE_URL from "../services/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    const fetchMe = useCallback(async () => {
        setAuthLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/auth/me.php`, {
                credentials: "include",
            });

            const result = await response.json();

            if (response.ok && result.success) {
                setUser(result.data);
            } else {
                setUser(null);
            }
        } catch {
            setUser(null);
        } finally {
            setAuthLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMe();
    }, [fetchMe]);

    const login = async (credentials) => {
        const response = await fetch(`${API_BASE_URL}/auth/login.php`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(credentials),
        });

        const result = await response.json();

        if (response.ok && result.success) {
            await fetchMe();
        }

        return result;
    };

    const logout = async () => {
        const response = await fetch(`${API_BASE_URL}/auth/logout.php`, {
            method: "POST",
            credentials: "include",
        });

        const result = await response.json();
        setUser(null);
        return result;
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                login,
                logout,
                authLoading,
                refreshUser: fetchMe,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}