import React, { useState } from 'react';
import { accountService } from '../services/AccountService';
import { useAuth } from '../contexts/AuthContext';
import '../styles/Auth.css';

const Login = ({ onSwitchToRegister }) => {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault()
        setIsLoading(true)
        setError('')

        try {
            const authResponse = await accountService.authenticateAccount(username, password)
            login(authResponse) // Use the context login function
        } catch (error) {
            setError('Invalid username or password')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2>Login</h2>

                {error && <div className="error-message">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Username</label>
                        <input 
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="enter username"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Password</label>
                        <input 
                            type="password" 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="enter password"
                            required
                        />
                    </div>

                    <button type="submit" disabled={isLoading}>
                        {isLoading ? 'Logging in...' : 'Login'}
                    </button>
                </form>

                <p>
                    Don't have an account?{' '}
                    <button type="button" className="link-button" onClick={onSwitchToRegister}>
                        Register
                    </button>
                </p>
            </div>
        </div>
    )
}

export default Login