import { authService } from './AuthService';
import { accountService } from './AccountService';

class TokenRefreshService {
    constructor() {
        this.refreshTimer = null;
        this.isRefreshing = false;
    }

    // Start automatic token refresh checking
    startTokenRefresh() {
        this.stopTokenRefresh(); // Clear any existing timer
        
        // Check every 5 minutes if token needs refresh
        this.refreshTimer = setInterval(() => {
            this.checkAndRefreshToken();
        }, 5 * 60 * 1000); // 5 minutes
    }

    // Stop automatic token refresh
    stopTokenRefresh() {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
            this.refreshTimer = null;
        }
    }

    // Check if token needs refresh and do it
    async checkAndRefreshToken() {
        if (this.isRefreshing) return;

        try {
            const token = authService.getToken();
            if (!token) return;

            // If token is expiring soon, try to validate/refresh it
            if (authService.isTokenExpiringSoon()) {
                console.log('Token expiring soon, validating...');
                
                this.isRefreshing = true;
                
                try {
                    const validationResponse = await accountService.validateToken(token);
                    
                    if (validationResponse && validationResponse.token) {
                        // Update with new token if provided
                        authService.setAuthData(validationResponse.token, validationResponse.account);
                        console.log('Token refreshed successfully');
                    }
                } catch (error) {
                    console.log('Token validation failed, user will need to re-login');
                    authService.clearAuthData();
                    window.dispatchEvent(new CustomEvent('auth:logout'));
                }
            }
        } catch (error) {
            console.error('Error during token refresh check:', error);
        } finally {
            this.isRefreshing = false;
        }
    }

    // Manual token refresh
    async refreshToken() {
        return this.checkAndRefreshToken();
    }
}

export const tokenRefreshService = new TokenRefreshService();
