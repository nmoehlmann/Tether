import React, { useEffect } from 'react';
import Login from './components/Login.jsx';
import Register from './components/Register.jsx';
import Layout from './pages/Layout';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import './styles/Colors.css';

const AppContent = () => {
  const { isAuthenticated, currentUser, isLoading, logout } = useAuth();
  const [showRegister, setShowRegister] = React.useState(false);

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
        fontSize: '18px'
      }}>
        Loading...
      </div>
    );
  }

  // If not authenticated, show login/register forms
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

  // If authenticated, show the main layout
  return (
    <Layout currentUser={currentUser} onLogout={logout} />
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;