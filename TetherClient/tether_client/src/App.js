import React, { useEffect } from 'react'
import Login from './components/Login.jsx'
import Register from './components/Register.jsx'
import Layout from './pages/Layout'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import LogoLoadingSpinner from './components/LogoLoadingSpinner'
import './styles/Colors.css'

/**
 * AppContent - Main application flow controller
 * Determines what to show based on authentication state
 */
const AppContent = () => {
  const { isAuthenticated, currentUser, isLoading, logout, updateUser } = useAuth()
  const [showRegister, setShowRegister] = React.useState(false)

  // Listen for global logout events (e.g., from token expiration)
  useEffect(() => {
    const handleGlobalLogout = () => {
      logout();                
      setShowRegister(false);  
    };

    window.addEventListener('auth:logout', handleGlobalLogout);
    
    return () => {
      window.removeEventListener('auth:logout', handleGlobalLogout);
    };
  }, [logout]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',                    
        backgroundColor: '#2c2f33'          
      }}>
        <LogoLoadingSpinner text="Authenticating..." size="80px" />
      </div>
    );
  }

  // Show login or registration forms for unauthenticated users
  if (!isAuthenticated) {
    return showRegister ? (
      <Register 
        onSwitchToLogin={() => setShowRegister(false)}
      />
    ) : (
      <Login 
        onSwitchToRegister={() => setShowRegister(true)}
      />
    );
  }

  // Show main application layout for authenticated users
  return (
    <Layout 
      currentUser={currentUser}      
      onLogout={logout}             
      onUserUpdate={updateUser}     
    />
  );
};

/**
 * App - Root component that provides authentication context to the entire app
 */
const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App