import { jwtDecode } from 'jwt-decode';

class AuthService {
    constructor() {
        this.TOKEN_KEY = 'tether_jwt_token';
        this.USER_KEY = 'tether_user_data';
    }

    // Store token and user data
    setAuthData(token, user) {
        localStorage.setItem(this.TOKEN_KEY, token);
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    }

    // Get stored token
    getToken() {
        return localStorage.getItem(this.TOKEN_KEY);
    }

    // Get stored user data
    getUser() {
        const userData = localStorage.getItem(this.USER_KEY);
        return userData ? JSON.parse(userData) : null;
    }

    // Remove token and user data
    clearAuthData() {
        localStorage.removeItem(this.TOKEN_KEY);
        localStorage.removeItem(this.USER_KEY);
    }

    // Check if user is authenticated
    isAuthenticated() {
        const token = this.getToken();
        if (!token) return false;

        try {
            const decoded = jwtDecode(token);
            const currentTime = Date.now() / 1000;
            
            // Check if token is expired
            if (decoded.exp < currentTime) {
                this.clearAuthData();
                return false;
            }
            
            return true;
        } catch (error) {
            console.error('Error decoding token:', error);
            this.clearAuthData();
            return false;
        }
    }

    // Get user ID from token
    getUserIdFromToken() {
        const token = this.getToken();
        if (!token) return null;

        try {
            const decoded = jwtDecode(token);
            return decoded.sub || decoded.userId || decoded.id;
        } catch (error) {
            console.error('Error decoding token:', error);
            return null;
        }
    }

    // Get token expiration date
    getTokenExpirationDate() {
        const token = this.getToken();
        if (!token) return null;

        try {
            const decoded = jwtDecode(token);
            return new Date(decoded.exp * 1000);
        } catch (error) {
            console.error('Error decoding token:', error);
            return null;
        }
    }

    // Check if token will expire soon (within 5 minutes)
    isTokenExpiringSoon() {
        const expirationDate = this.getTokenExpirationDate();
        if (!expirationDate) return true;

        const currentTime = new Date();
        const fiveMinutesFromNow = new Date(currentTime.getTime() + 5 * 60 * 1000);
        
        return expirationDate <= fiveMinutesFromNow;
    }

    // Get authorization header
    getAuthHeader() {
        const token = this.getToken();
        return token ? `Bearer ${token}` : null;
    }
}

export const authService = new AuthService();
