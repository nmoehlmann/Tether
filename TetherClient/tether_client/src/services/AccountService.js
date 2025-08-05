import Account from '../models/Account'
import {api} from './AxiosService'
import { authService } from './AuthService'

class AccountService {
    async authenticateAccount(username, password) {
        try {
            const body = {
                username: username,
                password: password
            }
            const res = await api.post(`/api/account/authenticate`, body)
            
            // The response should contain { account, token, expiresAt }
            const authResponse = res.data;
            
            // Store the token and user data
            authService.setAuthData(authResponse.token, authResponse.account);
            
            return authResponse; // Return the full auth response for the context
        } catch (error) {
            console.error('Authentication failed:', error.response?.data || error.message)
            throw error
        }
    }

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
            
            // Update stored auth data if this is the current user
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

    logout() {
        try {
            // Clear JWT token and user data
            authService.clearAuthData();
            console.log('User logged out successfully');
        } catch (error) {
            console.error('Failed to log out:', error)
            throw error
        }
    }
}

export const accountService = new AccountService()
export const accountsService = accountService // Alias for consistency