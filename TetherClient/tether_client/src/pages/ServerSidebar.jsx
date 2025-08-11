import React, { useState } from 'react';
import { HiPlus, HiMagnifyingGlass } from 'react-icons/hi2';
import '../styles/ServerSidebar.css'
import Logo from '../assets/Logo.svg';
import CreateServerModal from '../components/CreateServerModal';
import ServerBrowserModal from '../components/ServerBrowserModal';
import { fileUploadService } from '../services/FileUploadService';

/**
 * ServerSidebar - Vertical list of servers and navigation controls
 * Shows home button, user's servers, and create/browse server options
 */
const ServerSidebar = ({ selectedServer, onServerSelect, currentUser, servers, onRefreshServers, isMobile = false }) => {
  const [isCreateServerModalOpen, setIsCreateServerModalOpen] = useState(false);
  const [isServerBrowserModalOpen, setIsServerBrowserModalOpen] = useState(false);

  const handleServerCreated = async (newServer) => {
    await onRefreshServers(); // Refresh servers list
    onServerSelect(newServer.id); // Auto-select new server
  };

  return (
    <div className="server-sidebar">
      {/* Home button - shows DMs and group chats */}
      <div
        className={`server-icon home-button ${selectedServer === 'home' ? 'selected' : ''}`}
        onClick={() => onServerSelect('home')}
        title="Home"
      >
        <img className={'home-img'} src={Logo} alt="Tether" />
      </div>
      <div className="server-separator" />
      
      {/* Dynamic server list */}
      {servers && servers.map((server) => (
        <div
          key={server.id}
          className={`server-icon ${selectedServer === server.id ? 'selected' : ''}`}
          onClick={() => onServerSelect(server.id)}
          title={server.name}
        >
          {fileUploadService.getServerIconImageUrl(server) ? (
            <img 
              src={fileUploadService.getServerIconImageUrl(server)} 
              alt={server.name} 
              className="server-icon-img"
              onError={(e) => {
                // If image fails to load, hide it and show fallback
                e.target.style.display = 'none'
                if (e.target.nextSibling) {
                  e.target.nextSibling.style.display = 'flex'
                }
              }}
            />
          ) : null}
          <div 
            className="server-icon-fallback"
            style={{ display: fileUploadService.getServerIconImageUrl(server) ? 'none' : 'flex' }}
          >
            {server.name.charAt(0).toUpperCase()}
          </div>
        </div>
      ))}
      
      {/* Create Server Button */}
      <div className="server-separator" />
      <div
        className="server-icon create-server-button"
        onClick={() => setIsCreateServerModalOpen(true)}
        title="Create Server"
      >
        <span className="plus-icon"><HiPlus /></span>
      </div>
      
      {/* Browse Servers Button */}
      <div
        className="server-icon browse-servers-button"
        onClick={() => setIsServerBrowserModalOpen(true)}
        title="Browse Servers"
      >
        <span className="search-icon"><HiMagnifyingGlass /></span>
      </div>
      
      <CreateServerModal
        isOpen={isCreateServerModalOpen}
        onClose={() => setIsCreateServerModalOpen(false)}
        currentUser={currentUser}
        onServerCreated={handleServerCreated}
      />
      
      <ServerBrowserModal
        isOpen={isServerBrowserModalOpen}
        onClose={() => setIsServerBrowserModalOpen(false)}
        currentUser={currentUser}
        userServers={servers}
        onRefreshServers={onRefreshServers}
      />
    </div>
  );
};

export default ServerSidebar;