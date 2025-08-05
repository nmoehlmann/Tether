import React, { useState, useEffect } from 'react';
import '../styles/ServerBrowserModal.css';
import { serversService } from '../services/ServersService';
import { serverMembersService } from '../services/ServerMembersService';
import { fileUploadService } from '../services/FileUploadService';
import ConfirmationDialog from './ConfirmationDialog';
import LogoLoadingSpinner from './LogoLoadingSpinner';

const ServerBrowserModal = ({ isOpen, onClose, currentUser, userServers, onRefreshServers }) => {
  const [allServers, setAllServers] = useState([]);
  const [filteredServers, setFilteredServers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState({});
  const [showLeaveConfirmation, setShowLeaveConfirmation] = useState(false);
  const [serverToLeave, setServerToLeave] = useState(null);

  // Fetch all servers when modal opens
  useEffect(() => {
    const fetchAllServers = async () => {
      if (!isOpen) return;
      
      try {
        setLoading(true);
        setError(null);
        const servers = await serversService.getAllServers();
        setAllServers(servers || []);
        setFilteredServers(servers || []);
      } catch (err) {
        console.error('Failed to fetch servers:', err);
        setError('Failed to load servers');
        setAllServers([]);
        setFilteredServers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAllServers();
  }, [isOpen]);

  // Filter servers based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredServers(allServers);
    } else {
      const filtered = allServers.filter(server =>
        server.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredServers(filtered);
    }
  }, [searchTerm, allServers]);

  const isUserMember = (serverId) => {
    return userServers?.some(server => server.id === serverId);
  };

  const handleJoinServer = async (serverId) => {
    if (!currentUser?.id) return;

    try {
      setActionLoading(prev => ({ ...prev, [serverId]: true }));
      
      // Add user as member of the server
      await serverMembersService.joinServer(serverId, currentUser.id);
      
      // Refresh the user's servers list
      await onRefreshServers();
      
    } catch (error) {
      console.error('Failed to join server:', error);
      alert('Failed to join server. Please try again.');
    } finally {
      setActionLoading(prev => ({ ...prev, [serverId]: false }));
    }
  };

  const handleLeaveServer = async (serverId) => {
    if (!currentUser?.id) return;

    setServerToLeave(serverId);
    setShowLeaveConfirmation(true);
  };

  const confirmLeaveServer = async () => {
    if (!currentUser?.id || !serverToLeave) return;

    try {
      setActionLoading(prev => ({ ...prev, [serverToLeave]: true }));
      
      // Remove user from the server
      await serverMembersService.leaveServer(serverToLeave, currentUser.id);
      
      // Refresh the user's servers list
      await onRefreshServers();
      
    } catch (error) {
      console.error('Failed to leave server:', error);
      alert('Failed to leave server. Please try again.');
    } finally {
      setActionLoading(prev => ({ ...prev, [serverToLeave]: false }));
      setShowLeaveConfirmation(false);
      setServerToLeave(null);
    }
  };

  const cancelLeaveServer = () => {
    setShowLeaveConfirmation(false);
    setServerToLeave(null);
  };

  const handleClose = () => {
    setSearchTerm('');
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="server-browser-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Browse Servers</h2>
          <button className="modal-close-button" onClick={handleClose}>×</button>
        </div>
        
        <div className="server-browser-content">
          <div className="search-section">
            <input
              type="text"
              placeholder="Search servers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="server-search-input"
            />
          </div>

          {loading ? (
            <LogoLoadingSpinner text="Loading servers..." className="minimal" />
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : (
            <div className="servers-grid">
              {filteredServers.length === 0 ? (
                <div className="no-servers">
                  {searchTerm ? 'No servers found matching your search.' : 'No servers available.'}
                </div>
              ) : (
                filteredServers.map(server => {
                  const isMember = isUserMember(server.id);
                  const isLoading = actionLoading[server.id];
                  const heroImageUrl = server.heroImgUrl ? fileUploadService.getServerHeroUrl(server.heroImgUrl) : null;
                  const iconImageUrl = server.iconImgUrl ? fileUploadService.getServerIconUrl(server.iconImgUrl) : null;
                  
                  return (
                    <div key={server.id} className="server-card">
                      {heroImageUrl && (
                        <div className="server-hero-background">
                          <img src={heroImageUrl} alt={`${server.name} hero`} />
                        </div>
                      )}
                      <div className="server-card-content">
                        <div className="server-card-header">
                          <div className="server-avatar">
                            {iconImageUrl ? (
                              <img src={iconImageUrl} alt={`${server.name} icon`} className="server-icon-img" />
                            ) : (
                              server.name.charAt(0).toUpperCase()
                            )}
                          </div>
                        </div>
                        <div className="server-info">
                          <h3 className="server-name">{server.name}</h3>
                          <div className="server-meta">
                            {server.inviteOnly && (
                              <span className="invite-only-badge">Invite Only</span>
                            )}
                          </div>
                        </div>
                        <div className="server-actions">
                          {isMember ? (
                            <button
                              className="leave-server-btn"
                              onClick={() => handleLeaveServer(server.id)}
                              disabled={isLoading}
                            >
                              {isLoading ? 'Leaving...' : 'Leave'}
                            </button>
                          ) : (
                            <button
                              className="join-server-btn"
                              onClick={() => handleJoinServer(server.id)}
                              disabled={isLoading || server.inviteOnly}
                            >
                              {isLoading ? 'Joining...' : server.inviteOnly ? 'Invite Only' : 'Join'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
      
      <ConfirmationDialog
        isOpen={showLeaveConfirmation}
        title="Leave Server"
        message="Are you sure you want to leave this server? You will need to rejoin to access it again."
        onConfirm={confirmLeaveServer}
        onCancel={cancelLeaveServer}
        confirmText="Leave"
        cancelText="Cancel"
        isDangerous={true}
      />
    </div>
  );
};

export default ServerBrowserModal;
