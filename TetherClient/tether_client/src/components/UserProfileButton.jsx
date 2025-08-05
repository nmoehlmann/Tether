// Example: How to integrate UserProfileModal into your main component
// This is a demonstration - you would add this to your existing main layout/header component

import React, { useState } from 'react'
import { HiUser } from 'react-icons/hi2'
import UserProfileModal from '../components/UserProfileModal'

const UserProfileButton = ({ currentUser, onUserUpdate }) => {
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)

  const handleOpenProfile = () => {
    setIsProfileModalOpen(true)
  }

  const handleCloseProfile = () => {
    setIsProfileModalOpen(false)
  }

  const handleUserUpdate = (updatedUser) => {
    // Update the user in your app's state/context
    if (onUserUpdate) {
      onUserUpdate(updatedUser)
    }
  }

  return (
    <>
      {/* Profile Button - Add this to your top-right corner */}
      <button 
        className="user-profile-button"
        onClick={handleOpenProfile}
        title="Edit Profile"
      >
        <HiUser />
        <span>{currentUser?.displayName || currentUser?.username}</span>
      </button>

      {/* Profile Modal */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={handleCloseProfile}
        currentUser={currentUser}
        onUserUpdate={handleUserUpdate}
      />
    </>
  )
}

export default UserProfileButton

/* 
Add these CSS styles to your main stylesheet:

.user-profile-button {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--background-secondary);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 8px 12px;
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.9rem;
}

.user-profile-button:hover {
  background: var(--background-modifier-hover);
  border-color: var(--accent-color);
}

.user-profile-button svg {
  font-size: 1.1rem;
}
*/
