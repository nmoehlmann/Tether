import Account from '../models/Account'
import {api} from './AxiosService'
import { authService } from './AuthService'

/**
 * AccountService - Handles all user account operations (auth, registration, profile updates)
 */
class AccountService {
    
    /**
     * Authenticate user with username/password
     * Returns auth response with user data and JWT token
     */
    async authenticateAccount(username, password) {
        try {
            const body = {
                username: username,
                password: password
            }
            const res = await api.post(`/api/account/authenticate`, body)
            const authResponse = res.data;
            
            // Store token and user data locally for future requests
            authService.setAuthData(authResponse.token, authResponse.account);
            
            return authResponse;
            
        } catch (error) {
            console.error('Authentication failed:', error.response?.data || error.message)
            throw error
        }
    }

    /**
     * Validate JWT token with server
     */
    async validateToken(token) {
        try {
            const body = { token: token }
            const res = await api.post(`/api/account/validate-token`, body)
            return res.data;
        } catch (error) {
            console.error('Token validation failed:', error.response?.data || error.message)
            throw error
        }
    }

    /**
     * Register new user account
     */
    async registerAccount(name, email, username, password, birthday) {
        try {
            const body = {
                name: name,
                email: email,
                username: username,
                password: password,
                birthday: birthday
            }
            const res = await api.post(`/api/account`, body)
            const account = new Account(res.data)
            return account
            
        } catch (error) {
            console.error('Registration failed:', error.response?.data || error.message)
            throw error
        }
    }

    /**
     * Get current authenticated user's account data
     */
    async getCurrentAccount() {
        try {
            const res = await api.get(`/api/account/current`)
            const account = new Account(res.data)
            return account
        } catch (error) {
            console.error('Failed to get current account:', error.response?.data || error.message)
            throw error
        }
    }

    /**
     * Update user account data
     */
    async updateAccount(accountData) {
        try {
            const res = await api.put(`/api/account/${accountData.id}`, accountData)
            const account = new Account(res.data)
            return account
        } catch (error) {
            console.error('Failed to update account:', error.response?.data || error.message)
            throw error
        }
    }

    /**
     * Update user profile and sync with local auth data if it's the current user
     */
    async updateUserProfile(userId, profileData) {
        try {
            const body = {
                displayName: profileData.displayName,
                email: profileData.email,
                username: profileData.username,
                birthday: profileData.birthday
            }
            const res = await api.put(`/api/account/${userId}`, body)
            const account = new Account(res.data)
            
            // Update local auth data if this is the current user
            const currentUser = authService.getCurrentUser()
            if (currentUser && currentUser.id === userId) {
                authService.updateUserData(account)
            }
            
            return account
        } catch (error) {
            console.error('Failed to update user profile:', error.response?.data || error.message)
            throw error
        }
    }

    /**
     * Batch fetch multiple users by their IDs
     */
    async getUsersByIds(userIds) {
        try {
            console.log('AccountService: Fetching users for IDs:', userIds);
            const res = await api.post(`/api/account/batch`, { userIds })
            console.log('AccountService: Raw response:', res.data);
            const accounts = res.data.map(accountData => new Account(accountData))
            console.log('AccountService: Mapped accounts:', accounts);
            return accounts
        } catch (error) {
            console.error('Failed to get users by IDs:', error.response?.data || error.message)
            throw error
        }
    }

    /**
     * Logout user by clearing local auth data
     */
    logout() {
        try {
            authService.clearAuthData();
            console.log('User logged out successfully');
        } catch (error) {
            console.error('Failed to log out:', error)
            throw error
        }
    }
}

// Export singleton instance of AccountService for use throughout the app
export const accountService = new AccountService()

// Export alias for consistency with other service naming patterns
export const accountsService = accountService