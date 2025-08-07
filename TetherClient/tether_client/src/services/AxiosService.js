import axios from 'axios'
import { authService } from './AuthService'

// Dynamically determine the API base URL
const getApiBaseUrl = () => {
    // If environment variable is set (for local development), use it
    if (process.env.REACT_APP_API_BASE_URL) {
        return process.env.REACT_APP_API_BASE_URL;
    }
    
    // Otherwise, use dynamic detection for production
    const hostname = window.location.hostname;
    const protocol = window.location.protocol; // 'https:' or 'http:'
    
    // Use HTTPS port (7136) if frontend is on HTTPS, otherwise HTTP port (5025)
    const port = protocol === 'https:' ? 7136 : 5025;
    
    // If accessing via localhost, use localhost for API
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return `${protocol}//localhost:${port}`;
    }
    
    // If accessing via IP address or domain, use same hostname for API
    return `${protocol}//${hostname}:${port}`;
};

export const api = axios.create({
    baseURL: getApiBaseUrl(),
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