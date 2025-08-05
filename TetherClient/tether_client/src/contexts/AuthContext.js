import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/AuthService';
import { tokenRefreshService } from '../services/TokenRefreshService';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Initialize auth state from localStorage
    useEffect(() => {
        const initializeAuth = () => {
            try {
                console.log('🔐 [AUTH] Initializing authentication...')
                
                const isAuth = authService.isAuthenticated()
                console.log('🔐 [AUTH] Is authenticated:', isAuth)
                
                if (isAuth) {
                    const user = authService.getUser();
                    console.log('🔐 [AUTH] Retrieved user:', user)
                    setCurrentUser(user);
                    setIsAuthenticated(true);
                    
                    // Start token refresh service
                    tokenRefreshService.startTokenRefresh();
                } else {
                    console.log('🔐 [AUTH] Not authenticated, clearing auth data')
                    authService.clearAuthData();
                }
            } catch (error) {
                console.error('🔐 [AUTH] Error initializing auth:', error);
                authService.clearAuthData();
            } finally {
                setIsLoading(false);
            }
        };

        initializeAuth();
    }, []);

    // Login function
    const login = (authResponse) => {
        try {
            const { token, account } = authResponse;
            authService.setAuthData(token, account);
            setCurrentUser(account);
            setIsAuthenticated(true);
            
            // Start token refresh service
            tokenRefreshService.startTokenRefresh();
            
            console.log('User logged in successfully:', account);
        } catch (error) {
            console.error('Error during login:', error);
            throw error;
        }
    };

    // Logout function
    const logout = () => {
        try {
            authService.clearAuthData();
            setCurrentUser(null);
            setIsAuthenticated(false);
            
            // Stop token refresh service
            tokenRefreshService.stopTokenRefresh();
            
            console.log('User logged out successfully');
        } catch (error) {
            console.error('Error during logout:', error);
        }
    };

    // Update user data
    const updateUser = (userData) => {
        try {
            const token = authService.getToken();
            if (token) {
                authService.setAuthData(token, userData);
                setCurrentUser(userData);
            }
        } catch (error) {
            console.error('Error updating user data:', error);
        }
    };

    // Check if token is expired and logout if necessary
    useEffect(() => {
        if (isAuthenticated && !authService.isAuthenticated()) {
            logout();
        }
    }, [isAuthenticated]);

    const value = {
        isAuthenticated,
        currentUser,
        isLoading,
        login,
        logout,
        updateUser,
        getToken: () => authService.getToken(),
        getAuthHeader: () => authService.getAuthHeader(),
        isTokenExpiringSoon: () => authService.isTokenExpiringSoon()
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
