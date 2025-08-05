import React from 'react'
import { fileUploadService } from '../services/FileUploadService'
import '../styles/UserAvatar.css'

const UserAvatar = ({ 
  user, 
  size = 'medium', 
  className = '', 
  showStatus = false,
  onClick = null 
}) => {
  const profileImageUrl = fileUploadService.getUserProfilePictureUrl(user)
  
  const getDisplayName = () => {
    return user?.displayName || user?.username || user?.name || 'U'
  }

  const getInitials = () => {
    const name = getDisplayName()
    return name.charAt(0).toUpperCase()
  }

  const sizeClass = `user-avatar-${size}`
  const clickableClass = onClick ? 'user-avatar-clickable' : ''

  return (
    <div 
      className={`user-avatar ${sizeClass} ${clickableClass} ${className}`}
      onClick={onClick}
      title={getDisplayName()}
    >
      {profileImageUrl ? (
        <img 
          src={profileImageUrl} 
          alt={`${getDisplayName()}'s profile`}
          className="user-avatar-image"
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
        className="user-avatar-placeholder"
        style={{ display: profileImageUrl ? 'none' : 'flex' }}
      >
        {getInitials()}
      </div>
      {showStatus && (
        <div className="user-avatar-status online"></div>
      )}
    </div>
  )
}

export default UserAvatar
