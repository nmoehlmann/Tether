import axios from 'axios'
import { authService } from './AuthService'

export const api = axios.create({
    baseURL: 'http://localhost:5025',
    timeout: 8000,
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: true
})

// adds request interceptor for debugging and JWT tokens
api.interceptors.request.use(
    (config) => {
        console.log('API Request:', config.method.toUpperCase(), config.url);
        
        // Add JWT token to requests if available
        const authHeader = authService.getAuthHeader();
        if (authHeader) {
            config.headers.Authorization = authHeader;
        }
        
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// adds response interceptor for error handling and token expiration
api.interceptors.response.use(
    (response) => response,
    (error) => {
        console.error('API Error:', error.response?.data || error.message);
        
        // Handle 401 unauthorized responses (token expired/invalid)
        if (error.response?.status === 401) {
            // Clear invalid auth data
            authService.clearAuthData();
            
            // Only redirect to login if not already on auth endpoints
            const isAuthEndpoint = error.config?.url?.includes('/authenticate') || 
                                 error.config?.url?.includes('/validate-token');
            
            if (!isAuthEndpoint) {
                // Optionally trigger a global logout event here
                window.dispatchEvent(new CustomEvent('auth:logout'));
            }
        }
        
        return Promise.reject(error);
    }
);