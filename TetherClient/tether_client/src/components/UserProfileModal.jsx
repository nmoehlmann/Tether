import React, { useState, useEffect } from 'react'
import { HiXMark, HiUser, HiCamera } from 'react-icons/hi2'
import '../styles/UserProfileModal.css'
import ProfilePictureUpload from './ProfilePictureUpload'
import { accountsService } from '../services/AccountService'

const UserProfileModal = ({ isOpen, onClose, currentUser, onUserUpdate }) => {
  const [formData, setFormData] = useState({
    displayName: '',
    email: '',
    username: '',
    birthday: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [activeTab, setActiveTab] = useState('profile') // 'profile' or 'picture'

  // Initialize form data when modal opens or user changes
  useEffect(() => {
    if (isOpen && currentUser) {
      setFormData({
        displayName: currentUser.displayName || '',
        email: currentUser.email || '',
        username: currentUser.username || '',
        birthday: currentUser.birthday || ''
      })
      setError('')
      setSuccess('')
    }
  }, [isOpen, currentUser])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear messages when user starts typing
    if (error) setError('')
    if (success) setSuccess('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!currentUser?.id) {
      setError('User ID not found')
      return
    }

    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      // Validate required fields
      if (!formData.displayName.trim()) {
        throw new Error('Display name is required')
      }
      if (!formData.email.trim()) {
        throw new Error('Email is required')
      }
      if (!formData.username.trim()) {
        throw new Error('Username is required')
      }

      // Update user profile
      const updatedUser = await accountsService.updateUserProfile(currentUser.id, {
        displayName: formData.displayName.trim(),
        email: formData.email.trim(),
        username: formData.username.trim(),
        birthday: formData.birthday || null
      })

      setSuccess('Profile updated successfully!')
      
      // Notify parent component of user update
      if (onUserUpdate) {
        onUserUpdate(updatedUser)
      }

      setTimeout(() => {
        setSuccess('')
      }, 3000)

    } catch (err) {
      console.error('Failed to update profile:', err)
      setError(err.message || 'Failed to update profile. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleProfilePictureUpdate = (updatedUser) => {
    // Notify parent component of user update
    if (onUserUpdate) {
      onUserUpdate(updatedUser)
    }
    setSuccess('Profile picture updated successfully!')
    setTimeout(() => {
      setSuccess('')
    }, 3000)
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay user-profile-modal-overlay">
      <div className="modal-container user-profile-modal">
        <div className="modal-header">
          <h2>User Profile</h2>
          <button 
            className="modal-close-button" 
            onClick={onClose}
            aria-label="Close modal"
          >
            <HiXMark />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="profile-tabs">
          <button 
            className={`tab-button ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <HiUser />
            Profile Details
          </button>
          <button 
            className={`tab-button ${activeTab === 'picture' ? 'active' : ''}`}
            onClick={() => setActiveTab('picture')}
          >
            <HiCamera />
            Profile Picture
          </button>
        </div>

        <div className="modal-body">
          {/* Profile Details Tab */}
          {activeTab === 'profile' && (
            <div className="profile-details-section">
              <h3>Account Information</h3>
              <form onSubmit={handleSubmit} className="profile-form">
                <div className="form-group">
                  <label htmlFor="displayName">Display Name *</label>
                  <input
                    type="text"
                    id="displayName"
                    name="displayName"
                    value={formData.displayName}
                    onChange={handleInputChange}
                    placeholder="Enter your display name"
                    required
                    disabled={isLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="username">Username *</label>
                  <input
                    type="text"
                    id="username"
                    name="username"
                    value={formData.username}
                    onChange={handleInputChange}
                    placeholder="Enter your username"
                    required
                    disabled={isLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email *</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter your email"
                    required
                    disabled={isLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="birthday">Birthday (Optional)</label>
                  <input
                    type="date"
                    id="birthday"
                    name="birthday"
                    value={formData.birthday}
                    onChange={handleInputChange}
                    disabled={isLoading}
                  />
                </div>

                {error && <div className="error-message">{error}</div>}
                {success && <div className="success-message">{success}</div>}

                <div className="form-actions">
                  <button 
                    type="button" 
                    className="cancel-button"
                    onClick={onClose}
                    disabled={isLoading}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="save-button"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Profile Picture Tab */}
          {activeTab === 'picture' && (
            <div className="profile-picture-section">
              <h3>Profile Picture</h3>
              <p className="section-description">
                Upload a new profile picture or remove your current one. 
                Supported formats: JPG, PNG, GIF (max 5MB)
              </p>
              
              {success && <div className="success-message">{success}</div>}
              
              <ProfilePictureUpload 
                currentUser={currentUser}
                onProfilePictureUpdate={handleProfilePictureUpdate}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default UserProfileModal
