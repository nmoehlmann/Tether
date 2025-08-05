import React, { useState, useEffect } from 'react';
import { HiXMark, HiPhoto } from 'react-icons/hi2';
import '../styles/EditServerModal.css';
import { serversService } from '../services/ServersService';
import { fileUploadService } from '../services/FileUploadService';

const EditServerModal = ({ isOpen, onClose, server, onServerUpdated }) => {
  const [serverName, setServerName] = useState('');
  const [isInviteOnly, setIsInviteOnly] = useState(false);
  const [heroImage, setHeroImage] = useState(null);
  const [iconImage, setIconImage] = useState(null);
  const [heroImagePreview, setHeroImagePreview] = useState('');
  const [iconImagePreview, setIconImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [heroImageLoading, setHeroImageLoading] = useState(false);
  const [iconImageLoading, setIconImageLoading] = useState(false);
  const [error, setError] = useState(null);
  const [heroImageError, setHeroImageError] = useState(null);
  const [iconImageError, setIconImageError] = useState(null);

  // Initialize form with server data when modal opens
  useEffect(() => {
    if (isOpen && server) {
      setServerName(server.name || '');
      setIsInviteOnly(server.inviteOnly || false);
      setHeroImagePreview(fileUploadService.getServerHeroImageUrl(server) || '');
      setIconImagePreview(fileUploadService.getServerIconImageUrl(server) || '');
    }
  }, [isOpen, server]);

  const handleHeroImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setHeroImage(file);
      const reader = new FileReader();
      reader.onload = (e) => setHeroImagePreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleIconImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setIconImage(file);
      const reader = new FileReader();
      reader.onload = (e) => setIconImagePreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleHeroImageUpload = async () => {
    if (!heroImage || !server?.id) return;

    try {
      setHeroImageLoading(true);
      setHeroImageError(null);

      const result = await fileUploadService.uploadServerHeroImage(server.id, heroImage);
      
      if (result.success) {
        setHeroImage(null);
        setHeroImagePreview(fileUploadService.getServerHeroUrl(result.heroImageUrl));
        onServerUpdated(); // Refresh server data
      } else {
        setHeroImageError(result.message);
      }
    } catch (err) {
      console.error('Failed to upload hero image:', err);
      setHeroImageError('Failed to upload hero image. Please try again.');
    } finally {
      setHeroImageLoading(false);
    }
  };

  const handleIconImageUpload = async () => {
    if (!iconImage || !server?.id) return;

    try {
      setIconImageLoading(true);
      setIconImageError(null);

      const result = await fileUploadService.uploadServerIconImage(server.id, iconImage);
      
      if (result.success) {
        setIconImage(null);
        setIconImagePreview(fileUploadService.getServerIconUrl(result.iconImageUrl));
        onServerUpdated(); // Refresh server data
      } else {
        setIconImageError(result.message);
      }
    } catch (err) {
      console.error('Failed to upload icon image:', err);
      setIconImageError('Failed to upload icon image. Please try again.');
    } finally {
      setIconImageLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!serverName.trim()) {
      setError('Server name is required');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Update server basic info only (name and invite settings)
      const updatedServer = await serversService.updateServer(server.id, {
        name: serverName.trim(),
        inviteOnly: isInviteOnly,
        heroImgUrl: server.heroImgUrl, // Keep existing
        iconImgUrl: server.iconImgUrl  // Keep existing
      });

      onServerUpdated(updatedServer);
      // Don't close modal here - let user upload images separately
    } catch (err) {
      console.error('Failed to update server:', err);
      setError('Failed to update server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setServerName('');
    setIsInviteOnly(false);
    setHeroImage(null);
    setIconImage(null);
    setHeroImagePreview('');
    setIconImagePreview('');
    setError(null);
    setHeroImageError(null);
    setIconImageError(null);
    onClose();
  };

  if (!isOpen || !server) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="edit-server-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Edit Server</h2>
          <button className="close-button" onClick={handleClose}>
            <HiXMark />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="edit-server-form">
          {error && <div className="error-message">{error}</div>}
          
          <div className="form-group">
            <label htmlFor="serverName">Server Name</label>
            <input
              type="text"
              id="serverName"
              value={serverName}
              onChange={(e) => setServerName(e.target.value)}
              placeholder="Enter server name"
              required
            />
          </div>

          <div className="form-group">
            <label>Invite Only</label>
            <div className="toggle-container">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={isInviteOnly}
                  onChange={(e) => setIsInviteOnly(e.target.checked)}
                  disabled={loading}
                />
                <span className="toggle-pill"></span>
              </label>
              <div className="toggle-description">
                {isInviteOnly 
                  ? "Only invited users can join this server" 
                  : "Anyone can join this server"
                }
              </div>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="heroImage">Hero Image</label>
            <div className="image-upload-container">
              <input
                type="file"
                id="heroImage"
                accept="image/*"
                onChange={handleHeroImageChange}
                className="file-input"
              />
              <div className="image-upload-controls">
                <label htmlFor="heroImage" className="file-upload-button">
                  <HiPhoto />
                  Choose Hero Image
                </label>
                {heroImage && (
                  <button 
                    type="button" 
                    className="upload-button"
                    onClick={handleHeroImageUpload}
                    disabled={heroImageLoading}
                  >
                    {heroImageLoading ? 'Uploading...' : 'Save Hero Image'}
                  </button>
                )}
              </div>
              {heroImageError && <div className="image-error-message">{heroImageError}</div>}
              {heroImagePreview && (
                <div className="image-preview hero-preview">
                  <img src={heroImagePreview} alt="Hero preview" />
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="iconImage">Server Icon</label>
            <div className="image-upload-container">
              <input
                type="file"
                id="iconImage"
                accept="image/*"
                onChange={handleIconImageChange}
                className="file-input"
              />
              <div className="image-upload-controls">
                <label htmlFor="iconImage" className="file-upload-button">
                  <HiPhoto />
                  Choose Server Icon
                </label>
                {iconImage && (
                  <button 
                    type="button" 
                    className="upload-button"
                    onClick={handleIconImageUpload}
                    disabled={iconImageLoading}
                  >
                    {iconImageLoading ? 'Uploading...' : 'Save Server Icon'}
                  </button>
                )}
              </div>
              {iconImageError && <div className="image-error-message">{iconImageError}</div>}
              {iconImagePreview && (
                <div className="image-preview icon-preview">
                  <img src={iconImagePreview} alt="Icon preview" />
                </div>
              )}
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="cancel-button" onClick={handleClose}>
              Close
            </button>
            <button type="submit" className="save-button" disabled={loading}>
              {loading ? 'Saving...' : 'Save Basic Info'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditServerModal;
