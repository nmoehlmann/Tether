import React, { useState } from 'react';
import '../styles/ServerSidebar.css'
import Logo from '../assets/Logo.svg';
import CreateServerModal from '../components/CreateServerModal';
import ServerBrowserModal from '../components/ServerBrowserModal';

const ServerSidebar = ({ selectedServer, onServerSelect, currentUser, servers, onRefreshServers }) => {
  const [isCreateServerModalOpen, setIsCreateServerModalOpen] = useState(false);
  const [isServerBrowserModalOpen, setIsServerBrowserModalOpen] = useState(false);

  const handleServerCreated = async (newServer) => {
    // Refresh the servers list from the parent
    await onRefreshServers();
    // Automatically select the new server
    onServerSelect(newServer.id);
  };

  return (
    <div className="server-sidebar">
      {/* Home button for direct messages and group chats */}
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
          {server.icon || server.name.charAt(0).toUpperCase()}
        </div>
      ))}
      
      {/* Create Server Button */}
      <div className="server-separator" />
      <div
        className="server-icon create-server-button"
        onClick={() => setIsCreateServerModalOpen(true)}
        title="Create Server"
      >
        <span className="plus-icon">+</span>
      </div>
      
      {/* Browse Servers Button */}
      <div
        className="server-icon browse-servers-button"
        onClick={() => setIsServerBrowserModalOpen(true)}
        title="Browse Servers"
      >
        <span className="search-icon">🔍</span>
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