import React, { useState, useRef } from 'react'
import { HiCamera, HiTrash, HiCloudArrowUp } from 'react-icons/hi2'
import '../styles/ProfilePictureUpload.css'
import { fileUploadService } from '../services/FileUploadService'

const ProfilePictureUpload = ({ currentUser, onProfilePictureUpdate }) => {
  const [isUploading, setIsUploading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef(null)

  const handleFileSelect = (file) => {
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      setError('Please select a valid image file (JPG, PNG, or GIF)')
      return
    }

    // Validate file size (5MB limit)
    const maxSize = 5 * 1024 * 1024 // 5MB in bytes
    if (file.size > maxSize) {
      setError('File size must be less than 5MB')
      return
    }

    uploadFile(file)
  }

  const uploadFile = async (file) => {
    if (!currentUser?.id) {
      setError('User not found')
      return
    }

    console.log('Starting upload for user:', currentUser.id)
    console.log('File:', file.name, file.size, file.type)

    setIsUploading(true)
    setError('')

    try {
      const updatedUser = await fileUploadService.uploadProfilePicture(currentUser.id, file)
      
      console.log('Upload successful, updated user:', updatedUser)
      
      if (onProfilePictureUpdate) {
        onProfilePictureUpdate(updatedUser)
      }
    } catch (err) {
      console.error('Failed to upload profile picture:', err)
      setError(err.message || 'Failed to upload profile picture. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }

  const handleDeleteProfilePicture = async () => {
    if (!currentUser?.id || !currentUser.profilePictureUrl) {
      return
    }

    console.log('Starting delete for user:', currentUser.id)

    setIsDeleting(true)
    setError('')

    try {
      const updatedUser = await fileUploadService.deleteProfilePicture(currentUser.id)
      
      console.log('Delete successful, updated user:', updatedUser)
      
      if (onProfilePictureUpdate) {
        onProfilePictureUpdate(updatedUser)
      }
    } catch (err) {
      console.error('Failed to delete profile picture:', err)
      setError(err.message || 'Failed to delete profile picture. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragOver(false)
    
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleFileInputChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  const triggerFileInput = () => {
    fileInputRef.current?.click()
  }

  const getProfileImageUrl = () => {
    if (currentUser?.profilePictureUrl) {
      // Construct full URL - adjust this based on your API base URL
      const baseUrl = process.env.REACT_APP_API_BASE_URL || 'https://tether-nm.com:7136'
      const fullUrl = `${baseUrl}${currentUser.profilePictureUrl}`
      console.log('Profile image URL constructed:', fullUrl)
      console.log('currentUser.profilePictureUrl:', currentUser.profilePictureUrl)
      console.log('baseUrl:', baseUrl)
      return fullUrl
    }
    console.log('No profile picture URL found for user:', currentUser)
    return null
  }

  const profileImageUrl = getProfileImageUrl()

  return (
    <div className="profile-picture-upload">
      {/* Current Profile Picture Display */}
      <div className="current-picture-section">
        <div className="profile-picture-preview">
          {profileImageUrl ? (
            <img 
              src={profileImageUrl} 
              alt="Profile" 
              className="profile-image"
              onError={(e) => {
                e.target.style.display = 'none'
                e.target.nextSibling.style.display = 'flex'
              }}
            />
          ) : null}
          <div 
            className={`profile-placeholder ${profileImageUrl ? 'hidden' : ''}`}
            style={{ display: profileImageUrl ? 'none' : 'flex' }}
          >
            <HiCamera />
            <span>No Profile Picture</span>
          </div>
        </div>

        {/* Delete Button */}
        {profileImageUrl && (
          <button 
            className="delete-picture-button"
            onClick={handleDeleteProfilePicture}
            disabled={isDeleting || isUploading}
            title="Remove profile picture"
          >
            <HiTrash />
            {isDeleting ? 'Removing...' : 'Remove'}
          </button>
        )}
      </div>

      {/* Upload Section */}
      <div 
        className={`upload-section ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="upload-content">
          <HiCloudArrowUp className="upload-icon" />
          <p className="upload-text">
            Drag and drop an image here, or{' '}
            <button 
              type="button" 
              className="browse-button"
              onClick={triggerFileInput}
              disabled={isUploading}
            >
              browse files
            </button>
          </p>
          <p className="upload-requirements">
            JPG, PNG, or GIF • Max 5MB
          </p>
        </div>

        {isUploading && (
          <div className="upload-progress">
            <div className="progress-bar">
              <div className="progress-fill"></div>
            </div>
            <span>Uploading...</span>
          </div>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/gif"
        onChange={handleFileInputChange}
        style={{ display: 'none' }}
      />

      {/* Error Message */}
      {error && (
        <div className="upload-error">
          {error}
        </div>
      )}
    </div>
  )
}

export default ProfilePictureUpload
