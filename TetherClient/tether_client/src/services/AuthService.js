import { jwtDecode } from 'jwt-decode'

class AuthService {
    constructor() {
        this.TOKEN_KEY = 'tether_jwt_token'
        this.USER_KEY = 'tether_user_data'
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
        console.log('🔐 [AUTH-SERVICE] Getting user data from localStorage:', userData)
        const user = userData ? JSON.parse(userData) : null;
        console.log('🔐 [AUTH-SERVICE] Parsed user:', user)
        return user;
    }

    // Remove token and user data
    clearAuthData() {
        localStorage.removeItem(this.TOKEN_KEY);
        localStorage.removeItem(this.USER_KEY);
    }

    // Check if user is authenticated
    isAuthenticated() {
        const token = this.getToken();
        console.log('🔐 [AUTH-SERVICE] Checking authentication, token exists:', !!token)
        
        if (!token) return false;

        try {
            const decoded = jwtDecode(token);
            const currentTime = Date.now() / 1000;
            
            console.log('🔐 [AUTH-SERVICE] Token decoded, expires at:', decoded.exp, 'current time:', currentTime)
            
            // Check if token is expired
            if (decoded.exp < currentTime) {
                console.log('🔐 [AUTH-SERVICE] Token is expired, clearing auth data')
                this.clearAuthData();
                return false;
            }
            
            console.log('🔐 [AUTH-SERVICE] Token is valid')
            return true;
        } catch (error) {
            console.error('🔐 [AUTH-SERVICE] Error decoding token:', error);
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
        const token = this.getToken()
        return token ? `Bearer ${token}` : null
    }

    // Update stored user data (for profile updates)
    updateUserData(user) {
        localStorage.setItem(this.USER_KEY, JSON.stringify(user))
    }

    // Alias for getUser() for consistency
    getCurrentUser() {
        return this.getUser()
    }
}

export const authService = new AuthService()
