import {
    createContext,
    useContext,
    useState,
    type ReactNode,
    useEffect,
    useRef,
    useCallback,
} from 'react';
import {
    type AuthContextType,
    type User,
    type AuthResponse,
} from '../types/types';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Refresh token 1 minute before expiry (14 minutes for a 15-minute token)
const TOKEN_REFRESH_INTERVAL = 14 * 60 * 1000;

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    // SECURITY: Token is stored ONLY in React state (RAM).
    // It will be lost on page refresh, but restored via the HttpOnly cookie.
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);

    // Start with loading = true to prevent UI flickering before session is restored
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const refreshIntervalRef = useRef<number | null>(null);

    // Helper to normalize user data structure from backend
    const parseUser = (userData: any): User => ({
        id: userData.id,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        name: `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || userData.email,
        roles: userData.roles || [],
        profilePictureUrl: userData.profilePictureUrl,
        mustChangePassword: userData.mustChangePassword ?? false,
    });

    // 1. Fetch current user details using the Access Token
    const fetchMe = useCallback(async (accessToken: string) => {
        try {
            const response = await fetch('/api/auth/me', {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const userData = await response.json();
                setUser(parseUser(userData));
            }
        } catch (error) {
            console.error('Error fetching user details', error);
            // If fetching user fails, we might want to logout, but let's keep it safe for now
        }
    }, []);

    // 2. Refresh Access Token (The Core Security Mechanism)
    // This uses the HttpOnly cookie which JS cannot access directly.
    const refreshAccessToken = useCallback(async (): Promise<string | null> => {
        try {
            const response = await fetch('/api/auth/refresh', {
                method: 'POST',
                credentials: 'include', // CRITICAL: This sends the HttpOnly cookie to the backend
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                // If refresh fails (e.g., cookie expired), user is considered logged out
                return null;
            }

            const data = await response.json();
            const newToken = data.accessToken;

            if (newToken) {
                // SECURITY: Update token in RAM only. NEVER save to localStorage.
                setToken(newToken);
                return newToken;
            }
            return null;
        } catch (error) {
            console.error('Token refresh error:', error);
            return null;
        }
    }, []);

    // 3. Setup interval to refresh token silently before it expires
    const startRefreshInterval = useCallback(() => {
        // Clear existing interval if any
        if (refreshIntervalRef.current) {
            clearInterval(refreshIntervalRef.current);
        }

        refreshIntervalRef.current = window.setInterval(async () => {
            const newToken = await refreshAccessToken();
            if (!newToken) {
                // If refresh fails during the interval, force logout
                logout();
            }
        }, TOKEN_REFRESH_INTERVAL);
    }, [refreshAccessToken]); // Dependencies ensure fresh closure

    const stopRefreshInterval = useCallback(() => {
        if (refreshIntervalRef.current) {
            clearInterval(refreshIntervalRef.current);
            refreshIntervalRef.current = null;
        }
    }, []);

    // 4. Initialization Logic (Run once on app start)
    useEffect(() => {
        const initAuth = async () => {
            // Attempt to restore session from HttpOnly cookie
            const accessToken = await refreshAccessToken();

            if (accessToken) {
                // If we got a token, fetch user data and start the timer
                await fetchMe(accessToken);
                startRefreshInterval();
            }

            // Initialization done, allow app to render
            setIsLoading(false);
        };

        initAuth();

        // Cleanup on unmount
        return () => {
            stopRefreshInterval();
        };
    }, [refreshAccessToken, fetchMe, startRefreshInterval, stopRefreshInterval]);

    // 5. Login Function
    const login = async (email: string, password: string) => {
        setIsLoading(true);
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                credentials: 'include', // Important to receive the HttpOnly cookie
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
                let errorMessage = 'Login failed. Please check your credentials.';
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.message || errorMessage;
                } catch {}
                throw new Error(errorMessage);
            }

            const data: AuthResponse = await response.json();
            const accessToken = data.accessToken;

            // Save to State (RAM)
            setToken(accessToken);

            // SECURITY: Removed localStorage.setItem('authToken', ...) to prevent XSS token theft.

            // Fetch full user profile immediately
            await fetchMe(accessToken);

            // Start the background refresh timer
            startRefreshInterval();
        } catch (error) {
            // Reset state on error
            setToken(null);
            setUser(null);
            console.error('Login error:', error);
            if (error instanceof Error) {
                throw error;
            } else {
                throw new Error('An unknown error occurred during login.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    // 6. Logout Function
    const logout = async () => {
        stopRefreshInterval();

        try {
            // Tell backend to delete the refresh token cookie
            await fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                },
            });
        } catch (error) {
            console.warn('Logout API call failed:', error);
        }

        // Clear local state
        setUser(null);
        setToken(null);
        // localStorage cleanup is not needed as we don't store secrets there anymore
    };

    const refreshUser = async () => {
        if (token) {
            await fetchMe(token);
        }
    };

    return (
        <AuthContext.Provider
            value={{ user, token, isLoading, login, logout, refreshUser }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
