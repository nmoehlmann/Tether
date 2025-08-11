import React, { useState } from 'react';
import '../styles/ProfileIcon.css';
import UserProfileModal from './UserProfileModal';
import { fileUploadService } from '../services/FileUploadService';

const ProfileIcon = ({ user, onLogout, onUserUpdate, isMobile = false }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    onLogout();
  };

  const handleOpenProfile = () => {
    setIsMenuOpen(false); // Close the dropdown
    setIsProfileModalOpen(true);
  };

  const handleCloseProfile = () => {
    setIsProfileModalOpen(false);
  };

  const handleUserUpdate = (updatedUser) => {
    // Update the user in the parent component
    if (onUserUpdate) {
      onUserUpdate(updatedUser);
    }
  };

  return (
    <div className="profile-icon-container">
      <div className="profile-icon" onClick={toggleMenu}>
        {fileUploadService.getUserProfilePictureUrl(user) ? (
          <img 
            src={fileUploadService.getUserProfilePictureUrl(user)} 
            alt="Profile" 
            className="profile-avatar"
            onError={(e) => {
              // If image fails to load, hide it and show placeholder
              e.target.style.display = 'none'
              if (e.target.nextSibling) {
                e.target.nextSibling.style.display = 'flex'
              }
            }}
          />
        ) : null}
        <div 
          className="profile-avatar-placeholder"
          style={{ display: fileUploadService.getUserProfilePictureUrl(user) ? 'none' : 'flex' }}
        >
          {user?.displayName?.charAt(0).toUpperCase() || user?.username?.charAt(0).toUpperCase() || 'U'}
        </div>
        <div className="status-indicator online"></div>
      </div>
      
      {isMenuOpen && (
        <div className="profile-dropdown">
          <div className="profile-info">
            <span className="profile-name">{user?.displayName || user?.username || 'User'}</span>
            <span className="profile-status">online</span>
          </div>
          <div className="profile-menu">
            <button className="profile-menu-item" onClick={handleOpenProfile}>Profile</button>
            <button className="profile-menu-item logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      )}
      
      {/* Profile Modal */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={handleCloseProfile}
        currentUser={user}
        onUserUpdate={handleUserUpdate}
      />
    </div>
  );
};

export default ProfileIcon;