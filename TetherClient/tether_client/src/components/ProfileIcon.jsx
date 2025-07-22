import React, { useState } from 'react';
import '../styles/ProfileIcon.css';

const ProfileIcon = ({ user, onLogout }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    onLogout();
  };

  return (
    <div className="profile-icon-container">
      <div className="profile-icon" onClick={toggleMenu}>
        {user?.avatar ? (
          <img src={user.avatar} alt="Profile" className="profile-avatar" />
        ) : (
          <div className="profile-avatar-placeholder">
            {user?.name?.charAt(0).toUpperCase() || user?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
        )}
        <div className="status-indicator online"></div>
      </div>
      
      {isMenuOpen && (
        <div className="profile-dropdown">
          <div className="profile-info">
            <span className="profile-name">{user?.name || user?.username || 'User'}</span>
            <span className="profile-status">online</span>
          </div>
          <div className="profile-menu">
            <button className="profile-menu-item">Settings</button>
            <button className="profile-menu-item">Profile</button>
            <button className="profile-menu-item logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileIcon;